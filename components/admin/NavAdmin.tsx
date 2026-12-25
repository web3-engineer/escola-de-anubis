import Link from "next/link";

export function NavAdmin({ atual }: { atual: string }) {
  const itens = [["/admin", "Painel"], ["/admin/convites", "Convites"], ["/admin/membros", "Membros"], ["/admin/candidaturas", "Candidaturas"], ["/admin/denuncias", "Denúncias"], ["/admin/estudos", "Estudos"], ["/admin/livros", "Livros"], ["/admin/mural", "Mural do Anúbis"], ["/admin/testemunha", "A Testemunha"], ["/admin/nefertite", "Nefertite"], ["/admin/comunicados", "Comunicados"], ["/admin/recomendacoes", "Recomendações"], ["/admin/curadoria", "Curadoria"], ["/admin/afiliados", "Afiliados"]];
  return (
    <nav className="mb-8 flex flex-wrap gap-5 border-b border-bronze/25" aria-label="Admin">
      {itens.map(([href, nome]) => (
        <Link key={href} href={href} aria-current={atual === href ? "page" : undefined} className={`border-b-2 pb-2 font-titulo text-sm tracking-[0.1em] ${atual === href ? "border-ouro text-ouro" : "border-transparent text-cinza hover:text-pergaminho"}`}>
          {nome.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
