/**
 * Agrupa a digitação: salva o último texto `atrasoMs` depois da última mudança.
 * `descarregar()` salva já o que estiver pendente e espera a gravação em andamento (fechar, folhear, sair da aba).
 */
export function criarSalvador(salvar: (texto: string) => Promise<void>, atrasoMs = 1000) {
  let pendente: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let emAndamento: Promise<void> = Promise.resolve();
  let cancelado = false;

  const gravarAgora = () => {
    clearTimeout(timer);
    timer = undefined;
    if (pendente === null) return emAndamento;
    const texto = pendente;
    pendente = null;
    emAndamento = emAndamento.then(() => salvar(texto)).catch(() => {});
    return emAndamento;
  };

  return {
    mudou(texto: string) {
      if (cancelado) return;
      pendente = texto;
      clearTimeout(timer);
      timer = setTimeout(gravarAgora, atrasoMs);
    },
    descarregar: () => gravarAgora(),
    /** Desiste do pendente (página arrancada) e espera o que já estava gravando. Depois disso, não grava mais nada. */
    cancelar() {
      clearTimeout(timer);
      timer = undefined;
      pendente = null;
      cancelado = true;
      return emAndamento;
    },
  };
}
