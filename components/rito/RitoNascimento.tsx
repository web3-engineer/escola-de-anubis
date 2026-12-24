"use client";

import { useEffect, useState } from "react";
import { salvarNascimento } from "@/app/rito/acoes";
import { CampoCidade, type CidadeEscolhida } from "@/components/rito/CampoCidade";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Totens, type Selado } from "@/components/rito/Totens";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Entrada } from "@/components/ui/Campo";
import { abrirCeu, fecharCeu } from "@/lib/ceu/palco";
import { MARCO } from "@/lib/rito/cena";
import { desfazerCartao, recuar } from "@/lib/rito/portal";
import { letras, type Camada } from "@/lib/rito/mandala";
import { soar } from "@/lib/som/efeitos";

export type Inicial = { nome: string; data?: string; hora?: string | null; cidade?: CidadeEscolhida };
const PASSOS = ["nome", "data", "cidade", "hora"] as const;
type Passo = (typeof PASSOS)[number];
/** Em que totem cada pergunta fica: o de baixo é o do nome. */
const LUGAR: Record<Passo, number> = { nome: 0, data: 1, cidade: 2, hora: 2 };
/** Milissegundos em que a luz sobe de um totem ao outro, antes de o portal se abrir. */
const SELAR = 1150;

const porExtenso = (data: string) => new Date(`${data}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/**
 * O segundo totem pede o dia; o terceiro, a cidade e a hora. A última confirmação acende os três e o portal se abre sozinho.
 * O primeiro já vem selado da credencial: só se responde aqui quem ainda está sem nome (começou o rito antes de os dois virarem
 * um) ou o membro que refaz os dados (`refazer`) e quer trocá-lo.
 */
export function RitoNascimento({ inicial, refazer = false }: { inicial: Inicial; refazer?: boolean }) {
  const [passos] = useState<readonly Passo[]>(() => (refazer || !inicial.nome ? PASSOS : PASSOS.filter((p) => p !== "nome")));
  const [passo, setPasso] = useState<Passo>(passos[0]!);
  const [nome, setNome] = useState(inicial.nome);
  const [data, setData] = useState(inicial.data ?? "");
  const [hora, setHora] = useState(inicial.hora ?? "");
  const [semHora, setSemHora] = useState(!!inicial.data && !inicial.hora);
  const [cidade, setCidade] = useState<CidadeEscolhida | null>(inicial.cidade ?? null);
  const [busca, setBusca] = useState("");
  const [selado, setSelado] = useState(false);
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => setPasso(PASSOS.find((p) => p === campo) ?? "cidade"));

  const calmo = useMenosMovimento();

  // O céu já fica carregado enquanto a pessoa procura a cidade; se o servidor recusar os dados, ele sai e o cartão volta.
  useEffect(() => {
    if ((passo === "cidade" || passo === "hora") && !calmo) void import("@/lib/ceu/cena").catch(() => {});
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
  const fracao = { nome: letras(nome, 10), data: data ? 1 : 0, cidade: cidade ? 1 : letras(busca, 10) * 0.6, hora: hora || semHora ? 1 : 0 }[passo];
  const lugarDoCeu = cidade?.rotulo.split(",")[0] ?? "";
  const selados: Selado[] = [
    { rotulo: "Nome", valor: nome.trim() },
    { rotulo: "Nascimento", valor: data && porExtenso(data) },
    { rotulo: "Lugar e hora", valor: hora ? `${lugarDoCeu}, ${hora}` : lugarDoCeu },
  ];
  const comum = {
    lugar: LUGAR[passo],
    etapa: passo,
    ordem: PASSOS.indexOf(passo) + 1,
    selados,
    acesas: MARCO[passo],
    desenho: [passo, fracao] as [Camada, number],
    fechando: selado,
    chega: !passos.includes("nome"),
    erro,
    ocupado,
    aoVoltar: anterior && (() => ir(anterior)),
  };

  function selar(semHoraAgora = semHora) {
    if (!cidade) return ir("cidade");
    if (!hora && !semHoraAgora) return setErro("Informe a hora ou toque em “Não sei a hora”.");
    const horaCerta = semHoraAgora ? "" : hora;
    soar("portal");
    setSelado(true);
    enviar(async () => {
      let visto: Promise<void> | undefined;
      if (!calmo) {
        await new Promise((r) => setTimeout(r, SELAR));
        desfazerCartao(document.querySelector("main .totem[data-ativo=true]"));
        visto = abrirCeu({ data, hora: horaCerta || null, lat: cidade.lat, lon: cidade.lon, fuso: cidade.fuso }, lugarDoCeu);
      }
      try {
        // Quem refaz os dados vai para fora do rito, e o céu não vai junto: ali, primeiro a cena, depois o envio.
        if (refazer) await visto;
        const r = await salvarNascimento({}, paraForm({ nome, data, hora: horaCerta, semHora: !horaCerta, cidade: cidade.rotulo, lat: String(cidade.lat), lon: String(cidade.lon), fuso: cidade.fuso }));
        if (r?.erro) setSelado(false);
        return r;
      } catch (e) {
        setSelado(false);
        throw e;
      }
    });
  }

  if (passo === "nome") {
    return (
      <Totens {...comum} titulo="Como quer ser chamado na Escola?" ajuda={refazer ? "É o nome que a tribo vê. Para entrar, continua valendo o primeiro que você escolheu." : "É o nome que a tribo vê."} aoSeguir={() => (nome.trim() ? ir("data") : setErro("Diga como quer ser chamado na Escola."))}>
        <label htmlFor="nome" className="sr-only">Seu nome aqui dentro</label>
        <Entrada id="nome" data-foco value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="nickname" placeholder="ex.: Centelha" />
      </Totens>
    );
  }

  if (passo === "data") {
    return (
      <Totens
        {...comum}
        titulo="Em que dia você nasceu?"
        ajuda="Só você vê o seu nascimento."
        aoSeguir={() => {
          const hoje = new Date().toISOString().slice(0, 10);
          if (!data) return setErro("Escolha o dia do seu nascimento.");
          if (data < "1900-01-01" || data > hoje) return setErro("Confira a data de nascimento.");
          ir("cidade");
        }}
      >
        <label htmlFor="data" className="sr-only">Data de nascimento</label>
        <Entrada id="data" data-foco type="date" min="1900-01-01" value={data} onChange={(e) => setData(e.target.value)} />
      </Totens>
    );
  }

  if (passo === "cidade") {
    return (
      <Totens {...comum} titulo="Em que cidade você nasceu?" aoSeguir={() => (cidade ? ir("hora") : setErro("Escolha a cidade na lista."))}>
        <CampoCidade
          cidade={cidade}
          aoDigitar={setBusca}
          aoEscolher={(c) => {
            setCidade(c);
            // Escolher na lista já é confirmar.
            if (c) ir("hora");
          }}
        />
      </Totens>
    );
  }

  return (
    <Totens
      {...comum}
      topo={lugarDoCeu}
      titulo="A que horas você nasceu?"
      ajuda="Está na certidão e revela o Ascendente."
      rotulo={ocupado && calmo ? "Desenhando o céu" : refazer ? "Redesenhar meu Selo" : "Abrir o meu céu"}
      aoSeguir={() => selar()}
    >
      <label htmlFor="hora" className="sr-only">Hora</label>
      <Entrada
        id="hora"
        data-foco
        type="time"
        value={hora}
        onChange={(e) => {
          setHora(e.target.value);
          setSemHora(false);
        }}
      />
      <button
        type="button"
        disabled={ocupado}
        aria-pressed={semHora}
        onClick={() => {
          setHora("");
          setSemHora(true);
          // Sem a hora não falta mais nada: o céu se abre. Quem refaz os dados confirma no botão, porque ali já há um Selo.
          if (!refazer) selar(true);
        }}
        className="totem-link"
      >
        Não sei a hora
      </button>
    </Totens>
  );
}
