import type { ReactNode } from "react";

/** Ícones de traço fino da navegação (24×24, cor do texto). Sempre decorativos: o nome vem do link ou do botão. */
function Traco({ children, tamanho = 24 }: { children: ReactNode; tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

type P = { tamanho?: number };

export const IconeTemplo = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3 9.2 12 4l9 5.2H3Z" />
    <path d="M4.5 9.2v.9h15v-.9" />
    <path d="M6 10.1v7.6M9.3 10.1v7.6M14.7 10.1v7.6M18 10.1v7.6" />
    <path d="M4.5 17.7h15M3.5 20h17" />
  </Traco>
);

/** O portão da Escola, visto de fora. */
export const IconePortao = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M4 20.5V10a8 8 0 0 1 16 0v10.5" />
    <path d="M8 20.5V10.4a4 4 0 0 1 8 0v10.1M2.8 20.5h18.4" />
    <path d="M12 6.4v14.1" />
  </Traco>
);

/** A cruz que é árvore: tronco, braços e as raízes embaixo. */
export const IconeIgreja = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M12 2.5v15M6.5 8h11" />
    <path d="M12 17c-1 2-3 2.2-4.5 4M12 17c1 2 3 2.2 4.5 4M12 17v4" />
  </Traco>
);

export const IconeOraculo = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M2.5 12s3.6-5.8 9.5-5.8 9.5 5.8 9.5 5.8-3.6 5.8-9.5 5.8S2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
    <path d="M6.5 6.8 5.3 5.2M12 5.6V3.6M17.5 6.8l1.2-1.6" />
  </Traco>
);

export const IconeLivro = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3 6.2c3-1.3 6-1.2 9 .7 3-1.9 6-2 9-.7v12.3c-3-1.3-6-1.2-9 .7-3-1.9-6-2-9-.7V6.2Z" />
    <path d="M12 6.9v12.3" />
  </Traco>
);

export const IconeForum = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="8.6" cy="8" r="2.9" />
    <circle cx="16" cy="9" r="2.5" />
    <path d="M3.4 19.5c.4-3.6 2.4-5.6 5.2-5.6s4.8 2 5.2 5.6" />
    <path d="M13.6 14.6c.7-.5 1.5-.8 2.4-.8 2.4 0 4.1 1.8 4.5 5" />
  </Traco>
);

export const IconeSacola = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M5.2 8.2h13.6l1 12.3H4.2l1-12.3Z" />
    <path d="M9 10V6.6a3 3 0 0 1 6 0V10" />
  </Traco>
);

export const IconeSair = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M13.5 4H5.5v16h8" />
    <path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" />
  </Traco>
);

export const IconeMenu = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />
  </Traco>
);

export const IconeBusca = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.4 15.4 5.1 5.1" />
  </Traco>
);

export const IconeSelo = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5.5" />
    <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5" />
  </Traco>
);

export const IconeBalanca = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M12 4v15M7 20h10M4 8h16" />
    <path d="M5 8 2.5 14h5L5 8ZM19 8l-2.5 6h5L19 8Z" />
  </Traco>
);

export const IconeLapis = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20Z" />
    <path d="M14 6.6l3.4 3.4" />
  </Traco>
);

export const IconeSino = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </Traco>
);

/** Envelope selado: convites. */
export const IconeConvite = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3.5 6.5h17v11h-17z" />
    <path d="M3.5 6.5 12 13l8.5-6.5" />
    <circle cx="12" cy="14.6" r="1.4" />
  </Traco>
);

/** Retorta do alquimista. */
export const IconeAlquimia = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M10 3.5h4M10.6 3.5v5.2L5.4 17.6A2 2 0 0 0 7.1 20.5h9.8a2 2 0 0 0 1.7-2.9l-5.2-8.9V3.5" />
    <path d="M7.6 14.5h8.8" />
  </Traco>
);

export const IconePerfil = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M4.8 20c.6-4 3.4-6.3 7.2-6.3s6.6 2.3 7.2 6.3" />
  </Traco>
);

export const IconeSol = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42" />
  </Traco>
);

export const IconeLua = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
  </Traco>
);

export const IconeSeta = ({ tamanho = 20 }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M4 12h15.5M14.5 7l5 5-5 5" />
  </Traco>
);

/** Elo de corrente: o link do afiliado. */
export const IconeAfiliados = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M10.2 13.8a3.6 3.6 0 0 0 5.1 0l3.3-3.3a3.6 3.6 0 0 0-5.1-5.1l-1.4 1.4" />
    <path d="M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-3.3 3.3a3.6 3.6 0 0 0 5.1 5.1l1.4-1.4" />
  </Traco>
);

/** Dois balões de conversa: as mensagens entre membros. */
export const IconeMensagens = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3.5 5h12v8.5H9l-3.5 3v-3h-2V5Z" />
    <path d="M18 9h2.5v8.5h-2v2.8l-3.3-2.8H11" />
  </Traco>
);

/** Painel lateral: recolhe e abre a barra. */
export const IconeBarra = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M3.5 5h17v14h-17zM9 5v14" />
    <path className="barra-ponta" d="m16 9.5-2.5 2.5 2.5 2.5" />
  </Traco>
);

/** A Terra com a onda que a envolve. */
export const IconeTerra = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="12" cy="12" r="5.2" />
    <path d="M7 11.2c1.7 1.1 3.3-.9 5 0s3.3 1.1 5 0" />
    <path d="M12.0 1.9L13.3 2.3L14.4 3.0L15.4 3.9L16.3 4.6L17.3 5.0L18.6 5.4L19.8 6.0L20.7 7.0L21.1 8.2L21.0 9.6L20.7 10.9L20.6 12.0L20.7 13.1L21.0 14.4L21.1 15.8L20.7 17.0L19.8 18.0L18.6 18.6L17.3 19.0L16.3 19.4L15.4 20.1L14.4 21.0L13.3 21.7L12.0 22.1L10.7 21.7L9.6 21.0L8.6 20.1L7.7 19.4L6.7 19.0L5.4 18.6L4.2 18.0L3.3 17.0L2.9 15.8L3.0 14.4L3.3 13.1L3.4 12.0L3.3 10.9L3.0 9.6L2.9 8.2L3.3 7.0L4.2 6.0L5.4 5.4L6.7 5.0L7.7 4.6L8.6 3.9L9.6 3.0L10.7 2.3L12.0 1.9" />
  </Traco>
);

/** Uma bússola: como a Escola funciona. */
export const IconeGuia = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <circle cx="12" cy="12" r="8.8" />
    <path d="m15.4 8.6-2 4.8-4.8 2 2-4.8 4.8-2Z" />
  </Traco>
);

/** Um escudo com a chave da vida: o painel de quem cuida da Escola. */
export const IconePainel = ({ tamanho }: P) => (
  <Traco tamanho={tamanho}>
    <path d="M12 2.8 19.5 5.6v5.6c0 4.8-3 8.2-7.5 10-4.5-1.8-7.5-5.2-7.5-10V5.6L12 2.8Z" />
    <path d="M12 11.6c-1.5-1.3-2.2-2.4-2.2-3.3a2.2 2.2 0 0 1 4.4 0c0 .9-.7 2-2.2 3.3Zm0 0v5.2M9.2 12.6h5.6" />
  </Traco>
);
