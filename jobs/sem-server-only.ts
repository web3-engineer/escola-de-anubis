// Substitui o pacote "server-only" no empacotamento do agendador (jobs/*.ts).
// Ele já roda só no servidor, e fora do React Server Components o pacote original lança erro ao ser importado.
export {};
