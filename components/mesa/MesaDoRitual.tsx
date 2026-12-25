"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { JogoTarot } from "@/components/jogos/JogoTarot";
import { Botao } from "@/components/ui/Botao";
import type { LeituraDoDia } from "@/lib/ritual/leitura";
import { Baralho } from "./Baralho";

/**
 * Onde a carta do dia é tirada: a mesa cósmica (o jogo em Unity, baixado só quando a pessoa abre) ou o baralho simples,
 * para quem prefere ou quando o jogo não abre no aparelho. Com `direto` (o toque na carta do Templo), a mesa já chega
 * aberta e sair dela volta para onde a pessoa estava. Nos dois, o sorteio é o do banco (onCortar).
 */
export function MesaDoRitual({ direto, onCortar, sorteada, pendente, erro, falhas, onSelecionada, onLer }: {
  direto: boolean;
  onCortar: (entropia: string) => void;
  sorteada: LeituraDoDia | null;
  pendente: boolean;
  erro?: string;
  falhas: number;
  /** A carta já saiu, mas ainda não foi vista virar: a página termina o ritual com a dela. */
  onSelecionada: () => void;
  /** A carta já virou na mesa: a página abre direto na leitura. */
  onLer: () => void;
}) {
  const router = useRouter();
  const [onde, setOnde] = useState<"porta" | "mesa" | "simples">(direto ? "mesa" : "porta");
  // Recarregar ou voltar a esta página mostra a porta: o endereço que abre a mesa só vale para o toque que trouxe a pessoa.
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
          onSair={() => {
            if (sorteada) onSelecionada();
            else if (direto && !pendente && window.history.length > 1) router.back();
            else setOnde("porta");
          }}
          onSemJogo={() => (sorteada ? onSelecionada() : setOnde("simples"))}
        />
      )}
    </div>
  );
}
