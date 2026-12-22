import type { EstadoInstalar } from "@/lib/pwa/instalar";

/** O passo a passo de instalar neste aparelho, quando não basta um toque. */
export function ComoInstalar({ estado }: { estado: EstadoInstalar }) {
  if (estado === "iphone") {
    return (
      <>
        <ol className="list-decimal space-y-2 pl-6 font-leitura text-lg text-pergaminho marker:text-ouro">
          <li>Toque em Compartilhar (o quadrado com a seta para cima).</li>
          <li>Escolha “Adicionar à Tela de Início”.</li>
          <li>Toque em “Adicionar”.</li>
        </ol>
        <p className="mt-4 text-[0.95rem] text-cinza">Na primeira vez que abrir o app, entre com o seu codinome e a sua senha.</p>
      </>
    );
  }
  if (estado === "android") {
    return (
      <ol className="list-decimal space-y-2 pl-6 font-leitura text-lg text-pergaminho marker:text-ouro">
        <li>Abra o menu do navegador (⋮).</li>
        <li>Toque em “Instalar app” ou “Adicionar à tela inicial”.</li>
      </ol>
    );
  }
  if (estado === "computador") {
    return (
      <ul className="space-y-2 font-leitura text-lg text-pergaminho">
        <li><strong className="text-ouro">No Chrome ou no Edge:</strong> clique no ícone de instalar, na barra de endereço.</li>
        <li><strong className="text-ouro">No Safari:</strong> menu Arquivo › “Adicionar ao Dock”.</li>
      </ul>
    );
  }
  return null;
}
