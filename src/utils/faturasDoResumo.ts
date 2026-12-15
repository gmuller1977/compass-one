import type { Conta } from '../context/AppContext'
import { faturaAbertaNaTela, type MesRef } from './lancarPorMes'
import { ehFixaProgramada } from './fixaNoCartao'

/**
 * As faturas de cada cartão no Resumo (15/12/2026, pedido do Guilherme: "saldo
 * do cartão"). Nenhuma regra nova: a fatura EM ABERTO é a mesma que
 * Lançamentos > Cartão abre (`faturaAbertaNaTela`, o mês do vencimento), e o
 * total é o "Lançado no Compass" de lá: compras − estornos, sem a fixa
 * programada ainda não conferida (`ehFixaProgramada`, ela não soma até a
 * bolinha). Entre o fechamento e o vencimento, a fatura FECHADA também
 * aparece, porque é a que vai ser paga primeiro.
 */
export type FaturaNoResumo = {
  cartao: Conta
  /** Mês do vencimento. */
  venc: MesRef
  dia: number
  total: number
  situacao: 'aberta' | 'fechada'
}

type MesFatura = { lancamentos?: Record<number, { id: string; tipo: string; valor: number; fixaId?: string }[] | undefined>; conferidos?: Record<string, boolean> }

const anterior = ({ ano, mes }: MesRef): MesRef => (mes === 0 ? { ano: ano - 1, mes: 11 } : { ano, mes: mes - 1 })

/** Total lançado na fatura que vence em `venc`. */
export function totalDaFatura(cartao: Conta, venc: MesRef, faturas: Record<string, unknown>): number {
  // A chave é o mês da fatura: um antes do vencimento quando ele cai no mês
  // seguinte ao fechamento (a regra de `totalFatura` em saldoConta).
  const f = (cartao.diaVencimento ?? 1) < (cartao.diaFechamento ?? 1) ? anterior(venc) : venc
  const dm = faturas[`${cartao.id}-${f.ano}-${String(f.mes + 1).padStart(2, '0')}`] as MesFatura | undefined
  let total = 0
  for (const lista of Object.values(dm?.lancamentos ?? {}))
    for (const l of lista ?? []) {
      if (ehFixaProgramada(l, dm?.conferidos)) continue
      total += l.tipo === 'entrada' ? l.valor : -l.valor
    }
  return Math.round(total * 100) / 100
}

/**
 * A fatura que vence em `venc` já foi paga: o pagamento é a marca
 * `cartao-<id>` em `fixasConsolidadas` no extrato de qualquer conta daquele
 * mês (a mesma marca que `movimentoDoMes` tira do saldo). 15/12/2026,
 * Guilherme: a Porto Seguro paga seguia "Fechada" no Resumo.
 */
export function faturaPaga(cartao: Conta, venc: MesRef, extratos: Record<string, unknown>): boolean {
  const sufixo = `-${venc.ano}-${String(venc.mes + 1).padStart(2, '0')}`
  for (const [k, dm] of Object.entries(extratos)) {
    if (!k.endsWith(sufixo)) continue
    if ((dm as { fixasConsolidadas?: Record<string, boolean> } | undefined)?.fixasConsolidadas?.[`cartao-${cartao.id}`]) return true
  }
  return false
}

export function faturasDoResumo(contas: Conta[], faturas: Record<string, unknown>, hoje = new Date(), extratos: Record<string, unknown> = {}): FaturaNoResumo[] {
  const hoje0 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const out: FaturaNoResumo[] = []
  for (const c of contas) {
    if (c.tipo !== 'cartao') continue
    const dia = c.diaVencimento ?? 1
    const aberta = faturaAbertaNaTela(c, hoje, faturas)
    // A anterior já fechou; enquanto não vence, é a próxima a pagar.
    const fechada = anterior(aberta)
    const venceFechada = new Date(fechada.ano, fechada.mes, Math.min(dia, new Date(fechada.ano, fechada.mes + 1, 0).getDate()))
    // Paga, ela sai: o quadro mostra o que ainda vai ser pago.
    if (venceFechada >= hoje0 && !faturaPaga(c, fechada, extratos)) {
      const total = totalDaFatura(c, fechada, faturas)
      if (total > 0) out.push({ cartao: c, venc: fechada, dia, total, situacao: 'fechada' })
    }
    out.push({ cartao: c, venc: aberta, dia, total: totalDaFatura(c, aberta, faturas), situacao: 'aberta' })
  }
  return out
}

/**
 * As faturas que VENCEM no mês `venc`, ainda não pagas (15/12/2026,
 * Guilherme: "Cartão de crédito não pago fica no mês de vencimento", junto
 * com o seletor de mês do Resumo). Uma por cartão, com o total lançado de
 * lá; zerada fica fora. A situação diz se já fechou e, no mês corrente, se
 * o vencimento passou sem a marca de paga.
 */
export type FaturaDoMes = Omit<FaturaNoResumo, 'situacao'> & { situacao: 'aberta' | 'fechada' | 'vencida' }

export function faturasDoMes(contas: Conta[], faturas: Record<string, unknown>, venc: MesRef,
  hoje = new Date(), extratos: Record<string, unknown> = {}): FaturaDoMes[] {
  const hoje0 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const out: FaturaDoMes[] = []
  for (const c of contas) {
    if (c.tipo !== 'cartao' || faturaPaga(c, venc, extratos)) continue
    const total = totalDaFatura(c, venc, faturas)
    if (total <= 0.004) continue
    const dia = c.diaVencimento ?? 1
    const fech = c.diaFechamento ?? 1
    const mesFech = dia < fech ? anterior(venc) : venc
    const ultimo = (r: MesRef) => new Date(r.ano, r.mes + 1, 0).getDate()
    const fechaEm = new Date(mesFech.ano, mesFech.mes, Math.min(fech, ultimo(mesFech)))
    const venceEm = new Date(venc.ano, venc.mes, Math.min(dia, ultimo(venc)))
    const situacao = venceEm < hoje0 ? 'vencida' : fechaEm <= hoje0 ? 'fechada' : 'aberta'
    out.push({ cartao: c, venc, dia, total, situacao })
  }
  return out
}
