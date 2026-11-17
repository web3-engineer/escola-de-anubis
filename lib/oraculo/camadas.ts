export type Camadas = { antiga: string; recente: string; pessoal: string };

const sem = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** Divide a resposta pelos cabeçalhos "## Antiga", "## Recente" e "## Pessoal". Sem cabeçalho nenhum, tudo é Pessoal. */
export function separarCamadas(md: string): Camadas {
  const c: Camadas = { antiga: "", recente: "", pessoal: "" };
  const partes = md.split(/^#{2,3}\s+(antiga|recente|pessoal)\s*$/gim);
  if (partes.length === 1) return { ...c, pessoal: md.trim() };
  const abertura = partes[0]!.trim();
  for (let i = 1; i < partes.length; i += 2) {
    const nome = sem(partes[i]!) as keyof Camadas;
    c[nome] = [c[nome], partes[i + 1]!.trim()].filter(Boolean).join("\n\n");
  }
  if (abertura) c.antiga = [abertura, c.antiga].filter(Boolean).join("\n\n");
  return c;
}
