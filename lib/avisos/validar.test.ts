import { describe, expect, it } from "vitest";
import { EsquemaInscricao, endpointPermitido, urlBase64ParaBytes } from "./validar";

describe("endpointPermitido", () => {
  it("aceita os serviços de push conhecidos", () => {
    for (const u of [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/x",
      "https://web.push.apple.com/Q",
      "https://api.sandbox.push.apple.com/3/device/x",
      "https://wns2-par02p.notify.windows.com/w/?token=x",
    ]) {
      expect(endpointPermitido(u), u).toBe(true);
    }
  });

  it("recusa host arbitrário, http, IP interno e truques de URL", () => {
    for (const u of [
      "https://interno.exemplo.com/x",
      "http://fcm.googleapis.com/x",
      "https://169.254.169.254/latest/meta-data",
      "https://localhost/x",
      "https://fcm.googleapis.com.atacante.com/x",
      "https://atacante.com/fcm.googleapis.com",
      "https://notify.windows.com.evil.io/x",
      "https://evilnotify.windows.com.br/x",
      "https://fcm.googleapis.com:8443/x",
      "https://usuario:senha@fcm.googleapis.com/x",
      "javascript:alert(1)",
      "",
      "não é url",
    ]) {
      expect(endpointPermitido(u), u).toBe(false);
    }
  });
});

describe("EsquemaInscricao", () => {
  const boa = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "BPk", auth: "xyz" };

  it("aceita uma inscrição completa", () => {
    expect(EsquemaInscricao.safeParse(boa).success).toBe(true);
  });

  it("exige as três chaves não vazias e o endpoint permitido", () => {
    expect(EsquemaInscricao.safeParse({ ...boa, auth: "" }).success).toBe(false);
    expect(EsquemaInscricao.safeParse({ ...boa, p256dh: "" }).success).toBe(false);
    expect(EsquemaInscricao.safeParse({ endpoint: boa.endpoint, p256dh: "x" }).success).toBe(false);
    expect(EsquemaInscricao.safeParse({ ...boa, endpoint: "https://interno.exemplo.com/x" }).success).toBe(false);
  });

  it("recusa campos gigantes", () => {
    expect(EsquemaInscricao.safeParse({ ...boa, p256dh: "a".repeat(5000) }).success).toBe(false);
  });
});

describe("urlBase64ParaBytes", () => {
  it("decodifica base64url sem padding", () => {
    expect(Array.from(urlBase64ParaBytes("SGVsbG8"))).toEqual([72, 101, 108, 108, 111]); // "Hello"
  });

  it("entende - e _ no lugar de + e /", () => {
    expect(Array.from(urlBase64ParaBytes("-_8"))).toEqual([0xfb, 0xff]);
  });
});
