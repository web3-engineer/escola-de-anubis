import { notFound } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormPerguntas } from "@/components/rito/FormPerguntas";
import { PERGUNTAS } from "@/lib/desperto/perguntas";

/** Prévia local das sete perguntas do rito, sem login (só em desenvolvimento; "Revelar meu Selo" não grava nada sem sessão). */
export default function PreviaPerguntas() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center overflow-clip px-6 pt-14 pb-16">
      <p className="mb-4 text-sm text-cinza">Prévia local das perguntas do rito</p>
      <div className="relative w-full max-w-xl">
        <Etapa n={4} titulo="As sete perguntas">
          Responda com a primeira coisa que vier. Não há resposta certa: há o capítulo em que você está.
        </Etapa>
        <FormPerguntas perguntas={PERGUNTAS} />
      </div>
    </main>
  );
}
