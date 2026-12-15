import type { Aba, Celula } from './planilhaXlsx'
import { letraDaColuna } from './planilhaXlsx'
import type { Categoria } from '../context/AppContext'
import type { AnoData, Cat, Saldos } from '../components/planejamento/types'
import { SEM_GRUPO, nomeExibicao } from '../components/planejamento/types'
import { cadastroDaLinha } from '../components/acompanhamento/evolucaoCalcs'

/**
 * O Planejamento do ano em planilha (14/12/2026, pedido do Guilherme: "sobre
 * o exportar dados, adicionar exportar planejamento anual").
 *
 * Nenhum número novo: as linhas são as categorias da tela do Planejamento
 * (`dadosPrevistoDoAno`, com as variantes já somadas na mãe) e o pé é o
 * `calcSaldos` da mesma tela (`previstoDoAno`). Receitas, despesas fixas,
 * despesas variáveis, os saldos de cada mês e a meta de economia ("Quanto
 * quero guardar"). Linha sem valor nenhum no ano fica de fora.
 *
 * Totais de grupo, de tipo, do ano e os saldos são FÓRMULAS (a regra do
 * Planejado × Realizado, 02/12): quem mexer num valor vê tudo recalcular.
 */

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const MESES_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

const cab = (v: string): Celula => ({ v, cabecalho: true })
const moeda = (v: number, negr = false): Celula => ({ v, f: 'moeda', negrito: negr })
const negrito = (v: string): Celula => ({ v, negrito: true })
const fx = (formula: string, v: number | string, negr = false): Celula => ({ v, f: 'moeda', negrito: negr, formula })
const soma = (v: number[]) => v.reduce((s, x) => s + x, 0)

/** Grupo, Categoria, Tipo; depois os 12 meses e o total do ano. */
const FIXAS = 3
const colMes = (i: number) => letraDaColuna(FIXAS + i)
const COL_TIPO = 'C'
/** Primeira linha do corpo: título, nota, linha em branco e o cabeçalho. */
const LINHA_INICIAL = 5

export type LinhaDoPlano = { lado: 'entrada' | 'saida'; grupo: string; categoria: string; fixa: boolean | null; v: number[] }

const temValor = (v: number[]) => v.some(x => Math.abs(x) > 0.004)
const nomeDoGrupo = (g: string) => g === SEM_GRUPO ? 'Outras' : g

function cadastroDe(c: Cat, categorias: Categoria[]): Categoria | undefined {
  return (c.id ? categorias.find(x => x.id === c.id) : undefined) ?? cadastroDaLinha(c, categorias)
}

/** As linhas do plano, na ordem da tela: grupos em ordem alfabética, "Outras" no fim. */
export function linhasDoPlano(dados: AnoData, categorias: Categoria[]): LinhaDoPlano[] {
  const out: LinhaDoPlano[] = []
  for (const lado of ['entrada', 'saida'] as const) {
    const cats = (lado === 'entrada' ? dados.entradas : dados.saidas).filter(c => temValor(c.v))
    const linhas = cats.map(c => {
      const cad = cadastroDe(c, categorias)
      return { lado, grupo: c.grupo ?? cad?.grupo ?? SEM_GRUPO, categoria: nomeExibicao(c), fixa: cad ? !!cad.fixa : null,
        v: Array.from({ length: 12 }, (_, i) => c.v[i] ?? 0) }
    })
    linhas.sort((a, b) => (a.grupo === b.grupo ? 0 : a.grupo === SEM_GRUPO ? 1 : b.grupo === SEM_GRUPO ? -1 : a.grupo.localeCompare(b.grupo, 'pt-BR'))
      || a.categoria.localeCompare(b.categoria, 'pt-BR'))
    out.push(...linhas)
  }
  return out
}

export type ResumoDoPlano = { saldos: Saldos; metas: number[] }

/** Uma aba só: receitas, despesas e, embaixo, os saldos e a meta de cada mês. */
export function abaDoPlanejamento(ano: number, dados: AnoData, categorias: Categoria[], resumo: ResumoDoPlano): Aba {
  const linhas = linhasDoPlano(dados, categorias)
  const corpo: Celula[][] = []
  const linhaAtual = () => LINHA_INICIAL + corpo.length

  /** Os 12 meses e o total do ano de uma linha; `ref` monta a fórmula do mês. */
  const meses = (row: number, v: number[], negr = false, ref?: (col: string) => string): Celula[] => [
    ...v.map((x, i) => ref ? fx(ref(colMes(i)), x, negr) : moeda(x, negr)),
    fx(`SUM(${colMes(0)}${row}:${colMes(11)}${row})`, soma(v), true),
  ]

  /** Um lado (receitas ou despesas), com o total de cada grupo. Devolve a linha do total do lado. */
  const lado = (qual: 'entrada' | 'saida'): { total: number } => {
    const doLado = linhas.filter(l => l.lado === qual)
    corpo.push([negrito(qual === 'entrada' ? 'RECEITAS' : 'DESPESAS')])
    const totais: number[] = []
    for (const g of [...new Set(doLado.map(l => l.grupo))]) {
      const doGrupo = doLado.filter(l => l.grupo === g)
      const primeira = linhaAtual()
      for (const l of doGrupo) {
        corpo.push([nomeDoGrupo(g), l.categoria, l.fixa === null ? '' : l.fixa ? 'Fixa' : 'Variável', ...meses(linhaAtual(), l.v)])
      }
      const ultima = linhaAtual() - 1
      totais.push(linhaAtual())
      const vg = Array.from({ length: 12 }, (_, i) => soma(doGrupo.map(l => l.v[i])))
      corpo.push([negrito(`Total ${nomeDoGrupo(g)}`), null, null, ...meses(linhaAtual(), vg, true, col => `SUM(${col}${primeira}:${col}${ultima})`)])
    }
    const vt = Array.from({ length: 12 }, (_, i) => soma(doLado.map(l => l.v[i])))
    const total = linhaAtual()
    corpo.push([negrito(`Total de ${qual === 'entrada' ? 'receitas' : 'despesas'}`), null, null,
      ...meses(total, vt, true, col => totais.length ? `SUM(${totais.map(r => `${col}${r}`).join(',')})` : '0')])
    return { total }
  }

  const rec = lado('entrada')
  const primeiraDesp = linhaAtual() + 2 // depois da linha em branco e do rótulo DESPESAS
  corpo.push([])
  const desp = lado('saida')
  const ultimaDesp = desp.total - 1

  // Despesas fixas e variáveis: SOMASE pela coluna Tipo, nas linhas de categoria.
  const porTipo = (tipo: 'Fixa' | 'Variável', rotulo: string) => {
    const v = Array.from({ length: 12 }, (_, i) => soma(linhas.filter(l => l.lado === 'saida' && (tipo === 'Fixa' ? l.fixa === true : l.fixa !== true)).map(l => l.v[i])))
    const faixa = (col: string) => `${col}${primeiraDesp}:${col}${ultimaDesp}`
    const formula = (col: string) => tipo === 'Fixa'
      ? `SUMIF(${faixa(COL_TIPO)},"Fixa",${faixa(col)})`
      // Variável = total das despesas − fixas (categoria sem cadastro conta como variável, como no Radar).
      : `${col}${desp.total}-SUMIF(${faixa(COL_TIPO)},"Fixa",${faixa(col)})`
    corpo.push([rotulo, null, null, ...meses(linhaAtual(), v, false, formula)])
  }
  porTipo('Fixa', 'Despesas fixas')
  porTipo('Variável', 'Despesas variáveis')
  corpo.push([])

  // O pé do Planejamento: saldo inicial + receitas − despesas = saldo final.
  const { saldos, metas } = resumo
  corpo.push([negrito('RESUMO DE CADA MÊS')])
  const rSI = linhaAtual()
  corpo.push([negrito('Saldo inicial'), null, null,
    ...saldos.saldoInicial.map((x, i) => (i === 0 || saldos.inicialReal[i])
      ? moeda(x, true)
      : fx(`${colMes(i - 1)}${rSI + 4}`, x, true)), ''])
  corpo.push(['Receitas', null, null, ...meses(linhaAtual(), saldos.totalEntradas, false, col => `${col}${rec.total}`)])
  corpo.push(['Despesas', null, null, ...meses(linhaAtual(), saldos.totalSaidas, false, col => `${col}${desp.total}`)])
  const vRes = saldos.totalEntradas.map((e, i) => e - saldos.totalSaidas[i])
  corpo.push([negrito('Resultado (receitas − despesas)'), null, null, ...meses(linhaAtual(), vRes, true, col => `${col}${rSI + 1}-${col}${rSI + 2}`)])
  corpo.push([negrito('Saldo final'), null, null,
    ...saldos.saldoFinal.map((x, i) => fx(`${colMes(i)}${rSI}+${colMes(i)}${rSI + 3}`, x, true)), ''])
  corpo.push([])
  const rMeta = linhaAtual()
  corpo.push(['Quanto quero guardar (meta de economia)', null, null, ...meses(rMeta, metas)])
  corpo.push(['Falta para a meta', null, null,
    ...metas.map((m, i) => fx(`IF(${colMes(i)}${rMeta}=0,"",MAX(0,${colMes(i)}${rMeta}-${colMes(i)}${rSI + 3}))`,
      m > 0 ? Math.max(0, m - vRes[i]) : '')), ''])

  return {
    nome: `Planejamento ${ano}`,
    linhas: [
      [negrito(`Planejamento ${ano}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}. Os mesmos números da tela do Planejamento. Os meses que já fecharam abrem com o saldo real.`],
      [],
      [cab('Grupo'), cab('Categoria'), cab('Tipo'), ...MESES.map(cab), cab(`Total ${ano}`)],
      ...corpo,
    ],
    larguras: [26, 34, 10, ...MESES.map(() => 14), 16],
    prenderLinhas: 4,
    prenderColunas: 2,
  }
}

/** Em CSV: uma linha por categoria, com os 12 meses e o total do ano. Sem os saldos. */
export function csvDoPlanejamento(dados: AnoData, categorias: Categoria[]): (string | number)[][] {
  const out: (string | number)[][] = [['Tipo', 'Grupo', 'Categoria', 'Fixa ou variável', ...MESES_FULL, 'Total do ano']]
  for (const l of linhasDoPlano(dados, categorias)) {
    out.push([l.lado === 'entrada' ? 'Receita' : 'Despesa', nomeDoGrupo(l.grupo), l.categoria,
      l.fixa === null ? '' : l.fixa ? 'Fixa' : 'Variável', ...l.v, soma(l.v)])
  }
  return out
}
