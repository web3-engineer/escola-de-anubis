import { BotaoLink } from "@/components/ui/Botao";

export default function LivroNaoEncontrado() {
  return (
    <div className="py-16 text-center">
      <h1 className="font-titulo text-[1.8rem] text-ouro">Este livro não está na estante</h1>
      <p className="mx-auto mt-3 mb-7 max-w-[38ch] font-leitura text-[1.25rem] text-pergaminho/95">O link pode ter vindo cortado. Peça de novo a quem mandou, ou veja o que há na Biblioteca.</p>
      <BotaoLink href="/livros">Ver a Biblioteca</BotaoLink>
    </div>
  );
}
