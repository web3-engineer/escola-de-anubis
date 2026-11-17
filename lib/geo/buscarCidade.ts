export type Cidade = { nome: string; regiao?: string; pais: string; lat: number; lon: number; fusoIana: string };

type RespostaOpenMeteo = {
  results?: { name: string; admin1?: string; country: string; latitude: number; longitude: number; timezone: string }[];
};

/** Busca cidades pelo nome (Open-Meteo Geocoding, gratuito e sem chave), já com o fuso IANA. */
export async function buscarCidade(q: string): Promise<Cidade[]> {
  const consulta = q.trim();
  if (consulta.length < 2) return [];
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", consulta);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "pt");
  url.searchParams.set("format", "json");
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`Busca de cidade falhou (${r.status})`);
  const dados = (await r.json()) as RespostaOpenMeteo;
  return (dados.results ?? [])
    .filter((c) => c.timezone)
    .map((c) => ({
      nome: c.name,
      ...(c.admin1 ? { regiao: c.admin1 } : {}),
      pais: c.country,
      lat: c.latitude,
      lon: c.longitude,
      fusoIana: c.timezone,
    }));
}
