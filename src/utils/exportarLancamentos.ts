import type { Aba, Celula } from './planilhaXlsx'
import type { Categoria, Conta, PlanoAnoData } from '../context/AppContext'
import { diaEfetivoFixa } from './diaDaFixa'
import { ehTransferencia } from '../components/acompanhamento/evolucaoCalcs'
import { ehFixaProgramada } from './fixaNoCartao'
import { ehAutomaticoCategoria } from './categoriaIcone'
import { valorFixaNoMes } from './valorFixa'
import { totalFatura } from './saldoConta'

/**
 * Os lançamentos de um mês em planilha: a tela "Exportar dados" do menu
 * (02/12/2026, pedido do Guilherme: o botão nas telas não seria usado com
 * frequência, e ficou no menu).
 *
 * Banco e Dinheiro: o que de fato aconteceu na conta, item por item, pela
 * MESMA regra de `movimentoDoMes` (saldoConta): cada lançamento, e cada fixa
 * MARCADA (paga ou recebida) pelo valor digitado ou o do plano, e a fatura
 * paga pelo valor digitado ou o total dela. A soma de uma conta é o
 * movimento dela no mês, o que explica o saldo. Fixa a pagar é previsão e
 * não entra.
 *
 * Cartão: as compras da fatura que VENCE no mês, com a parcela e a bolinha de
 * conferida. A fixa programada (lançada sozinha e ainda sem a bolinha)
 * aparece marcada e não soma, como no "Lançado no Compass".
 */

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

const ROTULO_FORMA: Record<string, string> = {
  debito: 'Débito', automatico: 'Débito automático', credito: 'Crédito', pix: 'Pix',
  transferencia: 'Transferência', dinheiro: 'Dinheiro', boleto: 'Boleto', manual: 'Manual', saque: 'Saque', deposito: 'Depósito',
}

export type LinhaExportada = {
  data: Date; conta: string; descricao: string; categoria: string; forma: string; parcela: string
  /** Com sinal: o que entra positivo, o que sai negativo. No cartão, a
   *  compra é negativa e o estorno positivo. */
  valor: number; status: string
  /** Entra no total (a fixa programada do cartão não). */
  soma: boolean
}

type LancBanco = {
  id: string; tipo: 'entrada' | 'saida'; descricao?: string; categoria: string; subCategoria?: string
  valor: number; formaPagamento?: string
}
type MesBanco = {
  lancamentos?: Record<number, LancBanco[] | undefined>
  fixasConsolidadas?: Record<string, boolean>
  fixasMovidas?: Record<string, number>
  fixasValorOverride?: Record<string, number>
  fixasPagOverride?: Record<string, string>
}
type LancFatura = {
  id: string; tipo: 'entrada' | 'saida'; descricao?: string; categoria: string; subCategoria?: string
  valor: number; parcelas?: number; parcelaAtual?: number
  diaCompra?: number; mesCompra?: number; anoCompra?: number; fixaId?: string
}
type MesFatura = { lancamentos?: Record<number, LancFatura[] | undefined>; conferidos?: Record<string, boolean> }

export type DadosParaExportar = {
  contas: Conta[]; categorias: Categoria[]; planos: Record<number, PlanoAnoData>
  extratoData: Record<string, unknown>; faturaData: Record<string, unknown>
}

const chave = (id: string, ano: number, mes: number) => `${id}-${ano}-${String(mes + 1).padStart(2, '0')}`
const rotuloCat = (c: string, sub?: string) => `${c}${sub?.trim() ? ` · ${sub.trim()}` : ''}`

/** Banco ou carteira: lançamentos e fixas marcadas, por dia. */
export function linhasDaConta(contaId: string, nomeConta: string, ano: number, mes: number, d: DadosParaExportar): LinhaExportada[] {
  const dm = d.extratoData[chave(contaId, ano, mes)] as MesBanco | undefined
  if (!dm) return []
  const totalDias = new Date(ano, mes + 1, 0).getDate()
  const cartaoNomes = new Set(d.contas.filter(c => c.tipo === 'cartao').map(c => c.nome.toLowerCase()))
  const out: (LinhaExportada & { dia: number })[] = []

  for (const [k, lista] of Object.entries(dm.lancamentos ?? {})) {
    const dia = Number(k)
    for (const l of lista ?? []) {
      const cat = l.categoria.toLowerCase()
      const fatura = cartaoNomes.has(cat) || (cat.includes('cart') && (/cr[eé]d/.test(cat) || cat.includes('fatura')))
      const transf = ehTransferencia(l.categoria)
      const rotulo = rotuloCat(l.categoria, l.subCategoria)
      out.push({
        dia, data: new Date(ano, mes, dia), conta: nomeConta, parcela: '',
        descricao: fatura ? `Fatura ${l.categoria}` : transf ? (l.descricao || 'Transferência')
          : (l.descricao && l.descricao !== l.categoria ? l.descricao : rotulo),
        categoria: fatura ? 'Cartão de crédito' : transf ? 'Transferência' : rotulo,
        forma: ROTULO_FORMA[l.formaPagamento ?? ''] ?? '',
        valor: l.tipo === 'entrada' ? l.valor : -l.valor,
        status: 'Lançado', soma: true,
      })
    }
  }

  for (const [id, marcada] of Object.entries(dm.fixasConsolidadas ?? {})) {
    if (!marcada) continue
    const override = dm.fixasValorOverride?.[id]
    if (id.startsWith('cartao-')) {
      const cartao = d.contas.find(c => c.id === id.slice(7))
      const valor = override !== undefined && override > 0 ? override : totalFatura(id.slice(7), ano, mes, d.contas, d.faturaData as never)
      const dia = Math.min(dm.fixasMovidas?.[id] ?? cartao?.diaVencimento ?? 1, totalDias)
      out.push({ dia, data: new Date(ano, mes, dia), conta: nomeConta, parcela: '',
        descricao: `Fatura ${cartao?.nome ?? 'do cartão'}`, categoria: 'Cartão de crédito',
        forma: ROTULO_FORMA[dm.fixasPagOverride?.[id] ?? cartao?.formaPagamentoFatura ?? ''] ?? '',
        valor: -valor, status: 'Paga', soma: true })
      continue
    }
    const cat = d.categorias.find(c => c.id === id)
    if (!cat) continue
    const valor = valorFixaNoMes(cat, d.planos[ano], mes, d.categorias, override)
    if (valor <= 0) continue
    const dia = Math.min(diaEfetivoFixa({ id, diaVencimento: cat.diaVencimento ?? 1 }, dm.fixasMovidas,
      ehAutomaticoCategoria(d.categorias, cat.nome), mes, ano, totalDias), totalDias)
    out.push({ dia, data: new Date(ano, mes, dia), conta: nomeConta, parcela: '',
      descricao: rotuloCat(cat.nome, cat.descricao), categoria: rotuloCat(cat.nome, cat.descricao),
      forma: ROTULO_FORMA[dm.fixasPagOverride?.[id] ?? cat.formaPagamento ?? ''] ?? '',
      valor: cat.tipo === 'entrada' ? valor : -valor,
      status: cat.tipo === 'entrada' ? 'Recebida' : 'Paga', soma: true })
  }
  return out.sort((a, b) => a.dia - b.dia).map(({ dia: _d, ...l }) => l)
}

/** Cartão: as compras da fatura que vence no mês (a regra de `totalFatura`). */
export function linhasDoCartao(cartao: Conta, anoVenc: number, mesVenc: number, d: DadosParaExportar): LinhaExportada[] {
  const offset = (cartao.diaVencimento ?? 1) < (cartao.diaFechamento ?? 1) ? 1 : 0
  let mesCompra = mesVenc - offset, anoCompra = anoVenc
  if (mesCompra < 0) { mesCompra += 12; anoCompra-- }
  const dm = d.faturaData[chave(cartao.id, anoCompra, mesCompra)] as MesFatura | undefined
  if (!dm) return []
  const out: (LinhaExportada & { ord: number })[] = []
  for (const [k, lista] of Object.entries(dm.lancamentos ?? {})) {
    const dia = Number(k)
    for (const l of lista ?? []) {
      const dd = l.diaCompra ?? dia, m = l.mesCompra ?? mesCompra, a = l.anoCompra ?? anoCompra
      const programada = ehFixaProgramada(l, dm.conferidos)
      // Na fatura o sinal é invertido: compra é 'entrada' (soma na fatura) e
      // 'saida' é estorno. Na planilha, o que sai é negativo, como no banco.
      const estorno = l.tipo === 'saida'
      const rotulo = rotuloCat(l.categoria, l.subCategoria)
      out.push({
        data: new Date(a, m, dd), conta: cartao.nome, descricao: l.descricao || rotulo, categoria: rotulo,
        forma: estorno ? 'Estorno' : 'Crédito',
        parcela: l.parcelas && l.parcelas > 1 ? `${l.parcelaAtual ?? 1} de ${l.parcelas}` : '',
        valor: estorno ? l.valor : -l.valor,
        status: programada ? 'Fixa programada · ainda não soma' : dm.conferidos?.[l.id] === true ? 'Conferida' : 'Não conferida',
        soma: !programada, ord: a * 10000 + m * 100 + dd,
      })
    }
  }
  return out.sort((x, y) => x.ord - y.ord).map(({ ord: _o, ...l }) => l)
}

/** O que a pessoa escolheu: uma conta, um cartão, o dinheiro, ou tudo. */
export function linhasDoMes(escolha: string, ano: number, mes: number, d: DadosParaExportar): LinhaExportada[] {
  const bancos = d.contas.filter(c => c.tipo !== 'cartao')
  const cartoes = d.contas.filter(c => c.tipo === 'cartao')
  const nomeBanco = (c: Conta) => `${c.banco || c.nome}${c.apelido ? ` · ${c.apelido}` : ''}`
  if (escolha === 'dinheiro') return linhasDaConta('dinheiro', 'Dinheiro', ano, mes, d)
  const banco = bancos.find(c => c.id === escolha)
  if (banco) return linhasDaConta(banco.id, nomeBanco(banco), ano, mes, d)
  const cartao = cartoes.find(c => c.id === escolha)
  if (cartao) return linhasDoCartao(cartao, ano, mes, d)
  return [
    ...bancos.flatMap(c => linhasDaConta(c.id, nomeBanco(c), ano, mes, d)),
    ...linhasDaConta('dinheiro', 'Dinheiro', ano, mes, d),
    ...cartoes.flatMap(c => linhasDoCartao(c, ano, mes, d)),
  ]
}

export const CABECALHO_LANCAMENTOS = ['Data', 'Conta', 'Descrição', 'Categoria', 'Forma', 'Parcela', 'Valor', 'Status']

export function abaDosLancamentos(titulo: string, ano: number, mes: number, linhas: LinhaExportada[]): Aba {
  const somam = linhas.filter(l => l.soma)
  const entradas = somam.filter(l => l.valor > 0).reduce((s, l) => s + l.valor, 0)
  const saidas = somam.filter(l => l.valor < 0).reduce((s, l) => s + l.valor, 0)
  const neg = (v: string): Celula => ({ v, negrito: true })
  const moeda = (v: number, negrito = false): Celula => ({ v, f: 'moeda', negrito })
  // Totais em fórmula (02/12/2026): mexeu num valor, o total acompanha. A fixa
  // programada no cartão não soma, como no "Lançado no Compass".
  const ini = 5, fim = 4 + linhas.length
  const somaSe = (sinal: '>0' | '<0', v: number): Celula => linhas.length
    ? { v, f: 'moeda', negrito: true, formula: `SUMIFS(G${ini}:G${fim},G${ini}:G${fim},"${sinal}",H${ini}:H${fim},"<>Fixa programada*")` }
    : moeda(v, true)
  const linhaE = fim + 2
  return {
    nome: `${MESES[mes]} ${ano}`,
    linhas: [
      [neg(`${titulo} · ${MESES[mes]} de ${ano}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}. Fixas só quando marcadas; no cartão, a fatura que vence no mês.`],
      [],
      CABECALHO_LANCAMENTOS.map(v => ({ v, cabecalho: true })),
      ...linhas.map(l => [{ v: l.data, f: 'data' }, l.conta, l.descricao, l.categoria, l.forma, l.parcela, moeda(l.valor), l.status] as Celula[]),
      [],
      [null, null, null, null, null, neg('Entradas'), somaSe('>0', entradas)],
      [null, null, null, null, null, neg('Saídas'), somaSe('<0', saidas)],
      [null, null, null, null, null, neg('Resultado'), { v: entradas + saidas, f: 'moeda', negrito: true, formula: `G${linhaE}+G${linhaE + 1}` }],
    ],
    larguras: [12, 22, 38, 30, 18, 10, 16, 30],
    prenderLinhas: 4,
  }
}

export function csvDosLancamentos(linhas: LinhaExportada[]): (string | number | Date)[][] {
  return [CABECALHO_LANCAMENTOS,
    ...linhas.map(l => [l.data, l.conta, l.descricao, l.categoria, l.forma, l.parcela, l.valor, l.status])]
}
