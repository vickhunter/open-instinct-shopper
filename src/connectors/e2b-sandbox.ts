/**
 * Real E2B Desktop Cloud Sandbox driver (@e2b/desktop).
 * Spins up an isolated cloud Linux desktop VM with live VNC streaming and real
 * browser navigation whenever E2B_API_KEY is configured.
 */

export interface E2BSandboxSession {
  sandbox_id: string;
  stream_url: string;
  status: "ready" | "stopped";
  created_at: string;
}

interface E2BDesktopHandle {
  sandboxId: string;
  stream: {
    start: () => Promise<void>;
    getUrl: () => string;
  };
  open: (url: string) => Promise<void>;
  screenshot: (format?: "bytes") => Promise<Uint8Array>;
  wait: (ms: number) => Promise<void>;
  kill: () => Promise<void>;
}

export class E2BSandboxManager {
  private apiKey?: string;
  private handle: E2BDesktopHandle | null = null;
  private session: E2BSandboxSession | null = null;

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  getSession(): E2BSandboxSession | null {
    return this.session;
  }

  async ensureSandbox(): Promise<E2BSandboxSession> {
    if (!this.apiKey) {
      throw new Error("E2B_API_KEY is not configured.");
    }
    if (this.handle && this.session) {
      return this.session;
    }
    const mod = (await import("@e2b/desktop")) as unknown as {
      Sandbox: {
        create: (opts: {
          apiKey: string;
          resolution?: [number, number];
          timeoutMs?: number;
          network?: { allowPublicTraffic?: boolean };
        }) => Promise<E2BDesktopHandle>;
      };
    };
    const sandbox = await mod.Sandbox.create({
      apiKey: this.apiKey,
      resolution: [1280, 720],
      timeoutMs: 10 * 60 * 1000,
      network: { allowPublicTraffic: true },
    });
    await sandbox.stream.start();
    const streamUrl = sandbox.stream.getUrl();
    this.handle = sandbox;
    this.session = {
      sandbox_id: sandbox.sandboxId,
      stream_url: streamUrl,
      status: "ready",
      created_at: new Date().toISOString(),
    };
    return this.session;
  }

  async openUrl(url: string): Promise<E2BSandboxSession> {
    const sess = await this.ensureSandbox();
    if (!this.handle) {
      throw new Error("E2B sandbox handle unavailable.");
    }
    await this.handle.open(url);
    return sess;
  }

  async openUrlAndCapture(url: string): Promise<{
    sandbox_id: string;
    stream_url: string;
    frame_data_url: string;
  }> {
    const sess = await this.ensureSandbox();
    if (!this.handle) {
      throw new Error("E2B sandbox handle unavailable.");
    }
    await this.handle.open(url);
    // Give the E2B desktop browser enough time to launch and paint the target page
    await this.handle.wait(5500);
    const bytes = await this.handle.screenshot("bytes");
    const b64 = Buffer.from(bytes).toString("base64");
    return {
      sandbox_id: sess.sandbox_id,
      stream_url: sess.stream_url,
      frame_data_url: `data:image/png;base64,${b64}`,
    };
  }

  async close(): Promise<void> {
    if (this.handle) {
      try {
        await this.handle.kill();
      } catch {
        // ignore already terminated sandbox
      }
      this.handle = null;
      this.session = null;
    }
  }
}
