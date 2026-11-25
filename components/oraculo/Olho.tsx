/** Emblema decorativo do Oráculo; o movimento respeita a preferência do aparelho. */
export function Olho({ pensando = false }: { pensando?: boolean }) {
  return (
    <div className="oraculo-visao" data-pensando={pensando} aria-hidden="true">
      <div className="oraculo-aureola oraculo-aureola-externa" />
      <div className="oraculo-aureola oraculo-aureola-interna" />
      <div className="oraculo-materia oraculo-materia-um" />
      <div className="oraculo-materia oraculo-materia-dois" />
      <svg className="oraculo-simbolo" viewBox="0 0 280 180" fill="none">
        <defs>
          <radialGradient id="iris-oraculo"><stop stopColor="#fff4c8"/><stop offset=".28" stopColor="#e8bd68"/><stop offset="1" stopColor="#76572a"/></radialGradient>
          <linearGradient id="traco-oraculo" x1="40" y1="0" x2="230" y2="160"><stop stopColor="#80632f"/><stop offset=".5" stopColor="#f4dda4"/><stop offset="1" stopColor="#92713b"/></linearGradient>
        </defs>
        <g className="oraculo-raios" stroke="currentColor" strokeWidth=".8" opacity=".5">
          <path d="M140 10v18M140 152v18M49 90h18M213 90h18M76 26l12 12M192 142l12 12M204 26l-12 12M88 142l-12 12" />
          <path d="M98 19l5 12M182 149l5 12M69 54l12 5M199 121l12 5M211 54l-12 5M81 121l-12 5M182 19l-5 12M103 149l-5 12" />
        </g>
        <g className="oraculo-olho" stroke="url(#traco-oraculo)" strokeLinecap="round" strokeLinejoin="round">
          <path d="M31 90C59 57 92 43 140 43s81 14 109 47c-28 33-61 47-109 47S59 123 31 90Z" strokeWidth="1.8"/>
          <path d="M42 90c24-25 55-38 98-38s74 13 98 38c-24 25-55 38-98 38S66 115 42 90Z" strokeWidth=".7" opacity=".7"/>
          <circle cx="140" cy="90" r="35" fill="url(#iris-oraculo)" fillOpacity=".14" strokeWidth="1.3"/>
          <circle cx="140" cy="90" r="26" strokeWidth=".7" strokeDasharray="2 4"/>
          <circle cx="140" cy="90" r="15" fill="url(#iris-oraculo)" fillOpacity=".9" strokeWidth="1"/>
          <circle cx="140" cy="90" r="7" fill="#17130d" strokeWidth=".7"/>
          <circle cx="144" cy="85" r="2.6" fill="#fff5d4" stroke="none"/>
          <path d="M140 52v-8M140 136v-8M102 90h-7M185 90h-7" strokeWidth=".8" />
        </g>
        <g fill="currentColor" opacity=".8"><path d="M140 1l2.4 6.6L149 10l-6.6 2.4L140 19l-2.4-6.6L131 10l6.6-2.4z"/><circle cx="64" cy="42" r="1.6"/><circle cx="216" cy="138" r="1.6"/><circle cx="215" cy="42" r="1.2"/><circle cx="65" cy="138" r="1.2"/></g>
      </svg>
    </div>
  );
}
