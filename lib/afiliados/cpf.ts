/** Só os dígitos do CPF. */
export function limparCpf(s: string): string {
  return s.replace(/\D/g, "");
}

/** 11 dígitos, não todos iguais e com os dois dígitos verificadores certos. */
export function cpfValido(s: string): boolean {
  const cpf = limparCpf(s);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const d = cpf.split("").map(Number);
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += d[i] * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === d[9] && digito(10) === d[10];
}

/** "***.982.247-**": mostra só o miolo. */
export function mascararCpf(cpf: string): string {
  const c = limparCpf(cpf);
  return `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**`;
}

export function formatarCpf(cpf: string): string {
  const c = limparCpf(cpf);
  return `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9, 11)}`;
}
