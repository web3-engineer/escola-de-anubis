"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";

const FALAS = [
  { de: "voce", texto: "Tenho medo do que vem por aí. Como eu atravesso?" },
  { de: "anubis", texto: "O rio sobe e você olha para a outra margem. Olhe para a pedra onde está pisando. O que, hoje, depende de você?" },
  { de: "voce", texto: "Minha casa. Meus filhos." },
  { de: "anubis", texto: "Então você já sabe onde o Cristo o espera hoje. Cuide deles antes de ler mais uma notícia." },
] as const;

const PAUSA = 1500;

/** Uma conversa de exemplo com Anúbis, que se escreve quando entra na tela. O texto inteiro já vem na página. */
export function Conversa() {
  const ref = useRef<HTMLDivElement>(null);
  const calmo = useMenosMovimento();
  const [ate, setAte] = useState<number | null>(null);

  useEffect(() => {
    if (calmo || !ref.current) return;
    const o = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      o.disconnect();
      setAte(1);
    }, { threshold: 0.35 });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [calmo]);

  useEffect(() => {
    if (ate === null || ate >= FALAS.length) return;
    const t = setTimeout(() => setAte(ate + 1), PAUSA + FALAS[ate]!.texto.length * 14);
    return () => clearTimeout(t);
  }, [ate]);

  const mostra = (i: number) => calmo || (ate !== null && i < ate);
  const escrevendo = !calmo && ate !== null && ate < FALAS.length && FALAS[ate]!.de === "anubis";

  return (
    <figure ref={ref}>
      <div className="cristal">
        <div className="flex items-center gap-3 border-b border-bronze/25 px-5 py-3.5">
          <Image src="/arte/paginas/afiliados.webp" alt="" width={300} height={268} sizes="88px" className="size-11 rounded-full bg-[#0c0d0f] object-cover" />
          <div>
            <p className="font-sans text-[1.08rem] text-pergaminho">Anúbis</p>
            {escrevendo && <p aria-hidden className="text-[0.95rem] text-cinza">escrevendo…</p>}
          </div>
        </div>
        <ul className="space-y-3 p-5">
          {FALAS.map((f, i) => (
            <li key={i} className={`flex transition-[opacity,transform] duration-500 ${f.de === "voce" ? "justify-end" : ""} ${mostra(i) ? "" : "translate-y-2 opacity-0"}`}>
              <p className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-leitura text-[1.15rem] leading-snug ${f.de === "voce" ? "fala-minha rounded-br-sm text-pergaminho" : "fala-cristal rounded-bl-sm text-pergaminho"}`}>
                <span className="sr-only">{f.de === "voce" ? "Você: " : "Anúbis: "}</span>
                {f.texto}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-3 text-[0.95rem] leading-snug text-cinza">Exemplo. Anúbis é inteligência artificial e não substitui médico nem terapeuta.</figcaption>
    </figure>
  );
}
