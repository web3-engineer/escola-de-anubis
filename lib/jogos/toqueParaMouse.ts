/** Um clique no meio do canvas, com o botão solto um instante depois: o jogo lê o mouse uma vez por quadro. */
export function tocarNoMeio(canvas: HTMLCanvasElement) {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  const manda = (tipo: string, buttons: number) =>
    canvas.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, view: window, clientX: left + width / 2, clientY: top + height / 2, button: 0, buttons }));
  manda("mousemove", 0);
  manda("mousedown", 1);
  window.setTimeout(() => manda("mouseup", 0), 80);
}

/**
 * O toque direto trava o motor do jogo (Unity) nos navegadores baseados em Chromium recente: ele tenta pausar no meio do
 * evento. O jogo só precisa de um dedo, então o toque vira mouse antes de chegar nele. Ligar antes de createUnityInstance.
 * Devolve a função que desliga.
 */
export function toqueParaMouse(canvas: HTMLCanvasElement): () => void {
  let dedo: number | null = null;
  const manda = (tipo: string, t: Touch, botoes: number) =>
    canvas.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, view: window, clientX: t.clientX, clientY: t.clientY, screenX: t.screenX, screenY: t.screenY, button: 0, buttons: botoes }));
  const ouve = (e: TouchEvent) => {
    if (e.target !== canvas) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    for (const t of Array.from(e.changedTouches)) {
      if (e.type === "touchstart") {
        if (dedo !== null) continue;
        dedo = t.identifier;
        manda("mousemove", t, 0);
        manda("mousedown", t, 1);
      } else if (t.identifier === dedo) {
        if (e.type === "touchmove") manda("mousemove", t, 1);
        else {
          dedo = null;
          manda("mouseup", t, 0);
        }
      }
    }
  };
  const tipos = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
  for (const t of tipos) window.addEventListener(t, ouve, { capture: true, passive: false });
  return () => { for (const t of tipos) window.removeEventListener(t, ouve, { capture: true }); };
}
