import { TIPOS_PIX } from "@/lib/afiliados/pix";

export type ValoresFiscais = { nome: string; cpf: string; pixTipo: string; pixChave: string };

export const VAZIO: ValoresFiscais = { nome: "", cpf: "", pixTipo: "cpf", pixChave: "" };

/** Converte os campos devolvidos pela ação (nomes do formulário) para os valores dos campos. */
export function valoresDe(campos: Record<string, string> | undefined, inicial: ValoresFiscais): ValoresFiscais {
  if (!campos) return inicial;
  return { nome: campos.nome ?? "", cpf: campos.cpf ?? "", pixTipo: campos.pix_tipo || "cpf", pixChave: campos.pix_chave ?? "" };
}

const rotulo = "block text-[0.95rem] font-semibold text-[#2b2d31]";
const campo =
  "mt-1 w-full rounded-md border border-[#b9b4a8] bg-white px-3 py-2.5 text-[1.05rem] text-[#1d1f23] placeholder:text-[#8a8780] focus:border-[#6b5a2e] focus:ring-2 focus:ring-[#c9a24a]/40 focus:outline-none";

/** Os quatro campos fiscais, no cartão claro do cadastro. */
export function CamposFiscais({ valores }: { valores: ValoresFiscais }) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="af-nome" className={rotulo}>Nome completo</label>
        <input id="af-nome" name="nome" required autoComplete="name" maxLength={120} defaultValue={valores.nome} className={campo} />
      </div>
      <div>
        <label htmlFor="af-cpf" className={rotulo}>CPF</label>
        <input id="af-cpf" name="cpf" required inputMode="numeric" autoComplete="off" maxLength={14} placeholder="000.000.000-00" defaultValue={valores.cpf} className={campo} />
      </div>
      <div>
        <label htmlFor="af-pix-tipo" className={rotulo}>Tipo da chave Pix</label>
        <select id="af-pix-tipo" name="pix_tipo" required defaultValue={valores.pixTipo} className={campo}>
          {TIPOS_PIX.map((t) => (
            <option key={t.valor} value={t.valor}>{t.rotulo}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="af-pix-chave" className={rotulo}>Chave Pix</label>
        <input id="af-pix-chave" name="pix_chave" required autoComplete="off" maxLength={140} defaultValue={valores.pixChave} aria-describedby="af-pix-ajuda" className={campo} />
        <p id="af-pix-ajuda" className="mt-1 text-[0.9rem] text-[#5c5a55]">A chave precisa estar no seu nome.</p>
      </div>
    </div>
  );
}

/** Cartão claro e sóbrio dos formulários formais do programa. */
export function CartaoFormal({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-[#d8d3c6] bg-[#f7f6f2] p-5 text-[#1d1f23] shadow-sm md:p-7">{children}</div>;
}

export function ErroFormal({ children }: { children?: string }) {
  if (!children) return null;
  return <p role="alert" className="rounded-md border border-[#c0392b]/40 bg-[#fbeceb] px-3 py-2 text-[0.95rem] text-[#8e2318]">{children}</p>;
}
