import Image from "next/image";

/** Onde ficam os olhos no recorte (public/arte/anubis-rosto.webp, de scripts/gerar-rosto.mjs). */
const OLHOS = ["41.6%", "58.3%"];

/** O rosto de Anúbis: primeiro os olhos se acendem no escuro, depois o rosto surge em volta deles. */
export function Rosto({ visivel = true, urgente = false }: { visivel?: boolean; urgente?: boolean }) {
  return (
    <span aria-hidden className="rosto" data-visivel={visivel || undefined}>
      <Image src="/arte/anubis-rosto.webp" alt="" width={560} height={560} sizes="16rem" loading={urgente ? "eager" : "lazy"} className="rosto-face" />
      <span className="rosto-olhos">
        <span className="olhos-banho" />
        {OLHOS.map((x) => <span key={x} className="cena-olho" style={{ left: x }}><i className="olho-clarao" /><i className="olho-risco" /><i className="olho-iris" /></span>)}
      </span>
    </span>
  );
}
