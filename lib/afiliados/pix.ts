import { cpfValido, limparCpf } from "./cpf";

export type TipoPix = "cpf" | "email" | "telefone" | "aleatoria";

export const TIPOS_PIX: { valor: TipoPix; rotulo: string }[] = [
  { valor: "cpf", rotulo: "CPF" },
  { valor: "email", rotulo: "E-mail" },
  { valor: "telefone", rotulo: "Telefone" },
  { valor: "aleatoria", rotulo: "Chave aleatória" },
];

export function ehTipoPix(v: unknown): v is TipoPix {
  return TIPOS_PIX.some((t) => t.valor === v);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A chave no formato em que o Pix a reconhece, ou null se não for válida. */
export function normalizarChavePix(tipo: TipoPix, chave: string): string | null {
  const s = chave.trim();
  switch (tipo) {
    case "cpf":
      return cpfValido(s) ? limparCpf(s) : null;
    case "email": {
      const e = s.toLowerCase();
      return e.length <= 77 && EMAIL.test(e) ? e : null;
    }
    case "telefone": {
      let d = s.replace(/\D/g, "");
      if (s.startsWith("+")) {
        if (!d.startsWith("55")) return null;
        d = d.slice(2);
      }
      // DDD (2) + número de 8 ou 9 dígitos.
      return /^[1-9]{2}\d{8,9}$/.test(d) ? `+55${d}` : null;
    }
    case "aleatoria": {
      const u = s.toLowerCase();
      return UUID.test(u) ? u : null;
    }
  }
}
