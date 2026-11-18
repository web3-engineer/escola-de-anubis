import Link from "next/link";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Alquimia Real" };

export default async function Alquimia() {
  const s = await exigirMembro();
  const admin = s.perfil.papel === "admin";
  const aprovado = s.perfil.alquimia_status === "aprovado" || admin;
  const tem = (sala: "a" | "b") => admin || s.perfil.alquimia_salas?.includes(sala);
  return (
    <div>
      <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Alquimia Real</h1>
      <p className="mt-1 mb-8 font-leitura text-lg text-pergaminho/95 italic">Estudar como cientista e alquimista: com método, fontes e responsabilidade.</p>
      {aprovado ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {tem("a") && <Link href="/alquimia/a" className="block border border-bronze/40 bg-carvao/60 p-6 hover:border-ouro/60">
            <p className="font-titulo text-sm tracking-[0.2em] text-brasa">SALA A</p>
            <p className="mt-1 font-titulo text-[1.3rem] text-ouro">Plantas, Óleos e Essências</p>
          </Link>}
          {tem("b") && <Link href="/alquimia/b" className="block border border-bronze/40 bg-carvao/60 p-6 hover:border-ouro/60">
            <p className="font-titulo text-sm tracking-[0.2em] text-brasa">SALA B</p>
            <p className="mt-1 font-titulo text-[1.3rem] text-ouro">Substâncias Sagradas e Redução de Danos</p>
          </Link>}
        </div>
      ) : s.perfil.alquimia_status === "pendente" ? (
        <Painel><p className="font-leitura text-lg text-pergaminho/95">Sua candidatura foi recebida. O cuidador da Escola vai ler com calma e responder.</p></Painel>
      ) : (
        <Painel>
          <p className="font-leitura text-lg text-pergaminho/95">
            {s.perfil.alquimia_status === "recusado"
              ? "Sua candidatura anterior não foi aprovada. Você pode tentar de novo, contando mais sobre o que quer estudar."
              : "A Alquimia Real é uma área reservada. Para entrar, envie uma candidatura curta e aceite o Termo da Alquimia."}
          </p>
          <BotaoLink href="/alquimia/candidatura" className="mt-5">Candidatar-me</BotaoLink>
        </Painel>
      )}
    </div>
  );
}
