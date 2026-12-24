/** O Olho de Anúbis, feito de luz, no centro do portal. O movimento é todo do CSS e respeita a preferência do aparelho. */
export function Olho() {
  return (
    <svg className="oraculo-simbolo" viewBox="0 0 220 100" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="iris-oraculo"><stop stopColor="#ffffff"/><stop offset=".3" stopColor="#dff1ff"/><stop offset=".62" stopColor="#f3cf86"/><stop offset="1" stopColor="#8a6428"/></radialGradient>
        <linearGradient id="traco-oraculo" x1="10" y1="0" x2="210" y2="100"><stop stopColor="#ffe9b8"/><stop offset=".5" stopColor="#ffffff"/><stop offset="1" stopColor="#cfe6ff"/></linearGradient>
      </defs>
      <g className="oraculo-olho" stroke="url(#traco-oraculo)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 50C29 17 62 3 110 3s81 14 109 47c-28 33-61 47-109 47S29 83 1 50Z" strokeWidth="2.6" fill="#04061a" fillOpacity=".34"/>
        <path d="M12 50c24-25 55-38 98-38s74 13 98 38c-24 25-55 38-98 38S36 75 12 50Z" strokeWidth=".9" opacity=".7"/>
        <circle cx="110" cy="50" r="35" fill="url(#iris-oraculo)" fillOpacity=".22" strokeWidth="1.9"/>
        <circle className="oraculo-iris" cx="110" cy="50" r="26" strokeWidth="1.1" strokeDasharray="2 4"/>
        <circle cx="110" cy="50" r="15" fill="url(#iris-oraculo)" strokeWidth="1"/>
        <circle cx="110" cy="50" r="7" fill="#04061a" strokeWidth=".9"/>
        <circle cx="114" cy="45" r="2.6" fill="#ffffff" stroke="none"/>
      </g>
    </svg>
  );
}
