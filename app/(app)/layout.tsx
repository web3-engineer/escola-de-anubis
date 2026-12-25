import Link from "next/link";
import { AtualizarVideos } from "@/components/estudos/AtualizarVideos";
import { InicializarAvisos } from "@/components/avisos/InicializarAvisos";
import { CeuDeAgora } from "@/components/ceu/CeuDeAgora";
import { AberturaProvider } from "@/components/biblioteca/AberturaLivro";
import { CadernoProvider } from "@/components/caderno/CadernoProvider";
import { Lapis } from "@/components/caderno/Lapis";
import { OuvirMensagens } from "@/components/mensagens/OuvirMensagens";
import { CuidarInstalacao } from "@/components/pwa/CuidarInstalacao";
import { VeuDaChegada } from "@/components/rito/Chegada";
import { BotaoDaTerra, CuidarDaTerra } from "@/components/ressonancia/TocadorDaTerra";
import { TransicaoPagina } from "@/components/transicao/TransicaoPagina";
import { Cabecalho } from "@/components/nav/Cabecalho";
import { CantoRecolhe } from "@/components/nav/CantoRecolhe";
import { IconeBusca } from "@/components/nav/icones";
import { Navegacao } from "@/components/nav/Navegacao";
import { abaAfiliadosVisivel } from "@/lib/afiliados/estado";
import { VerAvisos } from "@/components/avisos/VerAvisos";
import { lerPendencias } from "@/lib/avisos/consultas";
import { podePublicar } from "@/lib/forum/casa";
import { exigirMembro } from "@/lib/sessao";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export default async function LayoutMembro({ children }: LayoutProps<"/">) {
  // Tudo numa espera só: a página só começa a ser montada quando a moldura termina.
  const sb = await criarClienteServidor();
  const [s, pendencias, abaAberta] = await Promise.all([exigirMembro(), lerPendencias(sb), abaAfiliadosVisivel(sb, "membro")]);
  const afiliados = abaAberta || s.perfil.papel === "admin";
  const admin = s.perfil.papel === "admin" && !s.perfil.suspenso;
  const alquimia = s.perfil.alquimia_status === "aprovado" || s.perfil.papel === "admin";
  return (
    <CadernoProvider dono={s.user.id} publica={podePublicar(s.perfil)}>
      <AberturaProvider>
      <VeuDaChegada />
      <CeuDeAgora />
      <InicializarAvisos />
      <VerAvisos paginas={pendencias.paginas} />
      <CuidarInstalacao dono={s.user.id} />
      <AtualizarVideos />
      <CuidarDaTerra />
      <OuvirMensagens dono={s.user.id} />
      <div className="area-membro barra-segue relative z-10 min-h-dvh md:pl-[calc(var(--barra)+env(safe-area-inset-left))]">
        {/* Celular: cabeçalho com ☰, logo e busca. O tema e o caderno ficam no menu ☰. */}
        <Cabecalho pendencias={pendencias} alquimia={alquimia} afiliados={afiliados} admin={admin} />
        {/* Computador: busca e lápis no canto de cima (o tema fica ao lado, ver .area-membro em globals.css). */}
        <div className="canto fixed top-[calc(1rem+env(safe-area-inset-top))] right-[calc(1.5rem+env(safe-area-inset-right))] z-30 hidden items-center gap-2 md:flex">
          <Link href="/biblioteca?buscar=1" aria-label="Buscar na Biblioteca" title="Buscar na Biblioteca" className="flex h-10 w-10 items-center justify-center rounded-full border border-bronze/40 bg-noite/80 text-ouro hover:bg-sangue/40">
            <IconeBusca tamanho={20} />
          </Link>
          <BotaoDaTerra lugar="relative order-first mr-12" className="h-10 w-10 rounded-full border border-bronze/40 bg-noite/80" />
          <Lapis className="h-10 w-10 justify-center rounded-full border border-bronze/40 bg-noite/80" />
        </div>
        <CantoRecolhe />
        <Navegacao pendencias={pendencias} afiliados={afiliados} admin={admin} />
        {/* Celular: o topo começa abaixo do cabeçalho fixo. Tablet e computador: abaixo dos botões do canto, que saem da frente quando a página desce. As telas com .tela-larga usam a largura toda (globals.css). */}
        <main className="mx-auto w-full max-w-3xl px-5 pt-[calc(6.25rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-10 md:pt-16 md:pb-16"><TransicaoPagina>{children}</TransicaoPagina></main>
      </div>
      </AberturaProvider>
    </CadernoProvider>
  );
}
