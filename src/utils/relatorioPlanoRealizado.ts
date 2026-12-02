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
/** Utilização do plano, Realizado ÷ Planejado. Sem planejado, vazio: não há o que dividir. */
const pct = (real: number, prev: number, negr = false): Celula => Math.abs(prev) < 0.005 ? null : { v: real / prev, f: 'pct', negrito: negr }

export type MesDoRelatorio = { mes: number; saida: LinhaDoMes[]; entrada: LinhaDoMes[] }

export function mesesDoRelatorio(p: {
  ano: number; ateMes: number
  extratoData: Record<string, DadosMes>; faturaData: Record<string, unknown>
  contas: Conta[]; categorias: Categoria[]; planos: Record<number, PlanoAnoData>
}): MesDoRelatorio[] {
  const planoAno = p.planos[p.ano]
  const cartaoNomes = nomesDeCartao(p.contas)
  const out: MesDoRelatorio[] = []
  for (let mes = 0; mes <= p.ateMes; mes++) {
    const { saidasMap, entradasMap } = construirRealizadoMes({
      ano: p.ano, mes, extratoData: p.extratoData, faturaData: p.faturaData,
      contas: p.contas, categorias: p.categorias, planoAno,
    })
    const naoOcorre = idsQueNaoOcorrem(p.extratoData, p.contas, p.categorias, p.ano, mes)
    const t = totaisDoMes({ mes, planoAno, categorias: p.categorias, cartaoNomes, entradasMap, saidasMap, naoOcorre })
    out.push({ mes, saida: t.saida.linhas, entrada: t.entrada.linhas })
  }
  return out
}

type LinhaDoRelatorio = { grupo: string; nome: string; descricao: string; fixa: boolean | null; prev: number[]; real: number[] }

/** Uma linha por categoria (nome + variante), com o grupo do mês mais recente. */
function porCategoria(meses: MesDoRelatorio[], lado: 'saida' | 'entrada', categorias: Categoria[]): LinhaDoRelatorio[] {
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

function abaDoLado(meses: MesDoRelatorio[], lado: 'saida' | 'entrada', ano: number, categorias: Categoria[]): Aba {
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

  const valores = (prev: number[], real: number[], negr = false): Celula[] => {
    const cel: Celula[] = []
    for (let i = 0; i < n; i++) cel.push(moeda(prev[i], negr), moeda(real[i], negr), pct(real[i], prev[i], negr), moeda(prev[i] - real[i], negr))
    if (n > 1) cel.push(moeda(soma(prev), true), moeda(soma(real), true), pct(soma(real), soma(prev), true), moeda(soma(prev) - soma(real), true))
    return cel
  }

  const corpo: Celula[][] = []
  const grupos = [...new Set(linhas.map(l => l.grupo))]
  for (const g of grupos) {
    const doGrupo = linhas.filter(l => l.grupo === g)
    for (const l of doGrupo) {
      corpo.push([nomeDoGrupo(l.grupo), l.descricao ? `${l.nome} · ${l.descricao}` : l.nome,
        l.fixa === null ? '' : l.fixa ? 'Fixa' : 'Variável', ...valores(l.prev, l.real)])
    }
    const prevG = Array.from({ length: n }, (_, i) => soma(doGrupo.map(l => l.prev[i])))
    const realG = Array.from({ length: n }, (_, i) => soma(doGrupo.map(l => l.real[i])))
    corpo.push([negrito(`Total ${nomeDoGrupo(g)}`), null, null, ...valores(prevG, realG, true)])
    corpo.push([])
  }
  const prevT = Array.from({ length: n }, (_, i) => soma(linhas.map(l => l.prev[i])))
  const realT = Array.from({ length: n }, (_, i) => soma(linhas.map(l => l.real[i])))
  corpo.push([negrito(`Total de ${titulo.toLowerCase()}`), null, null, ...valores(prevT, realT, true)])

  return {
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
  }
}

function abaResumo(meses: MesDoRelatorio[], ano: number): Aba {
  const tot = (ls: LinhaDoMes[], k: 'prev' | 'real') => soma(ls.map(l => l[k]))
  const corpo: Celula[][] = meses.map(m => {
    const rp = tot(m.entrada, 'prev'), rr = tot(m.entrada, 'real'), dp = tot(m.saida, 'prev'), dr = tot(m.saida, 'real')
    return [MESES[m.mes], moeda(rp), moeda(rr), pct(rr, rp), moeda(dp), moeda(dr), pct(dr, dp), moeda(rp - dp), moeda(rr - dr)]
  })
  const s = (lado: 'entrada' | 'saida', k: 'prev' | 'real') => soma(meses.map(m => tot(m[lado], k)))
  const rp = s('entrada', 'prev'), rr = s('entrada', 'real'), dp = s('saida', 'prev'), dr = s('saida', 'real')
  return {
    nome: 'Resumo',
    linhas: [
      [negrito(`Planejado × Realizado · ${ano}`)],
      [`Exportado do Compass One em ${new Date().toLocaleDateString('pt-BR')}. Os mesmos números do Radar.`],
      [],
      [cab('Mês'), cab('Receitas'), cab(''), cab(''), cab('Despesas'), cab(''), cab(''), cab('Resultado (receitas − despesas)'), cab('')],
      [cab(''), cab('Planejado'), cab('Realizado'), cab('% do plano'), cab('Planejado'), cab('Realizado'), cab('% do plano'), cab('Planejado'), cab('Realizado')],
      ...corpo,
      [negrito('Total'), moeda(rp, true), moeda(rr, true), pct(rr, rp, true), moeda(dp, true), moeda(dr, true), pct(dr, dp, true), moeda(rp - dp, true), moeda(rr - dr, true)],
    ],
    larguras: [14, 15, 15, 11, 15, 15, 11, 16, 16],
    prenderLinhas: 5,
    prenderColunas: 1,
    mesclar: ['A4:A5', 'B4:D4', 'E4:G4', 'H4:I4'],
  }
}

export function relatorioPlanoRealizado(meses: MesDoRelatorio[], ano: number, categorias: Categoria[]): Aba[] {
  return [abaResumo(meses, ano), abaDoLado(meses, 'saida', ano, categorias), abaDoLado(meses, 'entrada', ano, categorias)]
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
