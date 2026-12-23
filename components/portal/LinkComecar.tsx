"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { COMECAR, usePassagem } from "@/components/portal/usePassagem";

/** Um link para o rito, com a passagem no meio. */
export function LinkComecar({ className, children }: { className?: string; children: ReactNode }) {
  const { aoClicar, cena } = usePassagem();
  return (
    <>
      <Link href={COMECAR} prefetch={true} onClick={aoClicar} className={className}>{children}</Link>
      {cena}
    </>
  );
}
