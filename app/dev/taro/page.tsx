import { notFound } from "next/navigation";
import { listarCartas } from "@/lib/conteudo/tarot";
import { PreviaTaro } from "./previa";

export default function PreviaTaroPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const cartas = listarCartas().map(({ n, slug, titulo, arte }) => ({ n, slug, titulo, arte }));
  return <PreviaTaro cartas={cartas} />;
}
