import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** Quem está em ADMIN_EMAILS vira admin no login e não precisa de convite (é o dono). */
export async function promoverSeDono(userId: string, email: string | undefined) {
  const lista = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!email || !lista.includes(email.toLowerCase()) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const admin = criarClienteAdmin();
  const { data } = await admin.from("profiles").select("papel, rito_etapa").eq("id", userId).single<{ papel: string; rito_etapa: string }>();
  if (!data) return;
  await admin
    .from("profiles")
    .update({ papel: "admin", ...(data.rito_etapa === "convite" ? { rito_etapa: "nascimento", maior_18_em: new Date().toISOString() } : {}) })
    .eq("id", userId);
}
