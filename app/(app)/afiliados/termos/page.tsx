import { AceitarTermos } from "@/components/afiliados/AceitarTermos";
import { VoltarAfiliados } from "@/components/afiliados/Voltar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { exigirPrograma } from "@/lib/afiliados/estado";
import { VERSAO_TERMOS, secoesDosTermos } from "@/lib/afiliados/termos";

export const metadata = { title: "Termos do Programa de Afiliados" };

export default async function Termos() {
  const { estado, afiliado } = await exigirPrograma();
  const pedeAceite = Boolean(afiliado?.ativo) && afiliado!.termosVersao < VERSAO_TERMOS;
  const secoes = secoesDosTermos({ porcentagem: estado.porcentagem, minimoCentavos: estado.minimoCentavos });
  return (
    <div className="space-y-8">
      <VoltarAfiliados />
      <TopoPagina titulo="Termos do Programa" subtitulo={`Programa de Afiliados da Escola de Anúbis · versão ${VERSAO_TERMOS}`} />
      <article className="space-y-6">
        {secoes.map((sec) => (
          <section key={sec.titulo} className="space-y-2">
            <h2 className="font-titulo text-[0.95rem] tracking-[0.1em] text-ouro uppercase">{sec.titulo}</h2>
            {sec.paragrafos.map((p) => (
              <p key={p} className="font-leitura text-[1.05rem] leading-relaxed text-pergaminho/90">{p}</p>
            ))}
          </section>
        ))}
      </article>
      {pedeAceite && <AceitarTermos />}
    </div>
  );
}
