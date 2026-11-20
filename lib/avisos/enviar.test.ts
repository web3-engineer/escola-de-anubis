import { afterEach, describe, expect, it, vi } from "vitest";
import { enviadorWebPush, enviarPush, type EnviadorPush, type InscricaoPush } from "./enviar";

const insc = (id: string, falhas = 0): InscricaoPush => ({ id, endpoint: `https://fcm.googleapis.com/${id}`, p256dh: "p", auth: "a", falhas });
const aviso = { titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href: "/ritual" };
const falhaCom = (statusCode: number): EnviadorPush => async () => {
  throw Object.assign(new Error("push falhou"), { statusCode });
};

describe("enviarPush", () => {
  it("sucesso entra em ok", async () => {
    const r = await enviarPush([insc("1")], aviso, async () => {});
    expect(r).toEqual({ ok: ["1"], removidas: [], falhou: [] });
  });

  it("404 e 410 removem a inscrição sem lançar (aparelho desinstalou ou revogou)", async () => {
    for (const status of [404, 410]) {
      const r = await enviarPush([insc("1")], aviso, falhaCom(status));
      expect(r.removidas).toEqual(["1"]);
      expect(r.ok).toEqual([]);
    }
  });

  it("erro 500 conta falha; na terceira seguida remove", async () => {
    expect((await enviarPush([insc("1", 0)], aviso, falhaCom(500))).falhou).toEqual(["1"]);
    expect((await enviarPush([insc("2", 1)], aviso, falhaCom(500))).falhou).toEqual(["2"]);
    expect((await enviarPush([insc("3", 2)], aviso, falhaCom(500))).removidas).toEqual(["3"]);
  });

  it("erro sem código (rede) também conta como falha", async () => {
    const r = await enviarPush([insc("1")], aviso, async () => {
      throw new Error("ECONNRESET");
    });
    expect(r.falhou).toEqual(["1"]);
  });

  it("o payload é JSON com título, corpo e href e nada mais", async () => {
    let recebido = "";
    await enviarPush([insc("1")], aviso, async (_, payload) => {
      recebido = payload;
    });
    expect(JSON.parse(recebido)).toEqual(aviso);
  });

  it("uma inscrição ruim não impede as outras", async () => {
    const enviar: EnviadorPush = async (i) => {
      if (i.id === "ruim") throw Object.assign(new Error("x"), { statusCode: 410 });
    };
    const r = await enviarPush([insc("ruim"), insc("boa")], aviso, enviar);
    expect(r.ok).toEqual(["boa"]);
    expect(r.removidas).toEqual(["ruim"]);
  });

  it("sem inscrições não chama o enviador", async () => {
    let chamadas = 0;
    const r = await enviarPush([], aviso, async () => {
      chamadas += 1;
    });
    expect(chamadas).toBe(0);
    expect(r).toEqual({ ok: [], removidas: [], falhou: [] });
  });
});

describe("enviadorWebPush", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sem as chaves VAPID, falha com mensagem clara", () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "");
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    vi.stubEnv("VAPID_SUBJECT", "");
    expect(() => enviadorWebPush()).toThrow(/VAPID/);
  });

  it("usa o web-push de verdade: aceita as chaves e recusa a inscrição inválida antes de qualquer rede", async () => {
    const w = await import("web-push");
    const k = w.generateVAPIDKeys();
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", k.publicKey);
    vi.stubEnv("VAPID_PRIVATE_KEY", k.privateKey);
    vi.stubEnv("VAPID_SUBJECT", "mailto:teste@exemplo.com");
    // p256dh/auth "p"/"a" não são chaves válidas: a biblioteca rejeita na validação, sem abrir conexão.
    await expect(enviadorWebPush()(insc("1"), "{}")).rejects.toThrow(/p256dh|auth|key/i);
  });
});

describe("enviadorWebPush: defesa contra endpoint forjado", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("recusa, sem abrir conexão, um endpoint fora dos serviços de push (e o trata como inscrição a remover)", async () => {
    const w = await import("web-push");
    const k = w.generateVAPIDKeys();
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", k.publicKey);
    vi.stubEnv("VAPID_PRIVATE_KEY", k.privateKey);
    vi.stubEnv("VAPID_SUBJECT", "mailto:teste@exemplo.com");
    const forjada = { ...insc("x"), endpoint: "https://169.254.169.254/latest/meta-data" };
    await expect(enviadorWebPush()(forjada, "{}")).rejects.toMatchObject({ statusCode: 410 });
    // E o ciclo transforma isso em remoção:
    const r = await enviarPush([forjada], aviso, enviadorWebPush());
    expect(r.removidas).toEqual(["x"]);
  });
});
