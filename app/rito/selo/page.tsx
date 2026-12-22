import { redirect } from "next/navigation";
import { Revelacao } from "@/components/rito/Revelacao";
import type { Mapa } from "@/lib/astro/tipos";
import { lerNodo, lerRaio, lerSigno } from "@/lib/conteudo/astro";
import { capitulo } from "@/lib/desperto/capitulos";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { podeGerarPrimeiraFrase } from "@/lib/rito/fraseInicial";
import { temFrase } from "@/lib/rito/fraseInicial.servidor";
import { montarRevelacoes } from "@/lib/rito/revelacoes";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Seu Selo" };

export default async function Selo() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) redirect("/rito/nascimento");
  const faltaFrase = podeGerarPrimeiraFrase(s.perfil, s.user.created_at) && !(await temFrase(s.user.id));
  return (
    <Revelacao
      nome={s.perfil.nome_exibicao}
      mapa={data.dados}
      revelacoes={montarRevelacoes(data.dados, capitulo(s.perfil.capitulo ?? 1), { signo: lerSigno, nodo: lerNodo, raio: lerRaio })}
      proximo={faltaFrase ? { href: "/rito/frase", rotulo: "Guardar a minha chave" } : { href: "/rito/instalar", rotulo: "Continuar" }}
    />
  );
}
