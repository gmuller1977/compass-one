import type { Categoria, Conta, DadosMes, PlanoAnoData } from '../context/AppContext'
import { mesDoRadar, porCategoria, type LinhaDoRelatorio } from './relatorioPlanoRealizado'
import { primeiroMesComRegistro } from './evolucaoSaldo'

/**
 * Histórico: os meses que já fecharam, categoria por categoria (09/12/2026,
 * pedido do Guilherme: "o Planejamento mostra o futuro, o Radar o presente,
 * falta algo que mostre o passado por categoria").
 *
 * Nenhum número novo: cada mês é a passagem do Radar (`mesDoRadar`, a mesma
 * da planilha Planejado × Realizado), então o Realizado é só o que saiu ou
 * entrou: a fixa não paga não conta, a fixa programada no cartão só depois
 * da bolinha, a compra lançada no cartão conta sem bolinha, o gasto sem plano
 * fica na linha dele e a fixa "não vai ocorrer" sai do planejado do mês.
 *
 * Só meses FECHADOS: o mês de hoje é assunto do Radar. A lista começa no
 * primeiro mês com registro (antes dele seriam zeros que leem "não gastei"
 * quando a verdade é "não havia app").
 */

export type MesRef = { ano: number; mes: number }

export type DadosDoHistorico = {
  extratoData: Record<string, DadosMes>; faturaData: Record<string, unknown>
  contas: Conta[]; categorias: Categoria[]; planos: Record<number, PlanoAnoData>
}

/** Todos os meses fechados, do primeiro com registro até o mês passado. */
export function mesesFechados(extratoData: Record<string, DadosMes>, hoje: Date = new Date()): MesRef[] {
  const primeiro = primeiroMesComRegistro(extratoData)
  if (primeiro === null) return []
  const out: MesRef[] = []
  let ano = Math.floor(primeiro / 100), mes = primeiro % 100
  const fim = hoje.getFullYear() * 12 + hoje.getMonth() // exclusivo: o mês de hoje fica no Radar
  while (ano * 12 + mes < fim) {
    out.push({ ano, mes })
    mes++; if (mes > 11) { mes = 0; ano++ }
  }
  return out
}

export type GrupoDoHistorico = {
  grupo: string
  nome: string
  prev: number[]
  real: number[]
  linhas: LinhaDoRelatorio[]
}

const SEM_GRUPO = '__sem_grupo__'

/**
 * Despesas ou receitas dos meses pedidos, por grupo, com as categorias dentro.
 * As colunas seguem a ordem de `meses`. O grupo é a soma das categorias dele.
 */
export function historicoPorCategoria(
  dados: DadosDoHistorico, meses: MesRef[],
): { saida: GrupoDoHistorico[]; entrada: GrupoDoHistorico[] } {
  const porMes = meses.map(m => mesDoRadar({ ...dados, ano: m.ano, mes: m.mes }))
  const agrupar = (lado: 'saida' | 'entrada'): GrupoDoHistorico[] => {
    const linhas = porCategoria(porMes, lado, dados.categorias)
    const grupos: GrupoDoHistorico[] = []
    for (const l of linhas) {
      let g = grupos.find(x => x.grupo === l.grupo)
      if (!g) {
        g = { grupo: l.grupo, nome: l.grupo === SEM_GRUPO ? 'Outras' : l.grupo,
          prev: Array(meses.length).fill(0), real: Array(meses.length).fill(0), linhas: [] }
        grupos.push(g)
      }
      g.linhas.push(l)
      l.prev.forEach((v, i) => { g.prev[i] += v })
      l.real.forEach((v, i) => { g.real[i] += v })
    }
    return grupos
  }
  return { saida: agrupar('saida'), entrada: agrupar('entrada') }
}

export const somaDe = (v: number[]) => v.reduce((s, x) => s + x, 0)
/** Média dos meses mostrados, com os zeros contados. */
export const mediaDe = (v: number[]) => (v.length ? somaDe(v) / v.length : 0)
