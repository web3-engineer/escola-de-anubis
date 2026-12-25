/** Um livro para todos só entra se a Escola puder publicá-lo. */
export const Direito = ({ valor, aoMudar }: { valor: boolean; aoMudar: (v: boolean) => void }) => (
  <label className="flex items-start gap-2.5 text-left text-[0.95rem] text-pergaminho">
    <input type="checkbox" checked={valor} onChange={(e) => aoMudar(e.target.checked)} className="mt-1" />
    O livro é de domínio público, ou a Escola tem autorização para publicá-lo.
  </label>
);
