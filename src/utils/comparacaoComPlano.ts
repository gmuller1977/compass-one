import type { Deps } from './saldoConta'
import { memoriaDoRadar } from './saldoConta'
import { previsaoDoMes, entradasPrevistasDaMemoria, saidasPrevistasDaMemoria } from './previsaoDoMes'
import { previstoDoAno, type CtxPlano } from '../components/planejamento/previstoDoAno'

/**
 * Resumo × Planejamento, mês a mês (15/12/2026, Guilherme: dez/2027 dava
 * R$ 43.056,14 no Resumo e R$ 29.888,20 no Planejamento; "preciso de uma
 * opção para comparar os números das 2 telas"). Nenhuma conta nova: de um
 * lado `previstoDoAno` (a tela do Planejamento), do outro a passagem do
 * Resumo (`memoriaDoRadar` no mês corrente, `previsaoDoMes` nos seguintes).
 * `nasceu` é quanto a diferença do saldo final mudou NAQUELE mês: onde ela
 * aparece, dá para olhar receitas e despesas dos dois lados.
 */
export type LadoDoMes = { inicial: number; receitas: number; despesas: number; final: number }
export type MesComparado = { ano: number; mes: number; plano: LadoDoMes | null; resumo: LadoDoMes; diferenca: number; nasceu: number }

export function comparacaoComPlano(deps: Deps, ate: { ano: number; mes: number }, hoje = new Date()): MesComparado[] {
  const ctx: CtxPlano = {
    anoCorrente: hoje.getFullYear(), mesAtual: hoje.getMonth(), categorias: deps.categorias, contas: deps.contas,
    faturaData: deps.faturaData, planos: deps.planos as Record<number, unknown>,
    saldoInicialFixo: deps.contas.filter(c => c.tipo === 'corrente' && c.incluirNoSaldoInicial !== false).reduce((t, c) => t + c.saldoInicial, 0),
    depsSaldo: deps,
  }
  const anos = new Map<number, ReturnType<typeof previstoDoAno> | null>()
  const doAno = (a: number) => {
    if (!anos.has(a)) anos.set(a, deps.planos[a] ? previstoDoAno(a, ctx) : null)
    return anos.get(a)!
  }
  const out: MesComparado[] = []
  let a = hoje.getFullYear(), m = hoje.getMonth()
  while (a * 12 + m <= ate.ano * 12 + ate.mes) {
    let resumo: LadoDoMes
    if (out.length === 0) {
      const mem = memoriaDoRadar(a, m, deps)
      resumo = {
        inicial: mem.abertura,
        receitas: mem.entradasReais + entradasPrevistasDaMemoria(mem),
        despesas: mem.saidasReais + saidasPrevistasDaMemoria(mem),
        final: mem.fechamento,
      }
    } else {
      const p = previsaoDoMes(a, m, deps, hoje)
      resumo = { inicial: p.inicial, receitas: p.entradas, despesas: p.saidas, final: p.final }
    }
    const pa = doAno(a)
    const plano = pa ? { inicial: pa.saldoInicial[m], receitas: pa.totalEntradas[m], despesas: pa.totalSaidas[m], final: pa.saldoFinal[m] } : null
    const diferenca = plano ? resumo.final - plano.final : 0
    const difInicial = plano ? resumo.inicial - plano.inicial : 0
    out.push({ ano: a, mes: m, plano, resumo, diferenca, nasceu: diferenca - difInicial })
    if (++m > 11) { m = 0; a++ }
  }
  return out
}
