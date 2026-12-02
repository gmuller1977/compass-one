import type { Aba, Celula } from './planilhaXlsx'
import { diaEfetivoFixa } from './diaDaFixa'
import { ehTransferencia } from '../components/acompanhamento/evolucaoCalcs'
import { ehFixaProgramada } from './fixaNoCartao'

/**
 * O extrato do mês na tela, em planilha (02/12/2026, pedido do Guilherme).
 *
 * Banco e Dinheiro: as MESMAS linhas que o extrato desenha (NleExtratoMobile,
 * que é também o do computador) — as fixas do mês no dia delas, com a marca de
 * paga, e os lançamentos. Nenhuma conta nova: o valor da fixa é o digitado ou
 * o do plano, como na linha; o total soma só o que a tela conta no saldo
 * (lançamentos e fixas marcadas).
 *
 * Cartão: as compras da fatura, com a parcela e a bolinha de conferida. A
 * fixa programada (lançada sozinha e ainda sem a bolinha) aparece marcada e
 * fica fora do total, como no "Lançado no Compass".
 */

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

const ROTULO_FORMA: Record<string, string> = {
  debito: 'Débito', automatico: 'Débito automático', credito: 'Crédito', pix: 'Pix',
  transferencia: 'Transferência', dinheiro: 'Dinheiro', boleto: 'Boleto', manual: 'Manual', saque: 'Saque', deposito: 'Depósito',
}

const cab = (v: string): Celula => ({ v, cabecalho: true })
const moeda = (v: number, negrito = false): Celula => ({ v, f: 'moeda', negrito })
const negrito = (v: string): Celula => ({ v, negrito: true })

// ── Banco e dinheiro ──────────────────────────────────────────────────
type FixaDoExtrato = {
  id: string; nome: string; categoria: string; descricao?: string; subtitulo?: string
  valor: number; tipo: 'entrada' | 'saida'; formaPagamento: string; diaVencimento: number
  naoOcorre?: boolean; inativa?: boolean
}
type LancDoExtrato = {
  id: string; tipo: 'entrada' | 'saida'; descricao: string; categoria: string; subCategoria?: string
  valor: number; formaPagamento: string
}
type MesDoExtrato = {
  lancamentos: Record<number, LancDoExtrato[] | undefined>
  fixasConsolidadas?: Record<string, boolean>
  fixasMovidas?: Record<string, number>
  fixasValorOverride?: Record<string, number>
}

export type LinhaExportada = {
  data: Date; descricao: string; categoria: string; forma: string
  /** Com sinal: entrada positiva, saída negativa. */
  valor: number; status: string
  /** Entra no total (lançado, fixa marcada, compra que já soma). */
  conta: boolean
}

export function linhasDoExtrato<F extends FixaDoExtrato>(p: {
  ano: number; mes: number; totalDias: number
  fixas: F[]
  mesDados: MesDoExtrato
  ehAutomatico: (f: F) => boolean
  /** Nomes (minúsculos) dos cartões: a linha da fatura paga pelo banco. */
  cartaoNomes: Set<string>
}): LinhaExportada[] {
  const { ano, mes, totalDias, fixas, mesDados } = p
  const linhas: LinhaExportada[] = []
  for (let dia = 1; dia <= totalDias; dia++) {
    const data = new Date(ano, mes, dia)
    const fs = fixas.filter(f => diaEfetivoFixa(f, mesDados.fixasMovidas, p.ehAutomatico(f), mes, ano, totalDias) === dia)
    for (const f of fs) {
      const fatura = f.id.startsWith('cartao-')
      const paga = mesDados.fixasConsolidadas?.[f.id] === true
      const naoOcorre = !!f.naoOcorre && !paga
      const valor = naoOcorre ? 0 : (mesDados.fixasValorOverride?.[f.id] ?? f.valor)
      const status = naoOcorre ? 'Não vai ocorrer neste mês'
        : paga ? (f.tipo === 'entrada' ? 'Recebida' : 'Paga')
        : f.tipo === 'entrada' ? 'A receber' : 'A pagar'
      linhas.push({
        data,
        descricao: fatura ? `Fatura ${f.categoria}` : (f.descricao ? `${f.nome} · ${f.descricao}` : f.nome),
        categoria: fatura ? 'Cartão de crédito' : f.nome,
        forma: ROTULO_FORMA[f.formaPagamento] ?? '',
        valor: f.tipo === 'entrada' ? valor : -valor,
        status: f.inativa ? `${status} · categoria inativa` : status,
        conta: paga,
      })
    }
    for (const l of mesDados.lancamentos[dia] ?? []) {
      const cat = l.categoria.toLowerCase()
      const fatura = p.cartaoNomes.has(cat) || (cat.includes('cart') && (/cr[eé]d/.test(cat) || cat.includes('fatura')))
      const transf = ehTransferencia(l.categoria)
      const rotulo = `${l.categoria}${l.subCategoria ? ` · ${l.subCategoria}` : ''}`
      linhas.push({
        data,
        descricao: fatura ? `Fatura ${l.categoria}` : transf ? (l.descricao || 'Transferência')
          : (l.descricao && l.descricao !== l.categoria ? l.descricao : rotulo),
        categoria: fatura ? 'Cartão de crédito' : transf ? 'Transferência' : rotulo,
        forma: ROTULO_FORMA[l.formaPagamento] ?? '',
        valor: l.tipo === 'entrada' ? l.valor : -l.valor,
        status: 'Lançado',
        conta: true,
      })
    }
  }
  return linhas
}

export function abaDoExtrato(p: { titulo: string; ano: number; mes: number; linhas: LinhaExportada[] }): Aba {
  const { linhas } = p
  const entradas = linhas.filter(l => l.conta && l.valor > 0).reduce((s, l) => s + l.valor, 0)
  const saidas = linhas.filter(l => l.conta && l.valor < 0).reduce((s, l) => s - l.valor, 0)
  const aRealizar = linhas.filter(l => !l.conta).reduce((s, l) => s + l.valor, 0)
  const corpo: Celula[][] = linhas.map(l => [
    { v: l.data, f: 'data' }, l.descricao, l.categoria, l.forma, moeda(l.valor), l.status,
  ])
  return {
    nome: `${MESES[p.mes]} ${p.ano}`,
    linhas: [
      [negrito(`${p.titulo} · ${MESES[p.mes]} de ${p.ano}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}`],
      [],
      [cab('Data'), cab('Descrição'), cab('Categoria'), cab('Forma'), cab('Valor'), cab('Status')],
      ...corpo,
      [],
      [null, null, null, negrito('Entradas'), moeda(entradas, true), 'lançadas e marcadas'],
      [null, null, null, negrito('Saídas'), moeda(-saidas, true), 'lançadas e marcadas'],
      [null, null, null, negrito('Resultado'), moeda(entradas - saidas, true)],
      ...(Math.abs(aRealizar) > 0.004
        ? [[null, null, null, negrito('Ainda a realizar'), moeda(aRealizar, true), 'fixas a pagar e a receber'] as Celula[]]
        : []),
    ],
    larguras: [12, 40, 30, 18, 16, 28],
    prenderLinhas: 4,
  }
}

// ── Cartão ────────────────────────────────────────────────────────────
type LancDaFatura = {
  id: string; tipo: 'entrada' | 'saida'; descricao: string; categoria: string; subCategoria?: string
  valor: number; parcelas?: number; parcelaAtual?: number
  diaCompra?: number; mesCompra?: number; anoCompra?: number; fixaId?: string
}

export function linhasDaFatura(p: {
  anoCompra: number; mesCompra: number
  mesDados: { lancamentos: Record<number, LancDaFatura[] | undefined>; conferidos?: Record<string, boolean> }
}): (LinhaExportada & { parcela: string })[] {
  const out: (LinhaExportada & { parcela: string; ord: number })[] = []
  for (const [k, lista] of Object.entries(p.mesDados.lancamentos ?? {})) {
    const dia = Number(k)
    for (const l of lista ?? []) {
      const d = l.diaCompra ?? dia, m = l.mesCompra ?? p.mesCompra, a = l.anoCompra ?? p.anoCompra
      const programada = ehFixaProgramada(l, p.mesDados.conferidos)
      const conferida = p.mesDados.conferidos?.[l.id] === true
      const rotulo = `${l.categoria}${l.subCategoria?.trim() ? ` · ${l.subCategoria.trim()}` : ''}`
      // Na fatura o sinal é invertido: compra é 'entrada' (soma na fatura) e
      // 'saida' é estorno, que abate.
      const estorno = l.tipo === 'saida'
      out.push({
        data: new Date(a, m, d),
        descricao: l.descricao || rotulo,
        categoria: rotulo,
        forma: estorno ? 'Estorno' : 'Compra',
        parcela: l.parcelas && l.parcelas > 1 ? `${l.parcelaAtual ?? 1} de ${l.parcelas}` : '',
        valor: estorno ? -l.valor : l.valor,
        status: programada ? 'Fixa programada · ainda não soma' : conferida ? 'Conferida' : 'Não conferida',
        conta: !programada,
        ord: a * 10000 + m * 100 + d,
      })
    }
  }
  // Por data da compra, como na tela (a mais recente no fim, na planilha).
  return out.sort((x, y) => x.ord - y.ord).map(({ ord: _o, ...l }) => l)
}

export function abaDaFatura(p: {
  cartao: string; anoVenc: number; mesVenc: number
  linhas: (LinhaExportada & { parcela: string })[]
}): Aba {
  const total = p.linhas.filter(l => l.conta).reduce((s, l) => s + l.valor, 0)
  const conferido = p.linhas.filter(l => l.conta && l.status === 'Conferida').reduce((s, l) => s + l.valor, 0)
  return {
    nome: `Fatura ${MESES[p.mesVenc]} ${p.anoVenc}`,
    linhas: [
      [negrito(`Fatura ${p.cartao} · vence em ${MESES[p.mesVenc].toLowerCase()} de ${p.anoVenc}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}`],
      [],
      [cab('Data da compra'), cab('Descrição'), cab('Categoria'), cab('Parcela'), cab('Tipo'), cab('Valor'), cab('Status')],
      ...p.linhas.map(l => [{ v: l.data, f: 'data' }, l.descricao, l.categoria, l.parcela, l.forma, moeda(l.valor), l.status] as Celula[]),
      [],
      [null, null, null, null, negrito('Lançado no Compass'), moeda(total, true)],
      [null, null, null, null, negrito('Conferido'), moeda(conferido, true)],
    ],
    larguras: [15, 40, 30, 10, 18, 16, 30],
    prenderLinhas: 4,
  }
}
