import { notFound } from "next/navigation";
import { EstudosForum } from "@/components/estudos/EstudosForum";
import { videosCanal } from "@/lib/estudos/consultas";

export default async function PreviaEstudos() {
  if (process.env.NODE_ENV !== "development") notFound();
  const videos = await videosCanal();
  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-12"><p className="mb-4 text-sm text-cinza">Prévia local · exemplo ilustrativo, sem gravação no banco</p><h1 className="mb-8 font-titulo text-3xl text-ouro">Fórum dos Despertos</h1><EstudosForum videos={videos} modulos={[{ id: "exemplo", titulo: "Introdução ao estudo", descricao: "Um exemplo de módulo que o administrador poderá editar.", conteudo: "Explore os símbolos e compartilhe suas descobertas com a comunidade.", tipo: "curso", youtube_id: null, ordem: 0, publicado: true, etapas: [], avisado_em: null, avisados: 0 }]} /></main>;
}
