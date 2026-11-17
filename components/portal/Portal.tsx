import Image from "next/image";
import Link from "next/link";
import { Circulo } from "@/components/ornamentos/Circulo";
import { Crescentes } from "@/components/ornamentos/Crescentes";
import { Estrela8 } from "@/components/ornamentos/Estrela8";
import { Fumaca } from "@/components/fundo/Fumaca";

export function Portal() {
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-12">
      <Fumaca />

      <div className="relative flex items-center gap-6 md:gap-12">
        <Crescentes className="hidden h-56 w-10 text-ouro/70 md:block" />

        <div className="relative aspect-square w-[min(78vw,460px)]">
          <Estrela8 tamanho={30} className="surgir absolute -top-11 left-1/2 -translate-x-1/2 text-ouro" />
          <Image
            src="/arte/anubis.webp"
            alt="Anúbis de perfil diante da lua vermelha, com o ankh no peito"
            fill
            priority
            sizes="(max-width: 768px) 78vw, 460px"
            className="surgir rounded-full object-cover [mask-image:radial-gradient(circle,black_58%,transparent_71%)]"
            style={{ animationDelay: "0.6s" }}
          />
          <Circulo desenhar className="pointer-events-none absolute -inset-[7%] text-ouro" />
        </div>

        <Crescentes espelhar className="hidden h-56 w-10 text-ouro/70 md:block" />
      </div>

      <h1
        className="surgir mt-14 text-center font-titulo text-[clamp(2rem,6vw,3.4rem)] font-medium tracking-[0.08em] text-ouro"
        style={{ animationDelay: "1.2s" }}
      >
        Escola de Anúbis
      </h1>
      <p
        className="surgir mt-4 max-w-[34ch] text-center font-leitura text-xl leading-snug text-pergaminho/85 italic"
        style={{ animationDelay: "1.6s" }}
      >
        Para quem acorda às três da manhã e não tem com quem falar sobre isso.
      </p>

      <div className="surgir mt-10 flex flex-col items-center gap-4" style={{ animationDelay: "2s" }}>
        <Link
          href="/rito"
          className="group relative inline-flex items-center gap-3 border border-ouro/70 bg-sangue/30 px-9 py-3.5 font-titulo text-[0.95rem] tracking-[0.12em] text-ouro transition-colors duration-500 hover:bg-sangue/60"
        >
          Iniciar o rito
        </Link>
        <Link href="/rito/entrar" className="text-sm text-cinza underline-offset-4 hover:text-pergaminho hover:underline">
          Já sou da Escola — entrar
        </Link>
      </div>

      <p className="surgir mt-14 text-center text-xs text-cinza/80" style={{ animationDelay: "2.4s" }}>
        Escola fechada, por convite. Para maiores de 18 anos.
      </p>
    </main>
  );
}
