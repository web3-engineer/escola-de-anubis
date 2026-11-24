import { versaoDoServidor } from "@/lib/pwa/versao";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ versao: versaoDoServidor() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
