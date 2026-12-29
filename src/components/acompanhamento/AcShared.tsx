// ── Paleta de cores ──────────────────────────────────────────────────
import { moedaNaTela } from '../../utils/valoresOcultos'
import { COR } from '../../utils/cores'
export { COR }

export const MESES_CURTOS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
export const MESES_FULL   = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

// ── Tipos ─────────────────────────────────────────────────────────────
// `parcela`: compra parcelada no cartão — só para mostrar "2 de 6" no
// histórico do Radar; nenhuma conta lê.
export type Lanc = { dia: number; descricao: string; valor: number; sub: string; fonte: 'banco'|'cartao'|'dinheiro'; parcela?: { atual: number; total: number; compra?: { contaId: string; base: string } }
  /** A variante, quando o lançamento soma na categoria mãe (utils/categoriaMae) — para o detalhe. */
  variante?: string
  /** Mês (0–11) da fatura em que a compra está, quando não é o mês do Radar:
   *  o cartão que vence antes de fechar põe no Radar de outubro a fatura de
   *  setembro, e a data tem de dizer 23/09, não 23/10. */
  mesFatura?: number
  /** Onde o lançamento está gravado, para abrir a edição pelo Radar (29/12/2026). Nenhuma conta lê. */
  ref?: RefLancamento }
/** `ano`/`mes` são os da TELA: o mês do extrato ou, no cartão, o do vencimento da fatura. */
export type RefLancamento = { tela: 'extrato' | 'fatura'; contaId: string; ano: number; mes: number; dia: number; id?: string; fixaId?: string }
export type CatReal = { total: number; totalBanc: number; totalCart: number; totalDinheiro: number; lancamentos: Lanc[]
  /** Fixa lançada sozinha na fatura e ainda sem a bolinha: fora do total (28/11/2026). */
  programado?: number }
export type CatSel = {
  uid: string
  nome: string
  descricao?: string
  tipo: 'entrada' | 'saida'
  prev: number
  realBanc: number
  realCart: number
  realDinheiro: number
  lancamentos: Lanc[]
}

// ── Helpers ───────────────────────────────────────────────────────────
export function mkCatReal(): CatReal { return { total:0, totalBanc:0, totalCart:0, totalDinheiro:0, lancamentos:[] } }
/** Valor para a tela: "R$ ••••" com o olho da Início fechado (`valoresOcultos.ts`). */
export function fmt(v: number) { return moedaNaTela(v) }
// Valor de verdade (campo de edição, soma do formulário): `fmt` de mobile/estilo.
export function diasNoMes(mes: number, ano: number) { return new Date(ano, mes+1, 0).getDate() }
export function barCor(perc: number, isEntrada?: boolean) {
  if (isEntrada) return perc >= 1 ? COR.verde : (perc >= 0.8 ? COR.amarelo : COR.textoSuave)
  if (perc > 1) return COR.vermelho
  if (perc >= 0.9) return COR.amarelo
  return COR.verde
}
