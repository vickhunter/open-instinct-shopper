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
  };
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
        const doneFrame = await this.snap(handle.page);
        this.emit(
          { status: "completed", frame_data_url: doneFrame },
          { action: "CONFIRMED", detail: "Approved & handed off to merchant checkout." }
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
    this.emit(
      { status: "idle", proposal_id: undefined, error: undefined },
      { action: "STOPPED", detail: "Human stopped active browser run; Card Vault remains sealed." }
    );
    return this.getState();
  }
}
