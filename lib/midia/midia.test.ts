import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { seloValido, urlMidia } from "./assinar";
import { lerFaixa } from "./faixa";
import { argsAudio, argsCapa, argsVideo, desenharOnda, lerMedidas, lerOnda, medir, rodar } from "./ffmpeg";
import { relogio, tipoDoArquivo, TRACOS } from "./regras";

const DONO = "00000000-0000-4000-8000-00000000000a", ID = "00000000-0000-4000-8000-00000000000b";

it("reconhece foto, vídeo e áudio, mesmo quando o celular não diz o tipo", () => {
  expect([["image/jpeg", "a"], ["", "IMG_1.HEIC"], ["video/quicktime", "a"], ["", "IMG_2.MOV"], ["audio/mpeg", "a"], ["", "voz.m4a"], ["application/pdf", "a.pdf"], ["", "sem-nome"]].map(([type, name]) => tipoDoArquivo({ type: type!, name: name! }))).toEqual(["foto", "foto", "video", "video", "audio", "audio", null, null]);
});

it("mostra o tempo como um relógio", () => {
  expect([0, 65.9, 3700, NaN].map(relogio)).toEqual(["0:00", "1:05", "1:01:40", "0:00"]);
});

it("lê o pedaço pedido pelo tocador", () => {
  expect(lerFaixa(null, 100)).toBeNull();
  expect(lerFaixa("bytes=0-1", 100)).toEqual({ de: 0, ate: 1 });
  expect(lerFaixa("bytes=50-", 100)).toEqual({ de: 50, ate: 99 });
  expect(lerFaixa("bytes=-10", 100)).toEqual({ de: 90, ate: 99 });
  expect(lerFaixa("bytes=0-999", 100)).toEqual({ de: 0, ate: 99 });
  expect(lerFaixa("bytes=100-", 100)).toBe("fora");
  expect(lerFaixa("bytes=9-2", 100)).toBe("fora");
  expect(lerFaixa("bytes=-", 100)).toBeNull();
});

describe("endereço assinado", () => {
  beforeAll(() => { process.env.SUPABASE_SERVICE_ROLE_KEY = "segredo-de-teste"; });
  const partes = (url: string) => { const u = new URL(url, "http://x"); return [u.searchParams.get("ate"), u.searchParams.get("s")] as const; };
  it("abre só o arquivo assinado, e só enquanto vale", () => {
    const agora = Date.UTC(2026, 11, 23, 12);
    const [ate, s] = partes(urlMidia(DONO, ID, "video.mp4", agora));
    expect(seloValido(DONO, ID, "video.mp4", ate, s, agora)).toBe(true);
    expect(seloValido(DONO, ID, "video.mp4", ate, s, agora + 2.9 * 3600_000)).toBe(true);
    expect(seloValido(DONO, ID, "video.mp4", ate, s, agora + 6.1 * 3600_000)).toBe(false);
    expect(seloValido(DONO, ID, "capa.jpg", ate, s, agora)).toBe(false);
    expect(seloValido(ID, DONO, "video.mp4", ate, s, agora)).toBe(false);
    expect(seloValido(DONO, ID, "video.mp4", String(Number(ate) + 10800), s, agora)).toBe(false);
    expect(seloValido(DONO, ID, "video.mp4", null, null, agora)).toBe(false);
  });
  it("não muda a cada visita, para o aparelho reaproveitar", () => {
    const agora = Date.UTC(2026, 11, 23, 12);
    expect(urlMidia(DONO, ID, "video.mp4", agora)).toBe(urlMidia(DONO, ID, "video.mp4", agora + 60_000));
  });
});

it("entende a rotação do celular e não confunde a capa de um MP3 com vídeo", () => {
  const deitado = lerMedidas(JSON.stringify({ format: { duration: "4.5" }, streams: [{ codec_type: "video", width: 1920, height: 1080, avg_frame_rate: "60/1", color_transfer: "arib-std-b67", side_data_list: [{ rotation: -90 }] }, { codec_type: "audio" }] }));
  expect(deitado).toEqual({ duracao: 4.5, video: { largura: 1080, altura: 1920, hdr: true, quadros: 60 }, audio: true });
  expect(lerMedidas(JSON.stringify({ format: {}, streams: [{ codec_type: "audio" }, { codec_type: "video", width: 500, height: 500, disposition: { attached_pic: 1 } }] }))).toEqual({ duracao: null, video: null, audio: true });
});

it("desenha o som: silêncio baixo, som alto", () => {
  const pcm = Buffer.alloc(8000);
  for (let i = 2000; i < 4000; i++) pcm.writeInt16LE(i % 2 ? 20000 : -20000, i * 2);
  const o = desenharOnda(pcm);
  expect(o).toHaveLength(TRACOS);
  expect([o[0], o.at(-1)]).toEqual([4, 100]);
  expect(desenharOnda(Buffer.alloc(0))).toHaveLength(TRACOS);
});

const temFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
describe.skipIf(!temFfmpeg)("com ffmpeg de verdade", () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "midia-"));
  const em = (n: string) => path.join(pasta, n);
  const gerar = (...args: string[]) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args]);

  it("converte o vídeo para 720p em H.264, sem o lugar onde foi gravado", async () => {
    gerar("-f", "lavfi", "-i", "testsrc=size=1081x1921:rate=60:duration=1", "-f", "lavfi", "-i", "sine=duration=1", "-c:v", "libx264", "-pix_fmt", "yuv444p", "-metadata", "location=-04.3-038.9/", "-metadata", "title=segredo", "-movflags", "use_metadata_tags", em("a.mov"));
    await rodar("ffmpeg", argsVideo(em("a.mov"), em("a.tmp"), { segundos: 180, hdr: false, quadros: 60 }));
    const m = await medir(em("a.tmp"));
    expect(m.video).toMatchObject({ largura: 720, altura: 1278, quadros: 30 });
    expect(m.audio).toBe(true);
    const cru = readFileSync(em("a.tmp"));
    expect(cru.includes("segredo") || cru.includes("-04.3-038.9")).toBe(false);
    expect(cru.indexOf("moov")).toBeLessThan(cru.indexOf("mdat"));
    await rodar("ffmpeg", argsCapa(em("a.tmp"), em("capa.jpg"), 0.5));
    expect(readFileSync(em("capa.jpg")).subarray(0, 2).toString("hex")).toBe("ffd8");
  }, 30_000);

  it("não aumenta vídeo pequeno e aceita vídeo mudo", async () => {
    gerar("-f", "lavfi", "-i", "testsrc=size=320x240:rate=25:duration=1", em("b.webm"));
    await rodar("ffmpeg", argsVideo(em("b.webm"), em("b.tmp"), { segundos: 180, hdr: false, quadros: 25 }));
    expect(await medir(em("b.tmp"))).toMatchObject({ video: { largura: 320, altura: 240 }, audio: false });
  }, 30_000);

  it("converte áudio e desenha a onda", async () => {
    gerar("-f", "lavfi", "-i", "sine=duration=2", em("c.wav"));
    await rodar("ffmpeg", argsAudio(em("c.wav"), em("c.tmp"), 60));
    const m = await medir(em("c.tmp"));
    expect(m.video).toBeNull();
    expect(m.duracao).toBeCloseTo(2, 0);
    expect((await lerOnda(em("c.tmp"))).length).toBe(TRACOS);
  }, 30_000);

  it("recusa uma lista disfarçada de vídeo, que leria outros arquivos do servidor", async () => {
    writeFileSync(em("lista"), `#EXTM3U\n#EXT-X-TARGETDURATION:1\n#EXTINF:1,\n${em("a.tmp")}\n#EXT-X-ENDLIST\n`);
    writeFileSync(em("concat"), `ffconcat version 1.0\nfile '${em("a.tmp")}'\n`);
    await expect(medir(em("lista"))).rejects.toThrow();
    await expect(medir(em("concat"))).rejects.toThrow();
  }, 30_000);
});
