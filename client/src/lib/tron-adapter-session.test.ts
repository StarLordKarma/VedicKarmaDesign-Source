import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";
const require = createRequire(import.meta.url);
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
// Exercise both installed package entry points without accessing a real wallet.
describe.each(["import", "require"] as const)("TRON adapter %s session", (entry) => {
  it("preserves notification requests and the selected account", async () => {
    vi.useFakeTimers();
    const { MetaMaskAdapter } = entry === "import" ? await import("@metamask/connect-tron") : require("@metamask/connect-tron");
    const scope = "tron:728126428";
    const address = "TLjWhpJwVAmYYv55CVYDVppenstMXvX3si";
    const session = { sessionScopes: { [scope]: { accounts: [`${scope}:${address}`] } } };
    let notify: (event: unknown) => void = () => {};
    const removeNotification = vi.fn();
    const createSession = vi.fn(async () => {
      notify({ method: "wallet_notify", params: { notification: { method: "metamask_accountsChanged", params: [address] } } });
      return session;
    });
    const updateSession = vi.fn();
    const context = { _client: { onNotification: vi.fn((handler: (event: unknown) => void) => { notify = handler; return removeNotification; }), createSession }, updateSession };
    await (MetaMaskAdapter.prototype as any).createSession.call(context, scope, [address]);
    expect(createSession).toHaveBeenCalledWith({ optionalScopes: { [scope]: { accounts: [`${scope}:${address}`], methods: [], notifications: [] } }, sessionProperties: { tron_accountChanged_notifications: true } });
    expect(removeNotification).toHaveBeenCalledOnce();
    expect(updateSession).toHaveBeenCalledWith(session, undefined, address);
  });
});
