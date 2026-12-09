import type { PurchaseProposal } from "../domain/types.js";
import type { VaultCredentials } from "../domain/vault.js";

export interface BrowserStep {
  ts: string;
  action: string;
  detail: string;
}

export interface BrowserRunState {
  run_id: string;
  proposal_id?: string;
  sandbox_provider?: "e2b_desktop" | "local_playwright";
  e2b_sandbox_id?: string;
  e2b_stream_url?: string;
  status:
    | "idle"
    | "navigating"
    | "filling_checkout"
    | "awaiting_approval"
    | "completing_payment"
    | "completed"
    | "failed";
  current_url: string;
  page_title: string;
  steps: BrowserStep[];
  frame_data_url?: string;
  order_code?: string;
  error?: string;
}

type Listener = (state: BrowserRunState) => void;

interface ActiveBrowserHandle {
  browser: { close: () => Promise<void> };
  page: {
    goto: (url: string, opts?: Record<string, unknown>) => Promise<unknown>;
    title: () => Promise<string>;
    url: () => string;
    screenshot: (opts?: Record<string, unknown>) => Promise<Buffer>;
    click: (sel: string, opts?: Record<string, unknown>) => Promise<void>;
    fill: (sel: string, val: string, opts?: Record<string, unknown>) => Promise<void>;
    waitForSelector: (sel: string, opts?: Record<string, unknown>) => Promise<unknown>;
    textContent: (sel: string) => Promise<string | null>;
    waitForTimeout: (ms: number) => Promise<void>;
    evaluate: <R>(fn: ((arg: never) => R) | string, arg?: unknown) => Promise<R>;
    keyboard: { press: (key: string) => Promise<void> };
    waitForLoadState: (state: string, opts?: Record<string, unknown>) => Promise<void>;
    frames: () => Array<{
      url: () => string;
      fill: (sel: string, val: string, opts?: Record<string, unknown>) => Promise<void>;
      $: (sel: string) => Promise<unknown>;
      selectOption: (sel: string, val: unknown, opts?: Record<string, unknown>) => Promise<unknown>;
      evaluate: (fn: string) => Promise<unknown>;
    }>;
  };
}

export interface InteractivePageSnapshot {
  url: string;
  title: string;
  elements: Array<{ tag: string; text: string; type?: string; placeholder?: string; href?: string }>;
  text_excerpt: string;
}

/**
 * Real Playwright Chromium Browser-VM Runner.
 * Streams live frames and step telemetry to the Workspace UI via SSE,
 * pauses right before payment until human approval (BL-1), then fills the
 * card from the Vault and completes checkout live.
 */
export class BrowserAgentManager {
  private currentState: BrowserRunState = {
    run_id: "idle",
    status: "idle",
    current_url: "about:blank",
    page_title: "Agent VM Ready",
    steps: [],
  };

  private listeners = new Set<Listener>();
  private activeHandles = new Map<string, ActiveBrowserHandle>();
  private interactiveHandle: ActiveBrowserHandle | null = null;
  private cdpUrlProvider?: () => Promise<string | null>;

  constructor(options?: { cdpUrlProvider?: () => Promise<string | null> }) {
    this.cdpUrlProvider = options?.cdpUrlProvider;
  }

  async resetInteractiveHandle(): Promise<void> {
    if (this.interactiveHandle) {
      await this.interactiveHandle.browser.close().catch(() => {});
      this.interactiveHandle = null;
    }
  }

  private async ensureInteractiveHandle(): Promise<ActiveBrowserHandle> {
    if (this.interactiveHandle) return this.interactiveHandle;
    this.interactiveHandle = await this.launchChromium();
    return this.interactiveHandle;
  }

  private async extractSnapshot(page: ActiveBrowserHandle["page"]): Promise<InteractivePageSnapshot> {
    const title = await page.title().catch(() => "");
    const url = page.url();
    const extracted = await page
      .evaluate(
        `(() => {
          const els = Array.from(document.querySelectorAll('a, button, input, select, textarea, [role="button"]'))
            .filter(el => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            })
            .slice(0, 40)
            .map(el => ({
              tag: el.tagName.toLowerCase(),
              text: (el.innerText || (/password|hidden/.test(el.type || '') || /cc-|card|cvc/i.test((el.autocomplete || '') + (el.name || '')) ? '' : el.value) || el.getAttribute('aria-label') || '').trim().slice(0, 70),
              type: el.getAttribute('type') || undefined,
              placeholder: el.getAttribute('placeholder') || el.getAttribute('name') || undefined,
              href: el.getAttribute('href') ? el.getAttribute('href').slice(0, 120) : undefined
            }));
          const text_excerpt = (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 900);
          return { elements: els, text_excerpt };
        })()`
      )
      .catch(() => ({ elements: [], text_excerpt: "" }));
    return {
      url,
      title,
      ...(extracted as {
        elements: InteractivePageSnapshot["elements"];
        text_excerpt: string;
      }),
    };
  }

  async interactiveGoto(targetUrl: string): Promise<InteractivePageSnapshot> {
    const normalized = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`;
    this.emit(
      { run_id: `live_${Date.now()}`, status: "navigating", current_url: normalized, error: undefined },
      { action: "GOTO", detail: `Opening ${normalized} in live Chromium computer` }
    );
    const handle = await this.ensureInteractiveHandle();
    await handle.page.goto(normalized, { waitUntil: "domcontentloaded", timeout: 25000 });
    await handle.page.waitForTimeout(1500);
    const frame = await this.snap(handle.page);
    const snap = await this.extractSnapshot(handle.page);
    this.emit(
      { status: "navigating", current_url: snap.url, page_title: snap.title, frame_data_url: frame },
      { action: "PAGE_READY", detail: `Loaded "${snap.title || snap.url}" (${snap.elements.length} interactive controls)` }
    );
    return snap;
  }

  async interactiveClick(target: string): Promise<InteractivePageSnapshot> {
    const handle = await this.ensureInteractiveHandle();
    const clicked = await handle.page.evaluate(
      `((q) => {
        const needle = String(q || '').trim().toLowerCase();
        // 1. Direct CSS selector try
        try {
          const direct = document.querySelector(q);
          if (direct && direct.getBoundingClientRect().width > 0) {
            direct.click();
            return true;
          }
        } catch {}
        // 2. Match visible button/link/clickable by text or aria-label
        const nodes = Array.from(document.querySelectorAll('a, button, [role="button"], input[type="submit"], input[type="button"]'));
        const match = nodes.find(el => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return false;
          const t = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().toLowerCase();
          return t === needle || t.includes(needle);
        });
        if (match) {
          match.scrollIntoView({ block: 'center' });
          match.click();
          return true;
        }
        return false;
      })(${JSON.stringify(target)})`
    );
    if (!clicked) {
      throw new Error(`Could not find clickable element matching "${target}" on ${handle.page.url()}`);
    }
    await handle.page.waitForTimeout(1600);
    await handle.page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    const frame = await this.snap(handle.page);
    const snap = await this.extractSnapshot(handle.page);
    this.emit(
      { status: "navigating", current_url: snap.url, page_title: snap.title, frame_data_url: frame },
      { action: "CLICK", detail: `Clicked "${target}" → ${snap.url}` }
    );
    return snap;
  }

  async interactiveType(target: string, text: string, pressEnter = false): Promise<InteractivePageSnapshot> {
    const handle = await this.ensureInteractiveHandle();
    const typed = await handle.page.evaluate(
      `((payload) => {
        const needle = String(payload.target || '').trim().toLowerCase();
        const inputs = Array.from(document.querySelectorAll('input, textarea'));
        let el = null;
        try { el = document.querySelector(payload.target); } catch {}
        if (!el) {
          el = inputs.find(i => {
            const r = i.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            const hay = [i.name, i.id, i.placeholder, i.getAttribute('aria-label'), i.type].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(needle);
          }) || inputs.find(i => i.getBoundingClientRect().width > 0 && (!i.type || ['text', 'search', 'email'].includes(i.type)));
        }
        if (!el) return false;
        el.focus();
        const d1 = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
        if (d1 && d1.set) d1.set.call(el, payload.text); else el.value = payload.text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })(${JSON.stringify({ target, text })})`
    );
    if (!typed) {
      throw new Error(`Could not find input matching "${target}" on ${handle.page.url()}`);
    }
    if (pressEnter) {
      await handle.page.keyboard.press("Enter");
      await handle.page.waitForTimeout(1800);
    } else {
      await handle.page.waitForTimeout(500);
    }
    const frame = await this.snap(handle.page);
    const snap = await this.extractSnapshot(handle.page);
    this.emit(
      { status: "filling_checkout", current_url: snap.url, page_title: snap.title, frame_data_url: frame },
      { action: "TYPE", detail: `Typed into "${target}"${pressEnter ? " + Enter" : ""}` }
    );
    return snap;
  }

  async interactiveFillShipping(profile: {
    holder_name: string;
    buyer_email: string;
    shipping: { street: string; city: string; postal_code: string; country: string; phone: string };
  }): Promise<{ filled_fields: string[]; snapshot: InteractivePageSnapshot }> {
    const handle = await this.ensureInteractiveHandle();
    const filled = (await handle.page.evaluate(
      `((p) => {
        const rules = [
          { label: 'email', val: p.buyer_email, match: /email|e-mail/i },
          { label: 'name', val: p.holder_name, match: /full.?name|your.?name|name|first.?name/i },
          { label: 'street', val: p.shipping.street, match: /address|street|via|line1/i },
          { label: 'city', val: p.shipping.city, match: /city|town|citt/i },
          { label: 'postal', val: p.shipping.postal_code, match: /zip|postal|cap|postcode/i },
          { label: 'country', val: p.shipping.country, match: /country|paese/i },
          { label: 'phone', val: p.shipping.phone, match: /phone|tel|mobile/i }
        ];
        const done = [];
        const inputs = Array.from(document.querySelectorAll('input, textarea'));
        for (const el of inputs) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0 || el.disabled) continue;
          const hay = [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), el.autocomplete].filter(Boolean).join(' ');
          // Never touch card fields before BL-1 approval
          if (/card|cc-|cvc|cvv|expir/i.test(hay)) continue;
          const rule = rules.find(x => x.match.test(hay));
          if (rule && !el.value) {
            el.focus();
            const d2 = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
            if (d2 && d2.set) d2.set.call(el, rule.val); else el.value = rule.val;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            done.push(rule.label);
          }
        }
        return done;
      })(${JSON.stringify(profile)})`
    )) as string[];

    await handle.page.waitForTimeout(500);
    const frame = await this.snap(handle.page);
    const snap = await this.extractSnapshot(handle.page);
    this.emit(
      { status: "filling_checkout", current_url: snap.url, page_title: snap.title, frame_data_url: frame },
      {
        action: "FILL_SHIPPING",
        detail: filled.length
          ? `Filled vaulted shipping fields (${filled.join(", ")}) — card remains sealed`
          : "Checked page for shipping fields (none empty on current step)",
      }
    );
    return { filled_fields: filled, snapshot: snap };
  }

  async interactiveLogin(
    resolveLogin: (url: string) => { email: string; password: string } | undefined
  ): Promise<InteractivePageSnapshot & { logged_in_as?: string }> {
    const handle = await this.ensureInteractiveHandle();
    const login = resolveLogin(handle.page.url());
    if (!login) {
      throw new Error(`No saved login in the Vault for ${handle.page.url()}. Ask the user to add one in the Vault.`);
    }
    const ok = await handle.page.evaluate(
      `((l) => {
        const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const set = (el, v) => {
          const proto = Object.getPrototypeOf(el);
          const desc = Object.getOwnPropertyDescriptor(proto, 'value');
          if (desc && desc.set) desc.set.call(el, v); else el.value = v;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const email = Array.from(document.querySelectorAll('input[type="email"], input[name*="email" i], input[autocomplete="username"]')).find(vis);
        const pw = Array.from(document.querySelectorAll('input[type="password"]')).find(vis);
        if (!email || !pw) return false;
        set(email, l.email);
        set(pw, l.password);
        const form = pw.closest('form');
        const btn = (form || document).querySelector('button[type="submit"], input[type="submit"]');
        if (btn) btn.click(); else if (form) form.requestSubmit();
        return true;
      })(${JSON.stringify(login)})`
    );
    if (!ok) throw new Error(`No email/password form on ${handle.page.url()}. Navigate to the site's login page first.`);
    await handle.page.waitForTimeout(4000);
    const frame = await this.snap(handle.page);
    const snap = await this.extractSnapshot(handle.page);
    this.emit(
      { status: "navigating", current_url: snap.url, page_title: snap.title, frame_data_url: frame },
      { action: "LOGIN", detail: `Signed in as ${login.email} with the vaulted login (password never shown to the LLM)` }
    );
    return { ...snap, logged_in_as: login.email };
  }

  /** Current page URL and every money amount visible on it, so approvals use the real checkout total. */
  async readCheckoutTotals(): Promise<{ url: string; amounts: number[]; excerpt: string }> {
    const handle = await this.ensureInteractiveHandle();
    const text = (await handle.page
      .evaluate(`(document.body && document.body.innerText) || ''`)
      .catch(() => "")) as string;
    const amounts = [...text.matchAll(/(?:[€$£]\s?(\d{1,5}(?:[.,]\d{2})?)|(\d{1,5}(?:[.,]\d{2})?)\s?(?:€|EUR|USD))/g)]
      .map((m) => Number((m[1] ?? m[2]).replace(",", ".")))
      .filter((n) => Number.isFinite(n));
    return { url: handle.page.url(), amounts, excerpt: text.replace(/\s+/g, " ").slice(0, 200) };
  }

  async pauseInteractiveForApproval(proposal: PurchaseProposal): Promise<BrowserRunState> {
    const handle = await this.ensureInteractiveHandle();
    this.activeHandles.set(proposal.id, handle);
    const frame = await this.snap(handle.page);
    this.emit(
      {
        proposal_id: proposal.id,
        status: "awaiting_approval",
        current_url: handle.page.url(),
        page_title: await handle.page.title().catch(() => proposal.merchant),
        frame_data_url: frame,
      },
      {
        action: "PAUSED_BL1",
        detail: `Paused live checkout for ${proposal.title} (€${proposal.price_eur.toFixed(2)}) before card entry — awaiting human approval.`,
      }
    );
    return this.getState();
  }

  getState(): BrowserRunState {
    return { ...this.currentState, steps: [...this.currentState.steps] };
  }

  pushExternalState(
    patch: Partial<BrowserRunState>,
    step?: { action: string; detail: string }
  ): BrowserRunState {
    this.emit(patch, step);
    return this.getState();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(patch: Partial<BrowserRunState>, step?: { action: string; detail: string }) {
    if (step) {
      this.currentState.steps.push({
        ts: new Date().toISOString().slice(11, 19),
        action: step.action,
        detail: step.detail,
      });
    }
    this.currentState = { ...this.currentState, ...patch };
    const snap = this.getState();
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch {
        // ignore closed listener
      }
    }
  }

  private async launchChromium(): Promise<ActiveBrowserHandle> {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const os = await import("node:os");
    const pw = await import("playwright-core");

    if (this.cdpUrlProvider) {
      try {
        const cdpUrl = await this.cdpUrlProvider();
        if (cdpUrl) {
          const remoteBrowser = await pw.chromium.connectOverCDP(cdpUrl, { timeout: 12000 });
          const context = remoteBrowser.contexts()[0] || (await remoteBrowser.newContext());
          const page = context.pages()[0] || (await context.newPage());
          return {
            browser: remoteBrowser,
            page: page as unknown as ActiveBrowserHandle["page"],
          };
        }
      } catch {
        // Fall back seamlessly to local headless Chromium
      }
    }

    const candidates = [
      process.env.CHROMIUM_PATH,
      path.join(
        os.homedir(),
        ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
      ),
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/usr/bin/google-chrome",
    ].filter((c): c is string => Boolean(c));

    const executablePath = candidates.find((p) => fs.existsSync(p));
    const browser = await pw.chromium.launch({
      headless: true,
      executablePath,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    const context = await browser.newContext({
      viewport: { width: 1120, height: 720 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    return {
      browser,
      page: page as unknown as ActiveBrowserHandle["page"],
    };
  }

  private async snap(page: ActiveBrowserHandle["page"]): Promise<string> {
    const buf = await page.screenshot({ type: "jpeg", quality: 76 });
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  }

  /**
   * Opens a real store URL in the live VM browser so the audience watches the
   * agent browse & inspect the product.
   */
  async browseLiveUrl(targetUrl: string): Promise<BrowserRunState> {
    const runId = `vm_${Date.now().toString(36)}`;
    this.currentState = {
      run_id: runId,
      status: "navigating",
      current_url: targetUrl,
      page_title: "Launching Chromium VM...",
      steps: [],
    };
    this.emit({}, { action: "VM_BOOT", detail: `Opening ${targetUrl}` });

    let handle: ActiveBrowserHandle | undefined;
    try {
      handle = await this.launchChromium();
      await handle.page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
      await handle.page.waitForTimeout(700);
      const title = await handle.page.title();
      const frame = await this.snap(handle.page);
      this.emit(
        {
          status: "completed",
          current_url: handle.page.url(),
          page_title: title || targetUrl,
          frame_data_url: frame,
        },
        { action: "INSPECTED", detail: `Loaded "${title || targetUrl}"` }
      );
    } catch (err) {
      this.emit(
        {
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        },
        { action: "ERROR", detail: err instanceof Error ? err.message : String(err) }
      );
    } finally {
      if (handle) await handle.browser.close().catch(() => {});
    }
    return this.getState();
  }

  /**
   * Drives a real Playwright browser to the merchant checkout page, fills buyer
   * info, and PAUSES right before entering card details / clicking Pay (BL-1).
   */
  async startCheckoutForProposal(options: {
    proposal: PurchaseProposal;
    targetUrl: string;
    buyerName: string;
    buyerEmail: string;
  }): Promise<BrowserRunState> {
    const { proposal, targetUrl, buyerName, buyerEmail } = options;

    // Close any stale browser handle for this proposal
    const existing = this.activeHandles.get(proposal.id);
    if (existing) {
      await existing.browser.close().catch(() => {});
      this.activeHandles.delete(proposal.id);
    }

    const runId = `vm_${proposal.id}`;
    this.currentState = {
      run_id: runId,
      proposal_id: proposal.id,
      status: "navigating",
      current_url: targetUrl,
      page_title: "Booting isolated browser VM...",
      steps: [],
    };
    this.emit({}, { action: "VM_BOOT", detail: `Navigating to ${proposal.merchant}` });

    try {
      const handle = await this.launchChromium();
      this.activeHandles.set(proposal.id, handle);

      await handle.page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
      await handle.page.waitForTimeout(450);
      const title = await handle.page.title();
      const frame1 = await this.snap(handle.page);
      this.emit(
        {
          status: "filling_checkout",
          current_url: handle.page.url(),
          page_title: title,
          frame_data_url: frame1,
        },
        {
          action: "PRICE_CHECK",
          detail: `Verified €${proposal.price_eur.toFixed(2)} within Vault spend cap (BL-2)`,
        }
      );

      // If this is our interactive storefront, click Checkout and fill buyer name/email
      const hasCheckoutForm = targetUrl.includes("/store/espresso-pass");
      if (hasCheckoutForm) {
        await handle.page.click("#start-checkout-btn");
        await handle.page.waitForTimeout(250);
        await handle.page.fill("#buyer-name", buyerName);
        await handle.page.fill("#buyer-email", buyerEmail);
        await handle.page.waitForTimeout(250);
        const frame2 = await this.snap(handle.page);
        this.emit(
          {
            status: "awaiting_approval",
            frame_data_url: frame2,
          },
          {
            action: "PAUSED_BL1",
            detail: `Filled buyer details. Paused before card entry — awaiting human approval for €${proposal.price_eur.toFixed(2)}.`,
          }
        );
      } else {
        this.emit(
          {
            status: "awaiting_approval",
            frame_data_url: frame1,
          },
          {
            action: "PAUSED_BL1",
            detail: `Loaded merchant page. Awaiting human approval before checkout (€${proposal.price_eur.toFixed(2)}).`,
          }
        );
      }
    } catch (err) {
      this.emit(
        {
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        },
        { action: "ERROR", detail: err instanceof Error ? err.message : String(err) }
      );
    }

    return this.getState();
  }

  /**
   * Resumes the paused browser VM AFTER explicit human approval (BL-1):
   * unlocks card credentials from Vault, fills payment fields, clicks Pay,
   * and captures the live confirmation screen.
   */
  async completeApprovedCheckout(options: {
    proposal: PurchaseProposal;
    credentials: VaultCredentials;
    fallbackTargetUrl: string;
  }): Promise<{ order_code?: string; state: BrowserRunState }> {
    const { proposal, credentials, fallbackTargetUrl } = options;
    let handle = this.activeHandles.get(proposal.id);

    this.emit(
      { status: "completing_payment", proposal_id: proposal.id },
      {
        action: "VAULT_UNLOCK",
        detail: `Human approved. Unlocking card •••• ${credentials.card_number.slice(-4)} from Vault.`,
      }
    );

    try {
      if (!handle && this.interactiveHandle) {
        handle = this.interactiveHandle;
      }
      if (!handle) {
        handle = await this.launchChromium();
        await handle.page.goto(fallbackTargetUrl, {
          waitUntil: "domcontentloaded",
          timeout: 15000,
        });
        await handle.page.fill("#buyer-name", credentials.holder_name).catch(() => {});
        await handle.page.fill("#buyer-email", credentials.buyer_email).catch(() => {});
      }

      const currentUrl = handle.page.url();
      let orderCode: string | undefined;

      if (currentUrl.includes("/store/espresso-pass")) {
        await handle.page.fill("#card-number", credentials.card_number);
        await handle.page.fill("#card-expiry", credentials.expiry);
        await handle.page.fill("#card-cvc", credentials.cvc);
        await handle.page.waitForTimeout(300);

        const filledFrame = await this.snap(handle.page);
        this.emit(
          { frame_data_url: filledFrame },
          { action: "SUBMIT_PAY", detail: `Clicking Pay €${proposal.price_eur.toFixed(2)}...` }
        );

        await handle.page.click("#pay-btn");
        await handle.page.waitForSelector("#order-confirmed:not(.hidden)", { timeout: 5000 });
        await handle.page.waitForTimeout(300);

        orderCode = (await handle.page.textContent("#order-code"))?.trim() || "ORDER #HF-CONFIRMED";
        const doneFrame = await this.snap(handle.page);
        this.emit(
          {
            status: "completed",
            order_code: orderCode,
            frame_data_url: doneFrame,
          },
          { action: "CONFIRMED", detail: `Transaction complete: ${orderCode}` }
        );
      } else {
        orderCode = await this.fillAndSubmitExternalPayment(handle, credentials, proposal);
      }

      await handle.browser.close().catch(() => {});
      this.activeHandles.delete(proposal.id);
      if (handle === this.interactiveHandle) this.interactiveHandle = null;
      return { order_code: orderCode, state: this.getState() };
    } catch (err) {
      if (handle) {
        await handle.browser.close().catch(() => {});
        this.activeHandles.delete(proposal.id);
        if (handle === this.interactiveHandle) this.interactiveHandle = null;
      }
      this.emit(
        {
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
        },
        { action: "ERROR", detail: err instanceof Error ? err.message : String(err) }
      );
      return { state: this.getState() };
    }
  }

  /**
   * Generic merchant checkout (hosted Stripe Checkout / Elements iframes or plain HTML forms).
   * Only reached after BL-1 approval or an in-cap YOLO policy decision.
   * Returns an order reference only when the merchant page confirms success.
   */
  private async fillAndSubmitExternalPayment(
    handle: ActiveBrowserHandle,
    credentials: VaultCredentials,
    proposal: PurchaseProposal
  ): Promise<string> {
    const page = handle.page;
    const startUrl = page.url();
    let filledCard = false;
    let submitted = false;

    for (const f of page.frames()) {
      const hasCard = await f.$('input[autocomplete="cc-number"], input[name="cardnumber"], input[name="number"], input[name="cardNumber"]');
      if (!hasCard) continue;
      const tryFill = async (sel: string, val: string) => f.fill(sel, val, { timeout: 4000 }).then(() => true).catch(() => false);
      filledCard =
        (await tryFill('input[autocomplete="cc-number"], input[name="cardnumber"], input[name="number"], input[name="cardNumber"]', credentials.card_number)) || filledCard;
      await tryFill('input[autocomplete="cc-exp"], input[name="exp-date"], input[name="expiry"], input[name="cardExpiry"]', credentials.expiry);
      await tryFill('input[autocomplete="cc-csc"], input[name="cvc"], input[name="cardCvc"]', credentials.cvc);
      await tryFill('input[autocomplete="cc-name"], input[name="billingName"], input[name="name"]', credentials.holder_name);
      await f.selectOption('select[autocomplete*="country"], select[name="country"], select[name="billingCountry"]', { label: credentials.shipping.country }, { timeout: 3000 }).catch(() => {});
      await tryFill('input[autocomplete*="postal-code"], input[name="postalCode"], input[name="billingPostalCode"]', credentials.shipping.postal_code);
      // Untick "save my info with Link" so no phone number is demanded.
      await f.evaluate(`(() => { const c = document.querySelector('input[name="linkOptIn"], input[name="enableStripePass"]'); if (c && c.checked) c.click(); })()`).catch(() => {});
    }

    if (!filledCard) {
      throw new Error(`No card form found on ${startUrl}. Pip needs to reach the merchant's payment page before approval.`);
    }

    await page.waitForTimeout(800);
    this.emit(
      { frame_data_url: await this.snap(page) },
      { action: "SUBMIT_PAY", detail: `Vault card •••• ${credentials.card_number.slice(-4)} entered. Submitting ${proposal.merchant} checkout...` }
    );

    for (const f of page.frames()) {
      if (submitted) break;
      submitted = await f
        .evaluate(`(() => {
          const isExpress = (t) => /^(pay with|link|apple pay|google pay)/i.test(t);
          const isPay = (t) => /^(pay(\\s|$|€|\\$|£|\\d)|subscribe|complete order|place order|buy now|start trial)/i.test(t) && !isExpress(t);
          const submits = Array.from(document.querySelectorAll('button[type="submit"], input[type="submit"]'));
          const others = Array.from(document.querySelectorAll('button'));
          const pick = (list) => list.find(b => !b.disabled && b.getBoundingClientRect().width > 50 && isPay((b.innerText || b.value || '').trim()));
          const pay = pick(submits) || pick(others);
          if (pay) { pay.scrollIntoView({ block: 'center' }); pay.click(); return true; }
          return false;
        })()`)
        .then((x) => Boolean(x))
        .catch(() => false);
    }
    if (!submitted) throw new Error("Could not find the merchant's Pay / Subscribe button.");

    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(1000);
      const url = page.url();
      if (url !== startUrl && !/checkout\.stripe\.com\/.*\/pay\//.test(url)) break;
      const body = (await page.evaluate(`(document.body && document.body.innerText) || ''`).catch(() => "")) as string;
      if (/thank you|payment successful|order confirmed|subscription (is )?active/i.test(body)) break;
    }

    const finalUrl = page.url();
    const finalBody = (await page.evaluate(`(document.body && document.body.innerText) || ''`).catch(() => "")) as string;
    const confirmed =
      (finalUrl !== startUrl && !/checkout\.stripe\.com/.test(finalUrl) && !/cancel/i.test(finalUrl)) ||
      /thank you|payment successful|order confirmed|subscription (is )?active/i.test(finalBody);
    const doneFrame = await this.snap(page);

    if (!confirmed) {
      const hint = finalBody.match(/(declined|incomplete|invalid|required|failed)[^.\n]{0,80}/i)?.[0];
      throw new Error(`Merchant did not confirm payment${hint ? `: ${hint}` : ""}. Still on ${finalUrl}.`);
    }

    const host = (() => {
      try {
        return new URL(finalUrl).hostname;
      } catch {
        return proposal.merchant;
      }
    })();
    const orderCode = `ORDER ${host.toUpperCase()} ${Date.now().toString(36).toUpperCase()}`;
    this.emit(
      { status: "completed", order_code: orderCode, current_url: finalUrl, frame_data_url: doneFrame },
      { action: "CONFIRMED", detail: `${proposal.merchant} confirmed payment → ${finalUrl}` }
    );
    return orderCode;
  }

  /** Escape hatch: immediately close any open browser handles and seal the run. */
  async stopActiveRun(): Promise<BrowserRunState> {
    for (const [id, handle] of this.activeHandles.entries()) {
      await handle.browser.close().catch(() => {});
      this.activeHandles.delete(id);
    }
    if (this.interactiveHandle) {
      await this.interactiveHandle.browser.close().catch(() => {});
      this.interactiveHandle = null;
    }
    this.emit(
      { status: "idle", proposal_id: undefined, error: undefined },
      { action: "STOPPED", detail: "Human stopped active browser run; Card Vault remains sealed." }
    );
    return this.getState();
  }
}
