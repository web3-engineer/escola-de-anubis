import { lerQuadro } from "@/lib/ressonancia/disco";

/** O desenho das 24 horas do sensor. Muda uma vez por hora; fica fora da leitura de cada 20 segundos por ser maior. */
export async function GET() {
  const q = await lerQuadro();
  if (!q) return Response.json({ erro: "O desenho do dia ainda está sendo feito." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json(q, { headers: { "Cache-Control": "public, max-age=300" } });
}
