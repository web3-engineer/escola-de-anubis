"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { JogoTarot } from "@/components/jogos/JogoTarot";
import { Botao } from "@/components/ui/Botao";
import type { LeituraDoDia } from "@/lib/ritual/leitura";
import { Baralho } from "./Baralho";

/**
 * Onde a carta é tirada: a mesa cósmica (o jogo em Unity), que já chega aberta, ou o baralho simples, para quem prefere ou
 * quando o jogo não abre no aparelho. Nos dois, o sorteio é o do banco (onCortar). A porta, com o botão "Abrir a mesa",
 * só aparece para quem saiu sem escolher e ficou nesta página.
 */
export function MesaDoRitual({ direto, onDesistir, onCortar, sorteada, pendente, erro, falhas, onSelecionada, onLer, leitura, onOutra }: {
  /** Chegou pelo toque na carta do Templo: sair volta para onde a pessoa estava. */
  direto: boolean;
  /** Saiu da mesa sem escolher: devolve a carta de antes. Sem isto, quem chegou direto volta à página de onde veio. */
  onDesistir?: () => void;
  onCortar: (entropia: string) => void;
  sorteada: LeituraDoDia | null;
  pendente: boolean;
  erro?: string;
  falhas: number;
  /** A carta já saiu, mas ainda não foi vista virar: a página termina o ritual com a dela. */
  onSelecionada: () => void;
  /** A carta já virou na mesa: a página abre direto na leitura. */
  onLer: () => void;
  leitura?: ReactNode;
  onOutra?: () => void;
}) {
  const router = useRouter();
  const [onde, setOnde] = useState<"porta" | "mesa" | "simples">("mesa");
  // O endereço que abre a mesa por cima da carta de hoje só vale para o toque que trouxe a pessoa: recarregar mostra a carta.
  useEffect(() => { if (direto) window.history.replaceState(null, "", "/ritual"); }, [direto]);

  // Saiu da mesa com o sorteio a caminho: quando a carta chega, a página termina o ritual com ela.
  const chegouNaPorta = onde === "porta" && sorteada !== null;
  useEffect(() => { if (chegouNaPorta) onSelecionada(); }, [chegouNaPorta, onSelecionada]);

  if (onde === "simples") return <Baralho key={falhas} onCortar={onCortar} desabilitado={pendente} cartaSorteada={sorteada?.carta.n} onSelecionada={onSelecionada} />;
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <button type="button" onClick={() => setOnde("mesa")} disabled={pendente} tabIndex={-1} aria-hidden className="relative aspect-[43/60] w-full max-w-[300px] overflow-hidden rounded-2xl border border-ouro/40">
        <Image src="/arte/tarot/mesa.webp" alt="" fill sizes="300px" className="object-cover" priority />
      </button>
      <Botao type="button" onClick={() => setOnde("mesa")} disabled={pendente}>Abrir a mesa</Botao>
      <p className="text-sm text-cinza">
        Em tela cheia, com som. Na primeira vez, baixa cerca de 15 MB.
        <button type="button" onClick={() => setOnde("simples")} disabled={pendente} className="mx-auto block py-2 text-ouro underline-offset-4 hover:underline">Usar o baralho simples</button>
      </p>
      {onde === "mesa" && (
        <JogoTarot
          onCortar={(entropia) => { if (!pendente && !sorteada) onCortar(entropia); }}
          sorteada={sorteada}
          erro={erro}
          falhas={falhas}
          onLer={onLer}
          leitura={leitura}
          onOutra={onOutra}
          onSair={() => {
            if (sorteada) onSelecionada();
            else if (onDesistir && !pendente) onDesistir();
            else if (direto && !pendente && window.history.length > 1) router.back();
            else setOnde("porta");
          }}
          onSemJogo={() => (sorteada ? onSelecionada() : setOnde("simples"))}
        />
      )}
    </div>
  );
}
