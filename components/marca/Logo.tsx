import Image from "next/image";

/** A logo da Escola (Anúbis com o olho, em folha de ouro, fundo transparente). */
export function Logo({ className = "", pequena = false, prioridade = false }: { className?: string; pequena?: boolean; prioridade?: boolean }) {
  return pequena ? (
    <Image src="/marca/logo-pequena.webp" alt="Escola de Anúbis" width={105} height={160} preload={prioridade} className={className} />
  ) : (
    <Image src="/marca/logo.webp" alt="Escola de Anúbis" width={336} height={512} preload={prioridade} className={className} />
  );
}
