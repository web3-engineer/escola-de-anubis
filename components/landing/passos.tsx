import Image from "next/image";
import type { ReactNode } from "react";
import { CruzViva } from "@/components/igreja/CruzViva";
import { Lotus } from "./Lotus";

type Passo = { titulo: string; texto: string; peca: ReactNode };

/** Como se aprende aqui, em três passos: na página de boas-vindas, já dentro da Escola. */
export const PASSOS: Passo[] = [
  { titulo: "Anúbis conduz", texto: "Você pergunta. Ele responde e devolve outra pergunta.", peca: <Image src="/arte/landing/cajado.webp" alt="" width={266} height={560} sizes="10rem" className="passo-cajado h-[19rem] w-auto" /> },
  { titulo: "Você atravessa", texto: "Sete portas, no seu ritmo. Em cada uma, o coração na balança.", peca: <Image src="/arte/landing/julgamento.webp" alt="" width={857} height={901} sizes="20rem" className="h-[17.5rem] w-auto max-w-none" /> },
  { titulo: "O Cristo acorda", texto: "O destino sempre esteve dentro de você.", peca: <CruzViva relevo className="h-[19.5rem] w-auto" /> },
];

/** Os mesmos passos na página de entrada, que não fala da Igreja: ela fica para dentro da Escola. */
export const PASSOS_DA_ENTRADA: Passo[] = [...PASSOS.slice(0, 2), { titulo: "Você desperta", texto: "O destino sempre esteve dentro de você.", peca: <Lotus className="h-[17rem] w-auto max-w-none" /> }];
