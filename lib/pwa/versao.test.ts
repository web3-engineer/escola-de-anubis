import { afterEach, describe, expect, it, vi } from "vitest";
import { versaoDoServidor } from "./versao";

afterEach(() => { vi.unstubAllEnvs(); });

describe("versaoDoServidor", () => {
  it("usa a versão gravada na imagem na hora de publicar", () => {
    vi.stubEnv("APP_VERSAO", "af4e156");
    expect(versaoDoServidor()).toBe("af4e156");
  });
  it("sem versão, é a cópia local", () => {
    vi.stubEnv("APP_VERSAO", "");
    expect(versaoDoServidor()).toBe("local");
  });
});
