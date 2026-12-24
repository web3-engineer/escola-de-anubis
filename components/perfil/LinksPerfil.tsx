import { legendaDe, redeDe, REDES, type LinkPerfil } from "@/lib/forum/links";
import { IconeRede } from "./IconeRede";

/** Os links da pessoa: tocou, abre fora da Escola. */
export function LinksPerfil({ links, dona }: { links: LinkPerfil[]; dona: string }) {
  if (!links.length) return null;
  return (
    <ul aria-label={`Links de ${dona}`} className="links-perfil" data-poucos={links.length < 4}>
      {links.map((l) => {
        const rede = redeDe(l.url), nome = rede === "link" ? (l.texto ?? "Site") : REDES[rede].nome, legenda = rede === "link" && !l.texto ? legendaDe(l) : rede === "link" ? legendaDe({ url: l.url }) : legendaDe(l);
        return (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer nofollow ugc">
              <span className="links-aro"><IconeRede rede={rede} tamanho={27} /></span>
              <span className="links-nome">{nome}</span>
              {legenda && <span className="links-legenda">{legenda}</span>}
              <span className="sr-only"> (abre fora da Escola)</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
