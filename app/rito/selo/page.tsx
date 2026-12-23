import { redirect } from "next/navigation";
import { Revelacao } from "@/components/rito/Revelacao";
import type { Mapa } from "@/lib/astro/tipos";
import { lerNodo, lerRaio, lerSigno } from "@/lib/conteudo/astro";
import { capitulo } from "@/lib/desperto/capitulos";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { podeGerarAgora, temFrase } from "@/lib/rito/fraseInicial.servidor";
import { roteiroDoSelo } from "@/lib/ceu/roteiroDoSelo";
import { montarRevelacoes } from "@/lib/rito/revelacoes";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Seu Selo" };

export default async function Selo() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) redirect("/rito/nascimento");
  const faltaFrase = (await temFrase(s.user.id)) === false && (await podeGerarAgora(s));
  const cap = capitulo(s.perfil.capitulo ?? 1);
  const revelacoes = montarRevelacoes(data.dados, cap, { signo: lerSigno, nodo: lerNodo, raio: lerRaio });
  return (
    <Revelacao
      nome={s.perfil.nome_exibicao}
      mapa={data.dados}
      revelacoes={revelacoes}
      viagem={roteiroDoSelo(data.dados, revelacoes, cap.n)}
      proximo={faltaFrase ? { href: "/rito/frase", rotulo: "Guardar a minha chave" } : { href: "/rito/instalar", rotulo: "Continuar" }}
    />
  );
}
