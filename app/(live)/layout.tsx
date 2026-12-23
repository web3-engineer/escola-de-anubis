import type { Viewport } from "next";
import { exigirMembro } from "@/lib/sessao";

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark", viewportFit: "cover", interactiveWidget: "resizes-content" };

/** As lives ocupam a tela inteira: sem menu, sem barra, sempre no escuro. */
export default async function LayoutLive({ children }: LayoutProps<"/">) {
  await exigirMembro();
  return <div className="live-fundo">{children}</div>;
}
