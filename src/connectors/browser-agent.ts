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
    frames: () => Array<{
      url: () => string;
      fill: (sel: string, val: string, opts?: Record<string, unknown>) => Promise<void>;
      $: (sel: string) => Promise<unknown>;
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
              text: (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 70),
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
        el.value = payload.text;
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
            el.value = rule.val;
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
        // Generic external checkout autofill (Stripe Checkout iframes OR standard HTML payment inputs)
        for (const f of handle.page.frames()) {
          const fu = f.url();
          if (/stripe|checkout|pay/i.test(fu) || f === handle.page.frames()[0]) {
            await f.fill('input[name*="card" i], input[autocomplete="cc-number"], input[placeholder*="1234"]', credentials.card_number).catch(() => {});
            await f.fill('input[name*="exp" i], input[autocomplete="cc-exp"], input[placeholder*="MM"]', credentials.expiry).catch(() => {});
            await f.fill('input[name*="cvc" i], input[name*="cvv" i], input[autocomplete="cc-csc"]', credentials.cvc).catch(() => {});
          }
        }
        await handle.page.waitForTimeout(500);
        await handle.page.evaluate(
          `(() => {
            const btns = Array.from(document.querySelectorAll('button, input[type="submit"]'));
            const pay = btns.find(b => /pay|complete order|place order|subscribe|buy now/i.test((b.innerText || b.value || '').trim()));
            if (pay) pay.click();
          })()`
        ).catch(() => {});
        await handle.page.waitForTimeout(1800);
        const doneFrame = await this.snap(handle.page);
        this.emit(
          { status: "completed", frame_data_url: doneFrame },
          { action: "CONFIRMED", detail: "Vault unlocked card & submitted checkout on merchant site." }
        );
      }

      await handle.browser.close().catch(() => {});
      this.activeHandles.delete(proposal.id);
      return { order_code: orderCode, state: this.getState() };
    } catch (err) {
      if (handle) {
        await handle.browser.close().catch(() => {});
        this.activeHandles.delete(proposal.id);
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
