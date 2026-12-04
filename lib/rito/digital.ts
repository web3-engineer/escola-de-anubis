import { useSyncExternalStore } from "react";

/** A digital (passkey) só aparece com a variável ligada e um navegador que sabe pedi-la. */
export function digitalDisponivel(): boolean {
  return process.env.NEXT_PUBLIC_PASSKEY === "1" && typeof window !== "undefined" && typeof window.PublicKeyCredential !== "undefined";
}

const semAssinatura = () => () => {};

/** Falso no servidor e na primeira renderização (evita descompasso na hidratação); decide depois de montar. */
export function useDigitalDisponivel(): boolean {
  return useSyncExternalStore(semAssinatura, digitalDisponivel, () => false);
}

/** A pessoa fechou ou recusou o pedido do sistema: não é falha, não merece mensagem. */
export function foiCancelamento(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const { name, code, cause } = e as { name?: string; code?: string; cause?: unknown };
  if (name === "NotAllowedError" || name === "AbortError" || code === "ERROR_CEREMONY_ABORTED") return true;
  return cause !== undefined && cause !== e && foiCancelamento(cause);
}
