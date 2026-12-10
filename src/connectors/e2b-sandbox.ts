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
  files: {
    write: (path: string, data: string) => Promise<unknown>;
  };
  commands: {
    run: (
      cmd: string,
      opts?: { background?: boolean }
    ) => Promise<{ stdout: string; stderr: string; disconnect?: () => Promise<void> }>;
  };
  getHost: (port: number) => string;
  isRunning?: () => Promise<boolean>;
  setTimeout?: (timeoutMs: number) => Promise<void>;
  open: (url: string) => Promise<void>;
  screenshot: (format?: "bytes") => Promise<Uint8Array>;
  wait: (ms: number) => Promise<void>;
  kill: () => Promise<void>;
}

const CDP_HOST_PROXY_PY = `
import asyncio, re
async def pipe(r, w, rewrite=False):
    first = rewrite
    try:
        while True:
            data = await r.read(65536)
            if not data: break
            if first:
                data = re.sub(rb'(?i)\\r\\nHost:[^\\r\\n]+', b'\\r\\nHost: 127.0.0.1:9222', data, count=1)
                first = False
            w.write(data)
            await w.drain()
    except Exception:
        pass
    finally:
        w.close()
async def handle(cr, cw):
    sr, sw = await asyncio.open_connection('127.0.0.1', 9222)
    await asyncio.gather(pipe(cr, sw, True), pipe(sr, cw, False))
async def main():
    srv = await asyncio.start_server(handle, '0.0.0.0', 9223)
    async with srv: await srv.serve_forever()
asyncio.run(main())
`;

const SANDBOX_TTL_MS = 10 * 60 * 1000;

export class E2BSandboxManager {
  private apiKey?: string;
  private handle: E2BDesktopHandle | null = null;
  private session: E2BSandboxSession | null = null;
  private expiresAt = 0;
  private cdpReady = false;
  private cdpPromise: Promise<string | null> | null = null;

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  getSession(): E2BSandboxSession | null {
    if (this.session && Date.now() >= this.expiresAt) {
      return null;
    }
    return this.session;
  }

  private async isAlive(): Promise<boolean> {
    if (!this.handle || !this.session) return false;
    if (Date.now() >= this.expiresAt - 60_000) return false;
    if (typeof this.handle.isRunning === "function") {
      try {
        return await this.handle.isRunning();
      } catch {
        return false;
      }
    }
    return true;
  }

  private async ensureChromeCdp(): Promise<string | null> {
    if (!this.handle) return null;
    if (this.cdpPromise) return this.cdpPromise;
    this.cdpPromise = this._ensureChromeCdpInner().finally(() => {
      this.cdpPromise = null;
    });
    return this.cdpPromise;
  }

  private async _ensureChromeCdpInner(): Promise<string | null> {
    if (!this.handle) return null;
    const readVersion = async (port: number): Promise<string | null> => {
      if (!this.handle) return null;
      try {
        const res = await this.handle.commands.run(`curl -sf http://127.0.0.1:${port}/json/version`);
        const parsed = JSON.parse(res.stdout) as { webSocketDebuggerUrl?: string };
        if (!parsed.webSocketDebuggerUrl) return null;
        const wsPath = new URL(parsed.webSocketDebuggerUrl).pathname;
        return `wss://${this.handle.getHost(9223)}${wsPath}`;
      } catch {
        return null;
      }
    };

    const existingProxy = await readVersion(9223);
    if (existingProxy) {
      this.cdpReady = true;
      return existingProxy;
    }

    const existingChrome = await readVersion(9222);
    const proxyPath = "/home/user/pip_cdp_proxy.py";
    await this.handle.files.write(proxyPath, CDP_HOST_PROXY_PY);

    if (!existingChrome) {
      await this.handle.commands.run(
        "setsid env DISPLAY=:0 google-chrome --no-sandbox --test-type --disable-dev-shm-usage --no-first-run --no-default-browser-check --start-maximized --remote-debugging-port=9222 --remote-allow-origins='*' --user-data-dir=/tmp/pip-chrome about:blank </dev/null >/tmp/pip-chrome.log 2>&1 &"
      );
    }
    await this.handle.commands.run(
      `setsid python3 ${proxyPath} </dev/null >/tmp/pip-proxy.log 2>&1 &`
    );

    for (let i = 0; i < 20; i++) {
      const url = await readVersion(9223);
      if (url) {
        this.cdpReady = true;
        return url;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    return null;
  }

  async getActiveCdpWsUrl(): Promise<string | null> {
    if (!this.apiKey || !(await this.isAlive())) return null;
    return this.ensureChromeCdp();
  }

  async ensureSandbox(forceNew = false): Promise<E2BSandboxSession> {
    if (!this.apiKey) {
      throw new Error("E2B_API_KEY is not configured.");
    }
    if (!forceNew && (await this.isAlive()) && this.session) {
      if (this.handle?.setTimeout) {
        await this.handle.setTimeout(SANDBOX_TTL_MS).catch(() => {});
        this.expiresAt = Date.now() + SANDBOX_TTL_MS;
      }
      return this.session;
    }
    await this.close();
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
      timeoutMs: SANDBOX_TTL_MS,
      network: { allowPublicTraffic: true },
    });
    await sandbox.stream.start();
    const streamUrl = sandbox.stream.getUrl();
    this.handle = sandbox;
    this.cdpReady = false;
    this.expiresAt = Date.now() + SANDBOX_TTL_MS;
    this.session = {
      sandbox_id: sandbox.sandboxId,
      stream_url: streamUrl,
      status: "ready",
      created_at: new Date().toISOString(),
    };
    // Pre-launch visible Google Chrome with CDP on DISPLAY=:0 so Pip can drive it live
    void this.ensureChromeCdp().catch(() => {});
    return this.session;
  }

  async openUrl(url: string): Promise<E2BSandboxSession> {
    let sess = await this.ensureSandbox();
    try {
      if (!this.handle) throw new Error("E2B sandbox handle unavailable.");
      await this.handle.open(url);
      return sess;
    } catch {
      sess = await this.ensureSandbox(true);
      if (!this.handle) throw new Error("E2B sandbox handle unavailable.");
      await this.handle.open(url);
      return sess;
    }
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
