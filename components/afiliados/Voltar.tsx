import Link from "next/link";

export function VoltarAfiliados({ href = "/afiliados", nome = "Programa de Afiliados" }: { href?: string; nome?: string }) {
  return (
    <Link href={href} className="text-sm text-cinza hover:text-pergaminho">
      ← {nome}
    </Link>
  );
}
