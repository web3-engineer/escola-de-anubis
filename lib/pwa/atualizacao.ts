/** Uma falha de rede nunca deve ser confundida com uma nova versão. */
export async function existeAtualizacao(versaoAtual: string, buscar: typeof fetch = fetch): Promise<boolean> {
  try {
    const resposta = await buscar("/api/versao", { cache: "no-store" });
    if (!resposta.ok) return false;
    const dados: unknown = await resposta.json();
    return typeof dados === "object" && dados !== null && "versao" in dados && typeof dados.versao === "string" && dados.versao.length > 0 && dados.versao !== versaoAtual;
  } catch {
    return false;
  }
}

const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const comLimite = <T,>(promessa: Promise<T>, ms: number) => Promise.race([promessa, pausa(ms).then(() => null)]);

/**
 * Busca o service worker novo e espera ele assumir, mas só até o limite, e nunca falha: a página vem sempre da rede, então a
 * versão nova aparece ao recarregar mesmo que a troca do worker dê errado. Nesse caso o navegador a refaz sozinho depois.
 */
export async function trocarWorker(pegar: () => Promise<ServiceWorkerRegistration | undefined>, limite = 3000): Promise<void> {
  const trocar = async () => {
    const registro = await pegar();
    await registro?.update();
    registro?.waiting?.postMessage("ativar");
    const novo = registro?.installing ?? registro?.waiting;
    if (!novo) return;
    await new Promise<void>((pronto) => {
      const mudou = () => { if (novo.state === "activated" || novo.state === "redundant") pronto(); };
      novo.addEventListener("statechange", mudou);
      mudou();
    });
  };
  await comLimite(trocar().catch(() => {}), limite);
}

/** Recarregar com o servidor reiniciando abriria uma página de erro: pergunta algumas vezes antes. */
export async function servidorResponde(buscar: typeof fetch = fetch, tentativas = 5, intervalo = 1500, limite = 5000): Promise<boolean> {
  for (let i = 0; i < tentativas; i++) {
    if (i) await pausa(intervalo);
    const resposta = await comLimite(buscar("/api/versao", { cache: "no-store" }).catch(() => null), limite);
    if (resposta?.ok) return true;
  }
  return false;
}
