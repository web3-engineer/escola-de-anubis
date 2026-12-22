import { describe, expect, it } from "vitest";
import { ehRoboDePrevia, resumoVisitante } from "./cliques";

describe("ehRoboDePrevia", () => {
  it("reconhece as prévias de link dos apps", () => {
    expect(ehRoboDePrevia("WhatsApp/2.23.20.0 A")).toBe(true);
    expect(ehRoboDePrevia("facebookexternalhit/1.1")).toBe(true);
    expect(ehRoboDePrevia("TelegramBot (like TwitterBot)")).toBe(true);
    expect(ehRoboDePrevia("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(ehRoboDePrevia(null)).toBe(true);
    expect(ehRoboDePrevia("")).toBe(true);
  });
  it("deixa passar o navegador de dentro do Telegram, LinkedIn e Pinterest", () => {
    expect(ehRoboDePrevia("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 Telegram-Android/11.4.2")).toBe(false);
    expect(ehRoboDePrevia("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 [LinkedInApp]/9.30")).toBe(false);
    expect(ehRoboDePrevia("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 [Pinterest/iOS]")).toBe(false);
    expect(ehRoboDePrevia("LinkedInBot/1.0")).toBe(true);
    expect(ehRoboDePrevia("Pinterest/0.2 (+https://www.pinterest.com/bot.html)")).toBe(true);
  });
  it("deixa passar navegadores, inclusive o do Instagram", () => {
    expect(ehRoboDePrevia("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 300.0")).toBe(false);
    expect(ehRoboDePrevia("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe(false);
  });
});

describe("resumoVisitante", () => {
  it("é um resumo fixo por dia que não mostra o IP", () => {
    const r = resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k");
    expect(r).toMatch(/^[0-9a-f]{64}$/);
    expect(r).toBe(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k"));
    expect(resumoVisitante("1.2.3.4", "UA", "2026-12-09", "k")).not.toBe(r);
    expect(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "outra")).not.toBe(r);
    expect(r).not.toContain("1.2.3.4");
  });
});
