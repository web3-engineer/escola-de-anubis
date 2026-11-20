import { NextResponse, type NextRequest } from "next/server";
import { criarDepsSupabase } from "@/lib/avisos/ciclo.supabase";
import { executarCiclo } from "@/lib/avisos/ciclo";
import { autorizadoCron } from "@/lib/avisos/cron";

export const maxDuration = 60;

/**
 * GET → roda um ciclo de avisos (lembretes do ritual). Chamada pelo agendador a cada 15 minutos com
 * `Authorization: Bearer <CRON_SECRET>`. O proxy deixa esta rota passar sem sessão; o segredo é o único controle.
 */
export async function GET(req: NextRequest) {
  if (!autorizadoCron(req.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  }
  try {
    return NextResponse.json(await executarCiclo(new Date(), criarDepsSupabase()), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("cron de avisos falhou:", e instanceof Error ? e.message : e);
    return NextResponse.json({ erro: "O ciclo de avisos falhou." }, { status: 500 });
  }
}
