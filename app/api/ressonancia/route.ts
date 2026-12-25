import { avisarOuvinte, lerAgora } from "@/lib/ressonancia/disco";

/** A leitura de agora: raios, sensor e a lista de músicas. Aberta a todos; não toca no banco. */
export async function GET() {
  const [r] = await Promise.all([lerAgora(), avisarOuvinte()]);
  if (!r) return Response.json({ erro: "A primeira leitura ainda está chegando." }, { status: 503 });
  return Response.json(r, { headers: { "Cache-Control": "no-store" } });
}
