import { formatarReais } from "./formato";

/** Subir este número pede um novo aceite de todos os afiliados antes de gerar links. */
export const VERSAO_TERMOS = 1;

export type SecaoTermos = { titulo: string; paragrafos: string[] };

export function secoesDosTermos(p: { porcentagem: number; minimoCentavos: number }): SecaoTermos[] {
  const minimo = formatarReais(p.minimoCentavos);
  return [
    {
      titulo: "1. Objeto",
      paragrafos: [
        "Estes Termos regem o Programa de Afiliados da Escola de Anúbis, pelo qual o membro divulga produtos das Recomendações da Escola por links próprios e recebe uma parte da comissão que a Escola recebe da Shopee pelas compras feitas a partir desses links.",
        "A participação não cria vínculo de emprego, sociedade, representação comercial ou exclusividade entre o afiliado e a Escola.",
      ],
    },
    {
      titulo: "2. Quem pode participar",
      paragrafos: [
        "Pode participar o membro maior de 18 anos que completou o rito de entrada, cuja conta não esteja suspensa e que informe seus dados fiscais e uma chave Pix em seu próprio nome.",
        "Cada pessoa pode ter um único cadastro. O mesmo CPF não pode ser usado em mais de uma conta.",
      ],
    },
    {
      titulo: "3. Cadastro e dados",
      paragrafos: [
        "O afiliado informa nome completo, CPF e chave Pix, e responde pela veracidade desses dados. Os dados podem ser corrigidos a qualquer momento em Perfil › Afiliado.",
        "Pagamentos só são feitos para chave Pix em nome do próprio afiliado. Dados incorretos podem atrasar ou impedir o pagamento, sem responsabilidade da Escola.",
      ],
    },
    {
      titulo: "4. Comissão",
      paragrafos: [
        `O afiliado recebe ${p.porcentagem}% da comissão que a Shopee efetivamente paga à Escola por cada compra feita a partir do seu link, já descontadas as taxas da Shopee. Cada venda leva a porcentagem vigente no dia em que é registrada no app, e essa porcentagem não muda depois.`,
        "Contam todos os itens da compra feita a partir do link, inclusive os de outros produtos, conforme a Shopee os atribuir ao link. Os valores, as regras de atribuição e o prazo de validade do clique são definidos pela Shopee e podem mudar sem aviso da Escola.",
        "Só contam compras feitas enquanto o afiliado participa do programa, o programa está aberto e a conta do afiliado não está suspensa. A Escola não garante nenhum valor mínimo de ganhos.",
      ],
    },
    {
      titulo: "5. Quando a comissão é liberada",
      paragrafos: [
        "A comissão fica \"a confirmar\" até a Shopee informar que o pedido foi concluído. Só então ela é liberada para pagamento.",
        "As vendas são consultadas na Shopee uma vez por dia. Uma compra pode levar até um dia para aparecer em Meus resultados.",
      ],
    },
    {
      titulo: "6. Cancelamentos, fraude e reembolsos",
      paragrafos: [
        "Pedido cancelado, devolvido, reembolsado ou barrado pela Shopee por suspeita de fraude não gera comissão. Se isso acontecer depois da liberação, o valor correspondente é descontado do saldo, inclusive de pagamentos futuros.",
        "O saldo pode ficar negativo. Enquanto estiver negativo, nada é pago, e as novas comissões liberadas o compensam primeiro.",
      ],
    },
    {
      titulo: "7. Pagamento",
      paragrafos: [
        `Os pagamentos são feitos uma vez por mês, por Pix, na chave cadastrada, quando o saldo liberado atinge ${minimo}.`,
        "Quem sai do programa ou apaga a conta recebe o saldo liberado restante no pagamento seguinte, mesmo abaixo do mínimo.",
        "Contas suspensas não recebem enquanto durar a suspensão.",
        "O afiliado é responsável por declarar os valores recebidos conforme a legislação tributária aplicável.",
      ],
    },
    {
      titulo: "8. Práticas proibidas",
      paragrafos: [
        "É proibido: enviar mensagens não solicitadas (spam); comprar ou trocar avaliações; se apresentar como a Escola ou falar em nome dela; criar anúncios pagos que usem o nome, a marca ou as imagens da Escola; publicar os links em sites de cupons ou de cashback sem autorização por escrito; e qualquer prática que engane o comprador.",
        "A prática proibida leva à perda das comissões ligadas a ela e pode levar à suspensão ou à exclusão do programa.",
      ],
    },
    {
      titulo: "9. Suspensão e saída",
      paragrafos: [
        "A Escola pode suspender a participação do afiliado que descumprir estes Termos ou as regras da Escola. Durante a suspensão, os links deixam de gerar comissão e o saldo fica retido até a análise.",
        "O afiliado pode sair a qualquer momento em Perfil › Afiliado. Compras feitas depois da saída não geram comissão. A Escola pode encerrar o programa a qualquer momento; as comissões de compras feitas até o encerramento continuam valendo.",
      ],
    },
    {
      titulo: "10. Dados guardados",
      paragrafos: [
        "Para cumprir obrigações fiscais, a Escola guarda nome completo, CPF, chave Pix, as vendas e os pagamentos do afiliado. Só o próprio afiliado e os administradores da Escola veem esses dados.",
        "Nome, CPF e chave Pix são apagados 5 anos depois do último pagamento ou, se o afiliado nunca recebeu, 5 anos depois da saída do programa. Apagar a conta encerra a participação, mas esses dados ficam guardados pelo mesmo prazo.",
        "Os cliques nos links são contados sem guardar o endereço de quem clicou: o app guarda apenas uma marca que não permite identificar a pessoa.",
      ],
    },
    {
      titulo: "11. Mudanças nos Termos",
      paragrafos: [
        "A Escola pode mudar estes Termos. Quando mudarem, o afiliado precisa ler e aceitar a nova versão para voltar a gerar links. As comissões já registradas seguem as regras da versão em que foram geradas.",
      ],
    },
  ];
}
