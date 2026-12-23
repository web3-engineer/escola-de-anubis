import "server-only";
import { spawn } from "node:child_process";
import { TRACOS } from "./regras";

/** Só arquivos de vídeo e som de verdade: listas (HLS, concat) poderiam apontar para outros arquivos do servidor. */
const FORMATOS = "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mpegts,mpeg,flv,mp3,aac,wav,ogg,flac,amr,amrnb,amrwb,caf,aiff";
export const ENTRADA = ["-protocol_whitelist", "file", "-format_whitelist", FORMATOS];
const LIMITE_MS = 15 * 60_000;

/** Roda sem shell; devolve a saída. Baixa prioridade: o site e os vizinhos do servidor vêm antes. */
export function rodar(programa: "ffmpeg" | "ffprobe", args: string[], limiteMs = LIMITE_MS): Promise<Buffer> {
  return new Promise((ok, falha) => {
    const p = spawn("nice", ["-n", "12", programa, ...args], { stdio: ["ignore", "pipe", "pipe"] });
    const saida: Buffer[] = [];
    let erros = "";
    const relogio = setTimeout(() => p.kill("SIGKILL"), limiteMs);
    p.stdout.on("data", (b: Buffer) => saida.push(b));
    p.stderr.on("data", (b: Buffer) => { erros = (erros + b.toString()).slice(-2000); });
    p.on("error", (e) => { clearTimeout(relogio); falha(e); });
    p.on("close", (codigo) => {
      clearTimeout(relogio);
      if (codigo === 0) ok(Buffer.concat(saida));
      else falha(new Error(`${programa} saiu com ${codigo}: ${erros.trim().split("\n").slice(-3).join(" | ")}`));
    });
  });
}

export type Medidas = { duracao: number | null; video: { largura: number; altura: number; hdr: boolean; quadros: number } | null; audio: boolean };

/** O que há dentro do arquivo, já com a rotação do celular aplicada. */
export function lerMedidas(json: string): Medidas {
  type Faixa = { codec_type?: string; width?: number; height?: number; color_transfer?: string; avg_frame_rate?: string; disposition?: { attached_pic?: number }; side_data_list?: { rotation?: number }[]; tags?: { rotate?: string } };
  const d = JSON.parse(json) as { format?: { duration?: string }; streams?: Faixa[] };
  const faixas = d.streams ?? [];
  // A capa de um MP3 também aparece como "vídeo".
  const v = faixas.find((f) => f.codec_type === "video" && !f.disposition?.attached_pic && f.width && f.height);
  const giro = Math.abs(Number(v?.side_data_list?.find((x) => x.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0)) % 180;
  const [n, m] = (v?.avg_frame_rate ?? "").split("/").map(Number);
  const duracao = Number(d.format?.duration);
  return {
    duracao: Number.isFinite(duracao) && duracao > 0 ? duracao : null,
    video: v ? { largura: giro === 90 ? v.height! : v.width!, altura: giro === 90 ? v.width! : v.height!, hdr: ["arib-std-b67", "smpte2084"].includes(v.color_transfer ?? ""), quadros: n && m ? n / m : 0 } : null,
    audio: faixas.some((f) => f.codec_type === "audio"),
  };
}
export const medir = async (arquivo: string) => lerMedidas((await rodar("ffprobe", ["-v", "error", ...ENTRADA, "-print_format", "json", "-show_format", "-show_streams", arquivo], 60_000)).toString());

const PARA_SDR = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,";

/** H.264 de até 720p que toca em qualquer aparelho, com o começo do arquivo pronto para tocar, e sem lugar, data ou modelo da câmera. */
export function argsVideo(de: string, para: string, o: { segundos: number; hdr: boolean; quadros: number }): string[] {
  const escala = "scale=w='trunc(iw*min(1,min(1280/max(iw,ih),720/min(iw,ih)))/2)*2':h='trunc(ih*min(1,min(1280/max(iw,ih),720/min(iw,ih)))/2)*2'";
  return [
    "-y", "-nostdin", "-v", "error", ...ENTRADA, "-i", de, "-t", String(o.segundos),
    "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn", "-map_metadata", "-1", "-map_chapters", "-1",
    "-vf", `${escala},${o.hdr ? PARA_SDR : ""}setsar=1,format=yuv420p`, ...(o.quadros > 31 || o.quadros === 0 ? ["-r", "30"] : []),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-maxrate", "3500k", "-bufsize", "7000k", "-profile:v", "high", "-threads", "3",
    "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-ar", "48000", "-movflags", "+faststart", "-f", "mp4", para,
  ];
}
export const argsAudio = (de: string, para: string, segundos: number) => ["-y", "-nostdin", "-v", "error", ...ENTRADA, "-i", de, "-t", String(segundos), "-map", "0:a:0", "-vn", "-sn", "-dn", "-map_metadata", "-1", "-map_chapters", "-1", "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-ar", "48000", "-movflags", "+faststart", "-f", "mp4", para];
/** A gravação da live já sai em H.264: só troca de embalagem, sem recomprimir. */
export const argsCopia = (de: string, para: string) => ["-y", "-nostdin", "-v", "error", ...ENTRADA, "-i", de, "-map", "0:v:0", "-map", "0:a:0?", "-c", "copy", "-map_metadata", "-1", "-movflags", "+faststart", "-f", "mp4", para];
export const argsCapa = (de: string, para: string, em: number) => ["-y", "-nostdin", "-v", "error", ...ENTRADA, "-ss", String(em), "-i", de, "-frames:v", "1", "-q:v", "4", "-map_metadata", "-1", "-f", "image2", "-update", "1", para];

/** A altura de cada traço, de 4 a 100, a partir do som cru (16 bits, um canal). */
export function desenharOnda(pcm: Buffer, tracos = TRACOS): number[] {
  const amostras = Math.floor(pcm.length / 2);
  if (!amostras) return Array.from({ length: tracos }, () => 4);
  const forca = Array.from({ length: tracos }, (_, i) => {
    const de = Math.floor((i * amostras) / tracos), ate = Math.max(de + 1, Math.floor(((i + 1) * amostras) / tracos));
    let soma = 0;
    for (let k = de; k < ate && k < amostras; k++) soma += pcm.readInt16LE(k * 2) ** 2;
    return Math.sqrt(soma / (ate - de));
  });
  const maior = Math.max(...forca, 1);
  return forca.map((f) => Math.max(4, Math.round((f / maior) * 100)));
}
export const lerOnda = async (arquivo: string) => desenharOnda(await rodar("ffmpeg", ["-nostdin", "-v", "error", ...ENTRADA, "-i", arquivo, "-ac", "1", "-ar", "2000", "-f", "s16le", "-"], 120_000));
