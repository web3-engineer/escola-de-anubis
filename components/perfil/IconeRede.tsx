import type { ReactNode } from "react";
import type { Rede } from "@/lib/forum/links";

const T = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const DESENHOS: Record<Rede, ReactNode> = {
  whatsapp: <><path {...T} d="M3.6 20.4 4.8 16A8.6 8.6 0 1 1 8 19.2Z" /><path d="M9 7.4c-.3 0-.7.1-1 .5-.5.5-.9 1.2-.9 2.1 0 2.4 3.5 6.2 6.7 6.6 1.1.1 2.2-.4 2.6-1.3.2-.5.2-1 .1-1.2l-2.2-1.1c-.3-.1-.5 0-.7.2l-.8 1c-.2.2-.4.2-.6.1-1.2-.5-2.4-1.6-3-2.8-.1-.2-.1-.4.1-.6l.6-.7c.2-.2.2-.4.1-.7l-.7-1.7c-.1-.3-.3-.4-.3-.4Z" /></>,
  youtube: <><rect {...T} x="2.5" y="5.5" width="19" height="13" rx="3.8" /><path d="M10 9.1v5.8l5-2.9Z" /></>,
  tiktok: <path d="M12.7 3h2.9c.2 2.3 1.6 3.8 3.9 4v2.9c-1.4 0-2.7-.4-3.8-1.2v6.1c0 3.7-2.6 6.2-5.8 6.2-3.1 0-5.4-2.4-5.4-5.4 0-3.3 2.7-5.7 6.2-5.4v3c-1.7-.3-3.1.8-3.1 2.3 0 1.4 1 2.5 2.3 2.5 1.6 0 2.8-1.1 2.8-3.1Z" />,
  instagram: <><rect {...T} x="3.5" y="3.5" width="17" height="17" rx="5" /><circle {...T} cx="12" cy="12" r="4" /><circle cx="16.8" cy="7.2" r="1.15" /></>,
  facebook: <path d="M13.5 21v-7.6h2.6l.5-3.2h-3.1V8.3c0-.9.4-1.7 1.7-1.7h1.5V3.8s-1.3-.2-2.5-.2c-2.5 0-4.1 1.5-4.1 4.3v2.3H7.3v3.2h2.8V21Z" />,
  telegram: <path {...T} d="m3 11.6 17.6-7.1-2.9 15-5.7-4.3-3 3-.7-5.2 8.3-6.6L6.2 12.7Z" />,
  spotify: <><circle {...T} cx="12" cy="12" r="9" /><path {...T} d="M7 9.6c3.5-1 7-.7 10 .9M7.6 12.7c2.9-.8 5.7-.5 8.3.8M8.2 15.6c2.2-.6 4.4-.4 6.5.6" /></>,
  link: <path {...T} d="M10 14a4.2 4.2 0 0 0 6.3.4l2.8-2.8a4.2 4.2 0 0 0-6-6l-1.3 1.3M14 10a4.2 4.2 0 0 0-6.3-.4l-2.8 2.8a4.2 4.2 0 0 0 6 6l1.3-1.3" />,
};
export const IconeRede = ({ rede, tamanho = 24 }: { rede: Rede; tamanho?: number }) => <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="currentColor" aria-hidden>{DESENHOS[rede]}</svg>;
