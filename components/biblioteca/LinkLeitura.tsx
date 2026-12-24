"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { livroDoLink, lugarDeLeitura } from "@/lib/biblioteca/lugar";
import { lerProgresso } from "@/lib/biblioteca/preferencias";

const semAssinatura = () => () => {};

/** Link que, quando leva a um livro, abre direto na página em que a pessoa parou neste aparelho (ou na primeira). */
export function LinkLeitura({ href, ...resto }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const livro = livroDoLink(href);
  const lugar = useSyncExternalStore(semAssinatura, () => lugarDeLeitura(href, livro ? lerProgresso(livro) : null), () => lugarDeLeitura(href, null));
  return <Link href={lugar} {...resto} />;
}
