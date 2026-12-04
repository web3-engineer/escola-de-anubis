import { describe, expect, it } from "vitest";
import { chaveDoPedido } from "./ip";

const sha = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

describe("chaveDoPedido", () => {
  it("usa o primeiro IP de x-forwarded-for", async () => {
    const k = await chaveDoPedido(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" }));
    expect(k).toBe(await sha("1.1.1.1"));
    expect(k).toMatch(/^[0-9a-f]{64}$/);
  });
  it("cai para x-real-ip", async () => {
    expect(await chaveDoPedido(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe(await sha("3.3.3.3"));
  });
  it("cai para sem-ip", async () => {
    expect(await chaveDoPedido(new Headers())).toBe(await sha("sem-ip"));
  });
});
