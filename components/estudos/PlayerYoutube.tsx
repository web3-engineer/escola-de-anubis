export function PlayerYoutube({ id, titulo }: { id: string; titulo: string }) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  return <div className="space-y-2"><div className="overflow-hidden rounded-xl border border-ouro/20 bg-black" style={{ minHeight: 200 }}>
    <iframe className="aspect-video w-full" style={{ minHeight: 200 }} src={`https://www.youtube-nocookie.com/embed/${id}`} title={titulo} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
  </div><a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer" className="inline-block text-sm text-ouro hover:underline">Abrir no YouTube ↗</a></div>;
}
