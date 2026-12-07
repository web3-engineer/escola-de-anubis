import { parteIluminada } from "@/lib/templo/desenhoLua";

/** A Lua como está agora, vista do Brasil: disco escuro e a parte acesa em ouro. Decorativo (a fase vem escrita ao lado). */
export function DesenhoLua({ angulo, className = "" }: { angulo: number; className?: string }) {
  const r = 100;
  const luz = parteIluminada(angulo, r);
  return (
    <svg viewBox="-4 -4 208 208" aria-hidden className={`drop-shadow-[0_0_28px_rgb(223_193_129/.3)] ${className}`}>
      <defs>
        <radialGradient id="desenho-lua-luz" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#f7ebcb" />
          <stop offset="0.6" stopColor="#dfc181" />
          <stop offset="1" stopColor="#a8823f" />
        </radialGradient>
      </defs>
      {/* O lado escuro é sempre noite, também no tema claro. */}
      <circle cx={r} cy={r} r={r} fill="#17181c" className="stroke-bronze/50" strokeWidth="1.2" />
      {luz === "cheia" ? <circle cx={r} cy={r} r={r} fill="url(#desenho-lua-luz)" /> : luz && <path d={luz} fill="url(#desenho-lua-luz)" />}
    </svg>
  );
}
