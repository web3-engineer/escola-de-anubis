/** Os nomes das duas vozes da casa são só delas. A mesma regra do banco (public.nome_da_casa). */
const NOMES = ["anubis", "anubisoficial", "oficialanubis", "deusanubis", "atestemunha", "atestemunhaoficial", "testemunhaoficial"];
export const NOME_DA_CASA = "Anúbis";
export const ehNomeDaCasa = (nome: string) => NOMES.includes(nome.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, ""));
export const NOME_RESERVADO = "Este nome é de uma conta da Escola. Escolha outro ou acrescente algo a ele.";
