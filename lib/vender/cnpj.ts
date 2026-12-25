/** Letras e números do CNPJ. Desde julho de 2026 os doze primeiros também podem ser letras. */
export const limparCnpj = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "");

export function cnpjValido(s: string): boolean {
  const c = limparCnpj(s);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  // Cada caractere vale o seu código menos 48: "0" é 0, "A" é 17.
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += (c.charCodeAt(i) - 48) * (2 + ((n - 1 - i) % 8));
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return digito(12) === Number(c[12]) && digito(13) === Number(c[13]);
}

export function formatarCnpj(s: string): string {
  const c = limparCnpj(s);
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}
