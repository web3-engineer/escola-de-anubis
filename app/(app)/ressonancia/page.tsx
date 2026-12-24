import { BotaoLink } from "@/components/ui/Botao";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { Leitura } from "@/components/ressonancia/Leitura";
import { OQueE } from "@/components/ressonancia/OQueE";
import { lerAgora } from "@/lib/ressonancia/disco";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "O coração da Terra" };

const FONTES = [
  { nome: "Os raios", href: "https://registry.opendata.aws/noaa-goes/", texto: "Satélites GOES-18 e GOES-19, da NOAA, agência do governo dos Estados Unidos. Chegam em arquivos novos a cada 20 segundos." },
  { nome: "A batida", href: "https://www.fdsn.org/networks/detail/PY/", texto: "Sensor magnético do observatório de Piñon Flat, na Califórnia (rede PY, da Universidade da Califórnia em San Diego), pelo arquivo aberto da EarthScope. A Escola lê o sinal bruto e acha nele as cinco vozes." },
];

export default async function Ressonancia() {
  await exigirMembro();
  return (
    <div className="space-y-14">
      <TopoPagina titulo="O coração da Terra" subtitulo="A ressonância de Schumann, ouvida e feita música." />
      <Leitura inicial={await lerAgora()} />

      <OQueE />

      <section aria-labelledby="ler-junto" className="vidro p-6 text-center">
        <h2 id="ler-junto" className="font-titulo text-[1.35rem] text-ouro">Leia com a Terra ao fundo</h2>
        <p className="mx-auto mt-2 mb-5 max-w-[46ch] font-leitura text-[1.2rem] leading-snug text-pergaminho/95">Ligue a música e abra um livro. Quando a voz da Escola começa a ler, a Terra abaixa o som e fica atrás dela.</p>
        <BotaoLink href="/biblioteca">Escolher um livro</BotaoLink>
      </section>

      <section aria-labelledby="fontes">
        <h2 id="fontes" className="font-titulo text-[1.5rem] text-ouro">De onde vem cada número</h2>
        <dl className="mt-4 space-y-4">
          {FONTES.map((f) => (
            <div key={f.nome}>
              <dt className="font-titulo text-[1.1rem] text-pergaminho">{f.nome}</dt>
              <dd className="mt-1 text-cinza">{f.texto} <a href={f.href} target="_blank" rel="noreferrer" className="text-ouro underline underline-offset-4">Ver a fonte</a></dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-cinza">A escolha da escala e dos instrumentos é da Escola. As instituições acima publicam os dados e não têm ligação com ela. Aqui a ressonância é escuta e oração: não é tratamento e não substitui o seu médico.</p>
      </section>
    </div>
  );
}
