import { redirect } from "next/navigation";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

/** Endereço antigo do rito, de quando havia perguntas: quem ainda o tem aberto segue de onde parou. */
export default async function Perguntas() {
  const s = await obterSessao();
  redirect(s ? destinoPorEtapa(s.perfil.rito_etapa) : "/rito/entrar");
}
