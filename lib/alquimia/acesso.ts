import "server-only";
import { redirect } from "next/navigation";
import { exigirMembro } from "@/lib/sessao";

/** Aprovado na Alquimia (ou admin); senão, volta ao portão. O RLS também barra os cadernos no banco. */
export async function exigirAlquimia(sala?: "a" | "b") {
  const s = await exigirMembro();
  if (s.perfil.papel === "admin") return s;
  if (s.perfil.alquimia_status !== "aprovado") redirect("/alquimia");
  if (sala && !s.perfil.alquimia_salas?.includes(sala)) redirect("/alquimia");
  return s;
}
