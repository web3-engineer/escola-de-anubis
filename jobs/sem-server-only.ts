// Substitui o pacote "server-only" no empacotamento das funções agendadas (jobs/*.ts).
// Elas já rodam só no servidor, e fora do React Server Components o pacote original lança erro ao ser importado.
export {};
