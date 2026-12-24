/** Foto redonda da pessoa, ou a inicial do nome. `anel`: o aro dourado de quem tem algo novo; `visto`: o fio de quem já foi visto. */
export function Avatar({ nome, url, tamanho = 36, anel = false }: { nome: string; url: string | null; tamanho?: number; anel?: boolean | "visto" }) {
  const rosto = url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={tamanho} height={tamanho} className="shrink-0 rounded-full object-cover" style={{ width: tamanho, height: tamanho }} />
  ) : (
    <span aria-hidden style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.42 }} className="flex shrink-0 items-center justify-center rounded-full bg-sangue/45 font-titulo text-ouro">
      {[...nome][0]?.toUpperCase()}
    </span>
  );
  return <span className={anel === "visto" ? "avatar-visto" : anel ? "avatar-anel" : "avatar-fio"}>{rosto}</span>;
}
