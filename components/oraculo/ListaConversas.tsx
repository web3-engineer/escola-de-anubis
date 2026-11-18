import Link from "next/link";

export function ListaConversas({ conversas, atual }: { conversas: { id: string; titulo: string; atualizado_em: string }[]; atual?: string }) {
  if (!conversas.length) return null;
  return (
    <details className="mb-8 border border-bronze/30 bg-carvao/50 px-4 py-3" open={!atual}>
      <summary className="cursor-pointer font-titulo text-sm tracking-[0.15em] text-bronze">CONVERSAS ANTERIORES</summary>
      <ul className="mt-3 space-y-1.5">
        {atual && (
          <li>
            <Link href="/oraculo/perguntar" className="text-sm text-ouro hover:underline">+ Nova pergunta</Link>
          </li>
        )}
        {conversas.map((c) => (
          <li key={c.id}>
            <Link href={`/oraculo/${c.id}`} aria-current={c.id === atual ? "page" : undefined} className={`line-clamp-1 font-leitura text-lg ${c.id === atual ? "text-ouro" : "text-pergaminho/95 hover:text-pergaminho"}`}>
              {c.titulo}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
