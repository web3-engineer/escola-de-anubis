/** O nome da casa é só da conta da casa. A mesma regra do banco (public.nome_da_casa). */
const NOMES = ["anubis", "anubisoficial", "oficialanubis", "deusanubis"];
export const NOME_DA_CASA = "Anúbis";
export const ehNomeDaCasa = (nome: string) => NOMES.includes(nome.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, ""));
export const NOME_RESERVADO = "Este nome é só da conta Anúbis. Escolha outro ou acrescente algo a ele.";
