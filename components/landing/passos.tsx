import Image from "next/image";
import type { ReactNode } from "react";
import { CruzViva } from "@/components/igreja/CruzViva";

/** Como se aprende aqui, em três passos: na entrada e na página de boas-vindas. */
export const PASSOS: { titulo: string; texto: string; peca: ReactNode }[] = [
  { titulo: "Anúbis conduz", texto: "Você pergunta. Ele responde e devolve outra pergunta.", peca: <Image src="/arte/landing/cajado.webp" alt="" width={266} height={560} sizes="10rem" className="passo-cajado h-[19rem] w-auto" /> },
  { titulo: "Você atravessa", texto: "Sete portas, no seu ritmo. Em cada uma, o coração na balança.", peca: <Image src="/arte/landing/julgamento.webp" alt="" width={857} height={901} sizes="20rem" className="h-[17.5rem] w-auto max-w-none" /> },
  { titulo: "O Cristo acorda", texto: "O destino sempre esteve dentro de você.", peca: <CruzViva relevo className="h-[19.5rem] w-auto" /> },
];
