// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { digitalDisponivel, foiCancelamento } from "./digital";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("é falso sem a variável de ambiente", () => {
  vi.stubGlobal("PublicKeyCredential", class {});
  expect(digitalDisponivel()).toBe(false);
});

it("é falso sem PublicKeyCredential no navegador", () => {
  vi.stubEnv("NEXT_PUBLIC_PASSKEY", "1");
  vi.stubGlobal("PublicKeyCredential", undefined);
  expect(digitalDisponivel()).toBe(false);
});

it("é verdadeiro com a variável e o navegador compatível", () => {
  vi.stubEnv("NEXT_PUBLIC_PASSKEY", "1");
  vi.stubGlobal("PublicKeyCredential", class {});
  expect(digitalDisponivel()).toBe(true);
});

it("reconhece cancelamento do pedido do sistema", () => {
  expect(foiCancelamento({ name: "NotAllowedError" })).toBe(true);
  expect(foiCancelamento({ name: "AbortError" })).toBe(true);
  expect(foiCancelamento({ code: "ERROR_CEREMONY_ABORTED" })).toBe(true);
  expect(foiCancelamento({ name: "WebAuthnError", cause: { name: "NotAllowedError" } })).toBe(true);
  expect(foiCancelamento({ message: "boom" })).toBe(false);
  expect(foiCancelamento(null)).toBe(false);
});
