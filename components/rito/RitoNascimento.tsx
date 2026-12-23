"use client";

import { useEffect, useState } from "react";
import { salvarNascimento } from "@/app/rito/acoes";
import { CampoCidade, type CidadeEscolhida } from "@/components/rito/CampoCidade";
import { Cartao } from "@/components/rito/Cartao";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { abrirCeu, fecharCeu } from "@/lib/ceu/palco";
import { MARCO } from "@/lib/rito/cena";
import { desfazerCartao, recuar } from "@/lib/rito/portal";
import { letras, type Camada } from "@/lib/rito/mandala";

export type Inicial = { nome: string; data?: string; hora?: string | null; cidade?: CidadeEscolhida };
const PASSOS = ["nome", "data", "hora", "cidade"] as const;
type Passo = (typeof PASSOS)[number];

/**
 * Dia, hora e cidade, um cartão de cada vez. O nome já veio da credencial: só aparece aqui para quem ainda está sem ele
 * (começou o rito antes de os dois virarem um) ou para o membro que refaz os dados (`refazer`) e quer trocá-lo.
 */
export function RitoNascimento({ inicial, refazer = false }: { inicial: Inicial; refazer?: boolean }) {
  const [passos] = useState<readonly Passo[]>(() => (refazer || !inicial.nome ? PASSOS : PASSOS.filter((p) => p !== "nome")));
  const [passo, setPasso] = useState<Passo>(passos[0]!);
  const [nome, setNome] = useState(inicial.nome);
  const [data, setData] = useState(inicial.data ?? "");
  const [hora, setHora] = useState(inicial.hora ?? "");
  const [cidade, setCidade] = useState<CidadeEscolhida | null>(inicial.cidade ?? null);
  const [busca, setBusca] = useState("");
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => setPasso(PASSOS.find((p) => p === campo) ?? "cidade"));

  const calmo = useMenosMovimento();

  // O céu já fica carregado enquanto a pessoa procura a cidade; se o servidor recusar os dados, ele sai e o cartão volta.
  useEffect(() => {
    if (passo === "cidade" && !calmo) void import("@/lib/ceu/cena").catch(() => {});
  }, [passo, calmo]);
  useEffect(() => {
    if (!erro) return;
    recuar();
    fecharCeu();
  }, [erro]);

  const ir = (p: Passo) => {
    setErro(undefined);
    setPasso(p);
  };
  const anterior = passos[passos.indexOf(passo) - 1];
  const fracao = { nome: letras(nome, 10), data: data ? 1 : 0, hora: hora ? 1 : 0, cidade: cidade ? 1 : letras(busca, 10) * 0.6 }[passo];
  const comum = { chave: passo, acesas: MARCO[passo], desenho: [passo, fracao] as [Camada, number], erro, ocupado, aoVoltar: anterior && (() => ir(anterior)) };

  if (passo === "nome") {
    return (
      <Cartao {...comum} titulo="Como quer ser chamado na Escola?" ajuda={refazer ? "É o nome que a tribo vê. Para entrar, continua valendo o primeiro que você escolheu." : "É o nome que a tribo vê."} aoSeguir={() => (nome.trim() ? ir("data") : setErro("Diga como quer ser chamado na Escola."))}>
        <Rotulo htmlFor="nome">Seu nome aqui dentro</Rotulo>
        <Entrada id="nome" data-foco value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="nickname" placeholder="ex.: Centelha" />
      </Cartao>
    );
  }

  if (passo === "data") {
    return (
      <Cartao
        {...comum}
        titulo="Em que dia você nasceu?"
        ajuda="Só você vê o seu nascimento."
        aoSeguir={() => {
          const hoje = new Date().toISOString().slice(0, 10);
          if (!data) return setErro("Escolha o dia do seu nascimento.");
          if (data < "1900-01-01" || data > hoje) return setErro("Confira a data de nascimento.");
          ir("hora");
        }}
      >
        <Rotulo htmlFor="data">Data de nascimento</Rotulo>
        <Entrada id="data" data-foco type="date" min="1900-01-01" value={data} onChange={(e) => setData(e.target.value)} />
      </Cartao>
    );
  }

  if (passo === "hora") {
    return (
      <Cartao
        {...comum}
        titulo="A que horas você nasceu?"
        ajuda="Costuma estar na certidão de nascimento. Com a hora, o Selo mostra também o seu Ascendente."
        aoSeguir={() => (hora ? ir("cidade") : setErro("Informe a hora ou toque em “Não sei a hora”."))}
      >
        <Rotulo htmlFor="hora">Hora</Rotulo>
        <Entrada id="hora" data-foco type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
        <button
          type="button"
          onClick={() => {
            setHora("");
            ir("cidade");
          }}
          className="mt-4 font-leitura text-lg text-pergaminho/90 underline underline-offset-4 hover:text-ouro"
        >
          Não sei a hora
        </button>
      </Cartao>
    );
  }

  return (
    <Cartao
      {...comum}
      titulo="Em que cidade você nasceu?"
      rotulo={ocupado && calmo ? "Desenhando o céu" : refazer ? "Redesenhar meu Selo" : "Continuar"}
      aoSeguir={() => {
        if (!cidade) return setErro("Escolha a cidade na lista.");
        if (!calmo) desfazerCartao(document.querySelector("main .rito-cartao"));
        const visto = calmo ? undefined : abrirCeu({ data, hora: hora || null, lat: cidade.lat, lon: cidade.lon, fuso: cidade.fuso }, cidade.rotulo.split(",")[0]!);
        enviar(async () => {
          // Quem refaz os dados vai para fora do rito, e o céu não vai junto: ali, primeiro a cena, depois o envio.
          if (refazer) await visto;
          return salvarNascimento({}, paraForm({ nome, data, hora, semHora: !hora, cidade: cidade.rotulo, lat: String(cidade.lat), lon: String(cidade.lon), fuso: cidade.fuso }));
        });
      }}
    >
      <CampoCidade cidade={cidade} aoEscolher={setCidade} aoDigitar={setBusca} />
    </Cartao>
  );
}
