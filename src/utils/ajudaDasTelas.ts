/**
 * Ajuda de cada tela — o que o botão "?" do cabeçalho mostra e o que o Norte
 * sabe sobre como usar o app (11/10/2026).
 *
 * Antes eram 12 janelas de tutorial que cobriam a tela na primeira visita, e
 * voltavam a cada visita se a pessoa não marcasse "não mostrar novamente" — o
 * "visto" ficava só no navegador, então noutro computador abriam todas de novo.
 * Pedido do Guilherme: "muitos não irão ler as explicações". Hoje nada abre
 * sozinho; a explicação fica a um toque, e o Norte responde a dúvida.
 *
 * Uma fonte só para as duas: o guia que vai no prompt do Norte é montado
 * daqui (`guiaDoAppParaNorte`), para a dica da tela e a resposta do Norte não
 * discordarem.
 */

export type TelaAjuda =
  | 'inicio' | 'lancamentos' | 'planejamento' | 'radar'
  | 'configuracoes' | 'simulador' | 'investimentos'

export type Ajuda = {
  titulo: string
  /** Uma frase: para que serve a tela. */
  resumo: string
  /** Até 4 dicas curtas, uma linha cada. */
  dicas: string[]
  /** Perguntas prontas para o Norte. */
  perguntas: string[]
}

export const AJUDA: Record<TelaAjuda, Ajuda> = {
  inicio: {
    titulo: 'Resumo',
    resumo: 'Mostra o que você tem hoje, o que ainda vai acontecer e com quanto o mês termina.',
    dicas: [
      'Toque no saldo atual para conferir com o banco.',
      'Em "O que vai acontecer", cada linha abre a lista dela: a receber, faturas, débito automático e contas da semana.',
      'Toque em quanto o mês termina para ver a conta linha a linha.',
      'As setas do mês mostram os próximos meses do seu plano.',
    ],
    perguntas: ['Como o app calcula com quanto o mês termina?', 'Como confiro o saldo do banco?'],
  },
  lancamentos: {
    titulo: 'Lançamentos',
    resumo: 'Onde se registra o que entra e o que sai: banco, cartão e dinheiro, cada um na sua aba.',
    dicas: [
      'Banco: cada dia do mês é uma linha; toque no "+" do dia para lançar. As contas fixas do plano aparecem para marcar como pagas.',
      'Cartão: cada compra entra na fatura. Parcelada, as parcelas vão sozinhas para os meses seguintes.',
      'Dinheiro: os gastos em espécie, que não passam pelo banco.',
      'Informe o saldo do banco para comparar com o do Compass. Se houver diferença, falta lançar algo ou sobrou um lançamento.',
    ],
    perguntas: ['Como lanço uma compra parcelada no cartão?', 'Como marco uma conta fixa como paga?'],
  },
  planejamento: {
    titulo: 'Planejamento',
    resumo: 'O plano do ano: quanto você espera receber e gastar em cada categoria, mês a mês.',
    dicas: [
      'Clique num mês para editar os valores; ao digitar, o valor se repete até dezembro nas categorias mensais.',
      'A célula aceita conta ("800+300") e itens (Mercado = Supermercado + Feira).',
      '"Zerar", na barra de ferramentas, apaga o plano de um mês ou do ano para você planejar de novo.',
      'O plano inicial é um ponto de partida: revise com o tempo, pelo que os lançamentos mostram no Radar.',
    ],
    perguntas: ['Como monto meu primeiro plano?', 'Como ajusto o plano de uma categoria?'],
  },
  radar: {
    titulo: 'Radar financeiro',
    resumo: 'Compara, no mês, o que você planejou com o que realmente aconteceu.',
    dicas: [
      'Verde é dentro do plano, laranja é perto do limite e vermelho passou do plano.',
      'Cada grupo abre em Fixas e Variáveis; tocar numa delas mostra as categorias, com o disponível, o que falta pagar ou quanto passou.',
      'Para mudar o plano de uma categoria, abra o mês no Planejamento e toque no nome dela.',
      '"Ver detalhes" abre receitas, despesas e com quanto o mês termina.',
    ],
    perguntas: ['O que significam as cores do Radar?', 'Como mudo o plano de uma categoria?'],
  },
  configuracoes: {
    titulo: 'Configurações',
    resumo: 'O cadastro do app: bancos, cartões, categorias, perfil e preferências.',
    dicas: [
      'Bancos e cartões: o cartão precisa do dia de vencimento e do fechamento para a fatura cair no mês certo.',
      'Categorias: fixa (aluguel, internet) tem dia e valor; variável (mercado, lazer) muda todo mês.',
      'Categoria com variantes (Seguro · Civic, Seguro · March) vira uma linha para cada.',
      'Preferências: o cenário da previsão — pessimista, moderado ou otimista.',
    ],
    perguntas: ['Qual a diferença entre categoria fixa e variável?', 'Como cadastro um cartão?'],
  },
  simulador: {
    titulo: 'Simulador',
    resumo: 'Responde se uma compra, uma dívida ou uma meta cabe no seu plano até o fim dele.',
    dicas: [
      '"Posso comprar?": digite as formas de pagamento que o vendedor ofereceu; o app compara e recomenda a mais barata que cabe.',
      '"Vou comprar" inclui as parcelas no planejamento, numa categoria que você escolhe.',
    ],
    perguntas: ['Como uso o "Posso comprar?"', 'Como incluo uma compra no planejamento?'],
  },
  investimentos: {
    titulo: 'Investimentos',
    resumo: 'Quanto você tem investido, para que é cada parte, e quanto já rendeu.',
    dicas: [
      'Aplicar e Resgatar viram uma transferência entre o banco e o investimento, em Lançamentos. Não é receita nem despesa.',
      'Atualizar saldo: digite o saldo do app do banco; a diferença vira o rendimento do mês.',
      'Objetivo separa o dinheiro de um investimento: a mesma poupança pode guardar a reserva e a viagem.',
      'O Compass não estima rendimento futuro: o caminho até o objetivo conta só o que você aplica.',
    ],
    perguntas: ['Como registro o rendimento?', 'Como separo a poupança em objetivos?'],
  },
}

/**
 * O guia que vai no prompt do Norte. Montado da mesma tabela do "?", mais o
 * caminho de quem está começando.
 */
export function guiaDoAppParaNorte(): string {
  const telas = (Object.values(AJUDA) as Ajuda[])
    .map(a => `- ${a.titulo}: ${a.resumo} ${a.dicas.join(' ')}`)
    .join('\n')
  return `Para começar: cadastrar contas, cartões e categorias (Configurações), montar o plano (o primeiro acesso já monta um plano inicial; no Planejamento, "Zerar" limpa um mês ou o ano); o plano inicial é um ponto de partida, revisado com o tempo pelos lançamentos. No dia a dia: lançar pelo "+" (no celular) ou em Lançamentos, e acompanhar pelo Radar.
No celular a barra de baixo tem Resumo, Lançamentos, "+" (lançar), Radar e Mais.
${telas}`
}
