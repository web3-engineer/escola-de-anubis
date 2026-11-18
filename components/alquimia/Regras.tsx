export function Regras({ sala }: { sala: "a" | "b" }) {
  return (
    <aside className="mb-8 border-l-2 border-brasa bg-sangue/15 px-5 py-4 text-[0.98rem] text-pergaminho/95">
      <p className="mb-2 font-titulo text-sm tracking-[0.18em] text-brasa">REGRAS DA SALA</p>
      <ul className="list-disc space-y-1 pl-5 marker:text-bronze">
        <li>Estudo, não receita. Nada aqui substitui médico, farmacêutico ou a lei.</li>
        {sala === "b" ? (
          <>
            <li>Proibido postar preparo, extração, dose ou onde conseguir qualquer substância. O post é removido e a conta pode ser suspensa.</li>
            <li>Se alguém estiver passando mal: SAMU 192 · CIATox 0800 722 6001. Não deixe a pessoa sozinha.</li>
          </>
        ) : (
          <li>Óleo essencial puro não vai na pele nem é ingerido. Gestantes, crianças e animais (gatos!) pedem cuidado redobrado.</li>
        )}
        <li>Cadernos são lidos só por membros aprovados. Denuncie o que ferir estas regras.</li>
      </ul>
    </aside>
  );
}
