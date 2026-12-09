import type { Aba, Celula } from './planilhaXlsx'
import { letraDaColuna } from './planilhaXlsx'
import type { Categoria, Conta, DadosMes, PlanoAnoData } from '../context/AppContext'
import { construirRealizadoMes } from './realizadoMes'
import { cadastroDaLinha, catKey, nomesDeCartao, totaisDoMes, type LinhaDoMes } from '../components/acompanhamento/evolucaoCalcs'
import { idsQueNaoOcorrem } from './fixasDoMes'

/**
 * Planejado × Realizado do Radar, por categoria e mês a mês, em planilha
 * (02/12/2026, pedido do Guilherme).
 *
 * Nenhum número novo: cada mês é a MESMA passagem do Radar e da Início
 * (`construirRealizadoMes` + `totaisDoMes`, com as fixas "não vai ocorrer"),
 * então o Realizado é só o que saiu (a fixa não paga não conta, a programada
 * no cartão só depois da bolinha), o gasto sem plano aparece na linha dele, e
 * a fixa "não vai ocorrer" sai do planejado do mês.
 *
 * Os meses vão de janeiro até o mês aberto no Radar, no ano dele.
 */

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const SEM_GRUPO = '__sem_grupo__'

const cab = (v: string): Celula => ({ v, cabecalho: true })
const moeda = (v: number, negrito = false): Celula => ({ v, f: 'moeda', negrito })
const negrito = (v: string): Celula => ({ v, negrito: true })

export type MesDoRelatorio = { mes: number; saida: LinhaDoMes[]; entrada: LinhaDoMes[] }

type DadosDoRadar = {
  extratoData: Record<string, DadosMes>; faturaData: Record<string, unknown>
  contas: Conta[]; categorias: Categoria[]; planos: Record<number, PlanoAnoData>
}

/**
 * As linhas de UM mês, pela passagem do Radar. É a mesma para a planilha e
 * para a tela Histórico (09/12/2026), que atravessa a virada do ano.
 */
export function mesDoRadar(p: DadosDoRadar & { ano: number; mes: number }): { saida: LinhaDoMes[]; entrada: LinhaDoMes[] } {
  const planoAno = p.planos[p.ano]
  const { saidasMap, entradasMap } = construirRealizadoMes({
    ano: p.ano, mes: p.mes, extratoData: p.extratoData, faturaData: p.faturaData,
    contas: p.contas, categorias: p.categorias, planoAno,
  })
  const naoOcorre = idsQueNaoOcorrem(p.extratoData, p.contas, p.categorias, p.ano, p.mes)
  const t = totaisDoMes({ mes: p.mes, planoAno, categorias: p.categorias, cartaoNomes: nomesDeCartao(p.contas), entradasMap, saidasMap, naoOcorre })
  return { saida: t.saida.linhas, entrada: t.entrada.linhas }
}

export function mesesDoRelatorio(p: DadosDoRadar & { ano: number; ateMes: number }): MesDoRelatorio[] {
  const out: MesDoRelatorio[] = []
  for (let mes = 0; mes <= p.ateMes; mes++) out.push({ mes, ...mesDoRadar({ ...p, mes }) })
  return out
}

export type LinhaDoRelatorio = { grupo: string; nome: string; descricao: string; fixa: boolean | null; prev: number[]; real: number[] }

/** Uma linha por categoria (nome + variante), com o grupo do mês mais recente. */
export function porCategoria(meses: { saida: LinhaDoMes[]; entrada: LinhaDoMes[] }[], lado: 'saida' | 'entrada', categorias: Categoria[]): LinhaDoRelatorio[] {
  const n = meses.length
  const mapa = new Map<string, LinhaDoRelatorio>()
  const ordemGrupo: string[] = []
  meses.forEach((m, i) => {
    for (const l of m[lado]) {
      const k = catKey(l.nome, l.descricao)
      let r = mapa.get(k)
      if (!r) {
        const cad = cadastroDaLinha(l, categorias)
        r = { grupo: l.grupo, nome: l.nome, descricao: l.descricao, fixa: cad ? !!cad.fixa : null,
          prev: Array(n).fill(0), real: Array(n).fill(0) }
        mapa.set(k, r)
      }
      r.grupo = l.grupo
      r.prev[i] += l.prev
      r.real[i] += l.real
      if (!ordemGrupo.includes(l.grupo)) ordemGrupo.push(l.grupo)
    }
  })
  const vivas = [...mapa.values()].filter(r => r.prev.some(v => Math.abs(v) > 0.004) || r.real.some(v => Math.abs(v) > 0.004))
  const posGrupo = (g: string) => g === SEM_GRUPO ? Infinity : ordemGrupo.indexOf(g)
  return vivas.sort((a, b) => (posGrupo(a.grupo) - posGrupo(b.grupo))
    || a.nome.localeCompare(b.nome, 'pt-BR') || a.descricao.localeCompare(b.descricao, 'pt-BR'))
}

const nomeDoGrupo = (g: string) => g === SEM_GRUPO ? 'Outras' : g
const soma = (v: number[]) => v.reduce((s, x) => s + x, 0)

/**
 * Célula com fórmula (02/12/2026, pedido do Guilherme): % do plano, saldo e
 * totais são fórmulas do Excel, para a planilha recalcular se a pessoa mexer
 * num valor. `v` é o resultado já calculado, para quem abre sem recalcular.
 */
const fx = (formula: string, v: number | null, f: 'moeda' | 'pct', negr = false): Celula =>
  ({ v: v === null ? '' : v, f, negrito: negr, formula })
const pctFx = (p: string, r: string, real: number, prev: number, negr = false): Celula =>
  fx(`IF(${p}=0,"",${r}/${p})`, Math.abs(prev) < 0.005 ? null : real / prev, 'pct', negr)

/** Primeira linha do corpo, depois do título, da nota, da linha em branco e dos dois cabeçalhos. */
const LINHA_INICIAL = 6

function abaDoLado(meses: MesDoRelatorio[], lado: 'saida' | 'entrada', ano: number, categorias: Categoria[]): { aba: Aba; linhaTotal: number } {
  const titulo = lado === 'saida' ? 'Despesas' : 'Receitas'
  // Despesa: o que sobrou do plano (negativo = passou). Receita: o que falta
  // receber (negativo = recebeu a mais). A mesma conta, Planejado − Realizado.
  const rotuloDif = lado === 'saida' ? 'Saldo do plano' : 'A receber'
  const linhas = porCategoria(meses, lado, categorias)
  const n = meses.length
  const FIXAS = 3 // Grupo, Categoria, Tipo

  const topo: Celula[] = [cab('Grupo'), cab('Categoria'), cab('Tipo')]
  const sub: Celula[] = [cab(''), cab(''), cab('')]
  const mesclar = ['A4:A5', 'B4:B5', 'C4:C5']
  const blocos = [...meses.map(m => MESES[m.mes]), n > 1 ? `Total ${MESES[meses[0].mes].slice(0, 3).toLowerCase()}–${MESES[meses[n - 1].mes].slice(0, 3).toLowerCase()}` : null]
    .filter((b): b is string => !!b)
  blocos.forEach((b, i) => {
    const c0 = FIXAS + i * 4
    topo.push(cab(b), cab(''), cab(''), cab(''))
    sub.push(cab('Planejado'), cab('Realizado'), cab('% do plano'), cab(rotuloDif))
    mesclar.push(`${letraDaColuna(c0)}4:${letraDaColuna(c0 + 3)}4`)
  })
  const colP = (i: number) => letraDaColuna(FIXAS + i * 4)
  const colR = (i: number) => letraDaColuna(FIXAS + i * 4 + 1)

  /**
   * Os quatro números de cada mês e do total. `refs` diz de onde vêm o
   * planejado e o realizado do mês (ex.: a soma das categorias do grupo);
   * sem ele, são os valores gravados da categoria.
   */
  const valores = (row: number, prev: number[], real: number[], negr = false, refs?: (col: string) => string): Celula[] => {
    const cel: Celula[] = []
    const fim = (i: number) => [`${colP(i)}${row}`, `${colR(i)}${row}`]
    for (let i = 0; i < n; i++) {
      const [p, r] = fim(i)
      cel.push(
        refs ? fx(refs(colP(i)), prev[i], 'moeda', negr) : moeda(prev[i], negr),
        refs ? fx(refs(colR(i)), real[i], 'moeda', negr) : moeda(real[i], negr),
        pctFx(p, r, real[i], prev[i], negr),
        fx(`${p}-${r}`, prev[i] - real[i], 'moeda', negr))
    }
    if (n > 1) {
      const [p, r] = fim(n)
      const todos = (col: (i: number) => string) => `SUM(${meses.map((_, i) => `${col(i)}${row}`).join(',')})`
      cel.push(fx(todos(colP), soma(prev), 'moeda', true), fx(todos(colR), soma(real), 'moeda', true),
        pctFx(p, r, soma(real), soma(prev), true), fx(`${p}-${r}`, soma(prev) - soma(real), 'moeda', true))
    }
    return cel
  }

  const corpo: Celula[][] = []
  const linhaAtual = () => LINHA_INICIAL + corpo.length
  const linhasDeTotal: number[] = []
  const grupos = [...new Set(linhas.map(l => l.grupo))]
  for (const g of grupos) {
    const doGrupo = linhas.filter(l => l.grupo === g)
    const primeira = linhaAtual()
    for (const l of doGrupo) {
      corpo.push([nomeDoGrupo(l.grupo), l.descricao ? `${l.nome} · ${l.descricao}` : l.nome,
        l.fixa === null ? '' : l.fixa ? 'Fixa' : 'Variável', ...valores(linhaAtual(), l.prev, l.real)])
    }
    const ultima = linhaAtual() - 1
    const prevG = Array.from({ length: n }, (_, i) => soma(doGrupo.map(l => l.prev[i])))
    const realG = Array.from({ length: n }, (_, i) => soma(doGrupo.map(l => l.real[i])))
    linhasDeTotal.push(linhaAtual())
    corpo.push([negrito(`Total ${nomeDoGrupo(g)}`), null, null,
      ...valores(linhaAtual(), prevG, realG, true, col => `SUM(${col}${primeira}:${col}${ultima})`)])
    corpo.push([])
  }
  const prevT = Array.from({ length: n }, (_, i) => soma(linhas.map(l => l.prev[i])))
  const realT = Array.from({ length: n }, (_, i) => soma(linhas.map(l => l.real[i])))
  const linhaTotal = linhaAtual()
  corpo.push([negrito(`Total de ${titulo.toLowerCase()}`), null, null,
    ...valores(linhaTotal, prevT, realT, true, col => linhasDeTotal.length ? `SUM(${linhasDeTotal.map(r => `${col}${r}`).join(',')})` : '0')])

  return {
    linhaTotal,
    aba: {
      nome: titulo,
      linhas: [
        [negrito(`${titulo} · Planejado × Realizado · ${ano}`)],
        [lado === 'saida'
          ? '% do plano = Realizado ÷ Planejado (acima de 100%: passou do plano). Saldo do plano = Planejado − Realizado. Realizado é só o que já saiu.'
          : '% do plano = Realizado ÷ Planejado. A receber = Planejado − Realizado (negativo: recebeu a mais). Realizado é só o que já entrou.'],
        [],
        topo, sub,
        ...corpo,
      ],
      larguras: [22, 34, 10, ...blocos.flatMap(() => [14, 14, 11, 15])],
      prenderLinhas: 5,
      prenderColunas: 2,
      mesclar,
    },
  }
}

/** O Resumo lê os totais das abas Despesas e Receitas: mexeu numa categoria, ele acompanha. */
function abaResumo(meses: MesDoRelatorio[], ano: number, totalDesp: number, totalRec: number): Aba {
  const tot = (ls: LinhaDoMes[], k: 'prev' | 'real') => soma(ls.map(l => l[k]))
  const ref = (aba: string, linha: number, col: number) => `'${aba}'!${letraDaColuna(col)}${linha}`
  const corpo: Celula[][] = meses.map((m, i) => {
    const row = LINHA_INICIAL + i
    const rp = tot(m.entrada, 'prev'), rr = tot(m.entrada, 'real'), dp = tot(m.saida, 'prev'), dr = tot(m.saida, 'real')
    const c0 = 3 + i * 4
    return [MESES[m.mes],
      fx(ref('Receitas', totalRec, c0), rp, 'moeda'), fx(ref('Receitas', totalRec, c0 + 1), rr, 'moeda'), pctFx(`B${row}`, `C${row}`, rr, rp),
      fx(ref('Despesas', totalDesp, c0), dp, 'moeda'), fx(ref('Despesas', totalDesp, c0 + 1), dr, 'moeda'), pctFx(`E${row}`, `F${row}`, dr, dp),
      fx(`B${row}-E${row}`, rp - dp, 'moeda'), fx(`C${row}-F${row}`, rr - dr, 'moeda')]
  })
  const s = (lado: 'entrada' | 'saida', k: 'prev' | 'real') => soma(meses.map(m => tot(m[lado], k)))
  const rp = s('entrada', 'prev'), rr = s('entrada', 'real'), dp = s('saida', 'prev'), dr = s('saida', 'real')
  const row = LINHA_INICIAL + meses.length
  const ult = row - 1
  const somaCol = (c: string) => `SUM(${c}${LINHA_INICIAL}:${c}${ult})`
  return {
    nome: 'Resumo',
    linhas: [
      [negrito(`Planejado × Realizado · ${ano}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}. Os mesmos números do Radar.`],
      [],
      [cab('Mês'), cab('Receitas'), cab(''), cab(''), cab('Despesas'), cab(''), cab(''), cab('Resultado (receitas − despesas)'), cab('')],
      [cab(''), cab('Planejado'), cab('Realizado'), cab('% do plano'), cab('Planejado'), cab('Realizado'), cab('% do plano'), cab('Planejado'), cab('Realizado')],
      ...corpo,
      [negrito('Total'), fx(somaCol('B'), rp, 'moeda', true), fx(somaCol('C'), rr, 'moeda', true), pctFx(`B${row}`, `C${row}`, rr, rp, true),
        fx(somaCol('E'), dp, 'moeda', true), fx(somaCol('F'), dr, 'moeda', true), pctFx(`E${row}`, `F${row}`, dr, dp, true),
        fx(`B${row}-E${row}`, rp - dp, 'moeda', true), fx(`C${row}-F${row}`, rr - dr, 'moeda', true)],
    ],
    larguras: [14, 15, 15, 11, 15, 15, 11, 16, 16],
    prenderLinhas: 5,
    prenderColunas: 1,
    mesclar: ['A4:A5', 'B4:D4', 'E4:G4', 'H4:I4'],
  }
}

export function relatorioPlanoRealizado(meses: MesDoRelatorio[], ano: number, categorias: Categoria[]): Aba[] {
  const desp = abaDoLado(meses, 'saida', ano, categorias)
  const rec = abaDoLado(meses, 'entrada', ano, categorias)
  return [abaResumo(meses, ano, desp.linhaTotal, rec.linhaTotal), desp.aba, rec.aba]
}

/** Em CSV não há abas: uma linha por mês e categoria, com o tipo e o grupo. */
export function csvPlanoRealizado(meses: MesDoRelatorio[], categorias: Categoria[]): (string | number)[][] {
  const out: (string | number)[][] = [['Mês', 'Tipo', 'Grupo', 'Categoria', 'Fixa ou variável', 'Planejado', 'Realizado', '% do plano', 'Planejado − Realizado']]
  for (const lado of ['saida', 'entrada'] as const) {
    for (const l of porCategoria(meses, lado, categorias)) {
      meses.forEach((m, i) => {
        if (Math.abs(l.prev[i]) < 0.005 && Math.abs(l.real[i]) < 0.005) return
        out.push([MESES[m.mes], lado === 'saida' ? 'Despesa' : 'Receita', nomeDoGrupo(l.grupo),
          l.descricao ? `${l.nome} · ${l.descricao}` : l.nome, l.fixa === null ? '' : l.fixa ? 'Fixa' : 'Variável',
          l.prev[i], l.real[i], Math.abs(l.prev[i]) < 0.005 ? '' : `${(l.real[i] / l.prev[i] * 100).toFixed(1).replace('.', ',')}%`,
          l.prev[i] - l.real[i]])
      })
    }
  }
  return out
}
