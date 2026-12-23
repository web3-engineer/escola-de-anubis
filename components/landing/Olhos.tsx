/** Os dois olhos de Anúbis, acesos em cima da arte (anubis-guardiao.webp): íris, clarão e o risco de luz. O ritmo vem do CSS de quem os usa. */
export function Olhos() {
  return (
    <span aria-hidden className="olhos">
      <span className="olhos-banho" />
      {["48.66%", "60.07%"].map((x) => (
        <span key={x} className="cena-olho" style={{ left: x }}><i className="olho-clarao" /><i className="olho-risco" /><i className="olho-iris" /></span>
      ))}
    </span>
  );
}
