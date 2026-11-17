import { NextResponse, type NextRequest } from "next/server";
import { buscarCidade } from "@/lib/geo/buscarCidade";

/** Autocompletar de cidade do nascimento. Só para quem está logado (o proxy barra o resto). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  try {
    return NextResponse.json({ cidades: await buscarCidade(q) });
  } catch {
    return NextResponse.json({ cidades: [], erro: "A busca de cidades não respondeu. Tente de novo." }, { status: 502 });
  }
}
