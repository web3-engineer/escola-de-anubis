"use client";

import { useState } from "react";
import { Baralho } from "@/components/mesa/Baralho";
import { Carta } from "@/components/mesa/Carta";

type Arcano = { n: number; slug: string; titulo: string; arte: boolean };

export function PreviaTaro({ cartas }: { cartas: Arcano[] }) {
  const [carta, setCarta] = useState<Arcano | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [selecionada, setSelecionada] = useState(false);
  const [rodada, setRodada] = useState(0);

  function tirar() {
    const proxima = cartas[Math.floor(Math.random() * cartas.length)];
    setCarta(proxima);

  }

  function recomecar() {
    setRevelada(false);
    setSelecionada(false);
    setCarta(null);
    setRodada((n) => n + 1);
  }

  return (
    <main className="min-h-screen bg-[#090807] px-6 py-12 text-[#f2ebe0]">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-sm text-[#b69a64]">Prévia local · nenhuma tiragem é salva</p>
        <h1 className="mt-4 font-titulo text-4xl text-[#d8b873]">Ritual de tarô</h1>
        <p className="mt-3 font-leitura text-lg text-[#d7cbbc]">Toque no baralho e descubra sua carta.</p>
        <section className="relative mt-12 flex min-h-[430px] items-center justify-center">
          {carta && selecionada ? <Carta key={rodada} carta={{ ...carta, resumo: "", astro: "sol", regencia: "", luz: "", sombra: "", pratica: "" }} invertida={false} revelada={revelada} /> : <Baralho key={rodada} onCortar={tirar} cartaSorteada={carta?.n} onSelecionada={() => { setSelecionada(true); requestAnimationFrame(() => setRevelada(true)); }} />}
        </section>
        {carta && selecionada && <button type="button" onClick={recomecar} className="mt-8 rounded-full border border-[#b69a64] px-6 py-3 text-[#e4cc99] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4">Tirar outra carta</button>}
      </div>
    </main>
  );
}
