import "server-only";
import { redirect } from "next/navigation";
import { exigirMembro } from "@/lib/sessao";

/** Aprovado na Alquimia (ou admin); senão, volta ao portão. O RLS também barra os cadernos no banco. */
export async function exigirAlquimia() {
  const s = await exigirMembro();
  if (s.perfil.alquimia_status !== "aprovado" && s.perfil.papel !== "admin") redirect("/alquimia");
  return s;
}
