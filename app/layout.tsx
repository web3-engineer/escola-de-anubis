import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Cinzel, Cormorant_Garamond } from "next/font/google";
import { Modo3am } from "@/components/fundo/Modo3am";
import { Musica } from "@/components/som/Musica";
import { AlternarTema } from "@/components/tema/AlternarTema";
import { AtualizarApp } from "@/components/pwa/AtualizarApp";
import { versaoDoServidor } from "@/lib/pwa/versao";
import { GirarTela } from "@/components/pwa/GirarTela";
import { RegistrarSW } from "@/components/pwa/RegistrarSW";
import { ROTEIRO_INSTALAR } from "@/lib/pwa/roteiroInstalar";
import { ROTEIRO_LETRA } from "@/lib/biblioteca/preferencias";
import { ROTEIRO_BARRA } from "@/lib/tema/barra";
import { SITE } from "@/lib/compartilhar";
import "./globals.css";

const cinzel = Cinzel({ variable: "--fonte-cinzel", subsets: ["latin"], weight: ["400", "500", "600"] });
const cormorant = Cormorant_Garamond({
  variable: "--fonte-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});
const alegreya = Alegreya_Sans({ variable: "--fonte-alegreya", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Escola de Anúbis", template: "%s · Escola de Anúbis" },
  description: "Uma escola digital onde Anúbis é o professor: oráculo, biblioteca, mapa astral, igreja e a tribo dos despertos.",
  applicationName: "Escola de Anúbis",
  appleWebApp: { capable: true, title: "Anúbis", statusBarStyle: "black-translucent" },
  icons: { icon: "/icones/icone-192.png", apple: "/icones/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0b0707",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      // O leitor de livros grava --letra no <html> antes da hidratação (ROTEIRO_LETRA): diferença esperada.
      suppressHydrationWarning
      className={`${cinzel.variable} ${cormorant.variable} ${alegreya.variable} h-full antialiased`}
    >
      <head>
        {/* Segura a oferta de instalar do navegador: ela aparece no fim do rito e no sino, nunca por cima da tela. */}
        <script dangerouslySetInnerHTML={{ __html: ROTEIRO_INSTALAR }} />
        {/* Tamanho de letra do leitor de livros, aplicado antes da pintura no primeiro carregamento. */}
        <script dangerouslySetInnerHTML={{ __html: ROTEIRO_LETRA }} />
        <script dangerouslySetInnerHTML={{ __html: ROTEIRO_BARRA }} />
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("anubis:tema");document.documentElement.dataset.tema=t==="claro"||t==="escuro"?t:(matchMedia("(prefers-color-scheme: light)").matches?"claro":"escuro")}catch(e){document.documentElement.dataset.tema="escuro"}` }} />
      </head>
      <body className="relative min-h-full">
        <Modo3am />
        <AlternarTema />
        <Musica />
        <RegistrarSW />
        <GirarTela />
        <AtualizarApp versaoAtual={versaoDoServidor()} />
        {children}
      </body>
    </html>
  );
}
