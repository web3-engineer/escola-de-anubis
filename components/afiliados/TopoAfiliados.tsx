import Image from "next/image";
import { IconeInfinito, IconeMoedas, IconePorcentagem } from "./Icones";

/** Topo do Programa de Afiliados: Anúbis à esquerda, título à direita e a faixa com os três motivos. */
export function TopoAfiliados() {
  return (
    <header>
      <div className="grid grid-cols-[38%_1fr] items-center gap-3 md:grid-cols-[16rem_1fr] md:gap-6">
        <Image
          src="/arte/paginas/afiliados.webp"
          alt="Anúbis de perfil diante de um disco dourado"
          width={300}
          height={268}
          preload
          sizes="(min-width: 768px) 16rem, 38vw"
          className="arte-topo arte-topo-lado -ml-5 h-auto w-[calc(100%+1.25rem)] max-w-none md:ml-0 md:w-full"
        />
        <div>
          <h1 className="font-titulo text-[clamp(1.25rem,6.2vw,2.3rem)] leading-tight tracking-[0.16em] text-balance text-pergaminho uppercase">
            Programa de Afiliados
          </h1>
          <p className="mt-2 font-leitura text-[1.08rem] leading-snug text-balance text-pergaminho/85 italic md:text-[1.25rem]">
            Divulgue, compartilhe e receba por cada venda realizada.
          </p>
          <div aria-hidden className="mt-4 h-px w-16 bg-ouro/70" />
        </div>
      </div>
      <ul className="mt-6 grid grid-cols-3 divide-x divide-bronze/40 text-center">
        <li className="flex flex-col items-center gap-2 px-1">
          <IconeMoedas />
          <span className="font-titulo text-[0.62rem] leading-snug tracking-[0.12em] text-pergaminho/90 uppercase min-[380px]:text-[0.7rem]">Divulgue nossos produtos</span>
        </li>
        <li className="flex flex-col items-center gap-2 px-1">
          <IconePorcentagem />
          <span className="font-titulo text-[0.62rem] leading-snug tracking-[0.12em] text-pergaminho/90 uppercase min-[380px]:text-[0.7rem]">Receba comissões</span>
        </li>
        <li className="flex flex-col items-center gap-2 px-1">
          <IconeInfinito />
          <span className="font-titulo text-[0.62rem] leading-snug tracking-[0.12em] text-pergaminho/90 uppercase min-[380px]:text-[0.7rem]">Fortaleça a Escola</span>
        </li>
      </ul>
    </header>
  );
}
