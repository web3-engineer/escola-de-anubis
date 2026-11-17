import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cliente com service role. Só no servidor, só para o que o RLS não cobre (apagar conta, promover admin). */
export function criarClienteAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
