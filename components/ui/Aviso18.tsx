/** O aviso de idade, sempre à vista e legível: a Escola não é para menores. */
export function Aviso18({ porConvite = false }: { porConvite?: boolean }) {
  return (
    <p className="flex items-center justify-center gap-3.5 text-left text-[1.2rem] leading-snug text-pergaminho">
      <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-ouro font-titulo text-[1.2rem] font-bold text-ouro">18+</span>
      <span>
        <strong className="font-semibold">Só para maiores de 18 anos</strong>
        {porConvite && <span className="block text-sm text-pergaminho/80">Escola fechada, por convite</span>}
      </span>
    </p>
  );
}
