"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { livroDoLink, lugarDeLeitura } from "@/lib/biblioteca/lugar";
import { lerProgresso } from "@/lib/biblioteca/preferencias";
import { useAbrirLivro, type CapaDeLivro } from "./AberturaLivro";

const semAssinatura = () => () => {};

/**
 * Link que, quando leva a um livro, abre direto na página em que a pessoa parou neste aparelho (ou na primeira).
 * Com `livro`, a capa se abre na tela até virar a página de leitura; sai do elemento marcado com `data-capa`.
 */
export function LinkLeitura({ href, livro: capa, ...resto }: Omit<ComponentProps<typeof Link>, "href"> & { href: string; livro?: CapaDeLivro }) {
  const abrir = useAbrirLivro();
  const livro = livroDoLink(href);
  const lugar = useSyncExternalStore(semAssinatura, () => lugarDeLeitura(href, livro ? lerProgresso(livro) : null), () => lugarDeLeitura(href, null));
  return <Link href={lugar} onClick={(e) => capa && lugar.startsWith("/biblioteca/textos/") && abrir(e, capa, lugar)} {...resto} />;
}
