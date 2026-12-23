import type { PlanoAnoData } from '../context/AppContext'

/**
 * "Manter o plano": a revisão do planejamento é opcional. Pedido do Guilherme
 * em 23/12/2026: "não tem opção de não fazer alterações; se cancelar ainda
 * fica mostrando a mensagem". O já lançado vale nos cálculos quando passa do
 * plano, então o plano pode ficar como está sem a previsão errar.
 *
 * A escolha é por categoria e mês, guardada no plano do ano (`revisaoMantida`):
 * vale em qualquer aparelho, sem migração. Nenhum valor muda. Quem lê é só
 * lancadoAcimaDoPlano, a fonte do aviso no Radar, no Planejamento e na virada
 * do mês. Compra nova na mesma categoria e mês não reabre o aviso; categoria
 * ou mês que ainda não passava do plano avisa normalmente.
 */
export type MesDaCategoria = { nome: string; descricao?: string; ano: number; mes: number }

const chave = (nome: string, descricao: string | undefined, mes: number) =>
  `${nome.trim()}||${(descricao ?? '').trim()}||${mes}`

export function revisaoFoiMantida(plano: PlanoAnoData | undefined, nome: string, descricao: string | undefined, mes: number): boolean {
  return !!plano?.revisaoMantida?.includes(chave(nome, descricao, mes))
}

/** Marca as linhas como mantidas, cada uma no plano do ano dela. Só a marca muda. */
export function manterPlano(planos: Record<number, PlanoAnoData>, linhas: MesDaCategoria[]): Record<number, PlanoAnoData> {
  const novo = { ...planos }
  for (const l of linhas) {
    const pd = novo[l.ano]
    if (!pd || revisaoFoiMantida(pd, l.nome, l.descricao, l.mes)) continue
    novo[l.ano] = { ...pd, revisaoMantida: [...(pd.revisaoMantida ?? []), chave(l.nome, l.descricao, l.mes)] }
  }
  return novo
}

/** Todos os meses do aviso, para "Manter o plano" sem abrir a tabela. */
export function mesesDoAviso(acima: { nome: string; descricao: string; meses: { ano: number; mes: number }[] }[]): MesDaCategoria[] {
  return acima.flatMap(a => a.meses.map(m => ({ nome: a.nome, descricao: a.descricao, ano: m.ano, mes: m.mes })))
}

/** Categoria renomeada: a escolha segue com o nome novo. */
export function renomearMantidas(
  mantidas: string[] | undefined, antes: { nome: string; descricao?: string }, depois: { nome: string; descricao?: string },
): string[] | undefined {
  if (!mantidas) return mantidas
  const de = chave(antes.nome, antes.descricao, 0).slice(0, -1), para = chave(depois.nome, depois.descricao, 0).slice(0, -1)
  return mantidas.some(k => k.startsWith(de)) ? mantidas.map(k => (k.startsWith(de) ? para + k.slice(de.length) : k)) : mantidas
}
