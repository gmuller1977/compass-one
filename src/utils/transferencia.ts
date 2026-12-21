/**
 * Transferência entre contas próprias em Lançamentos: banco ↔ banco e banco ↔
 * dinheiro (carteira). Pedido do Guilherme em 18/10/2026: do banco precisa dar
 * para mandar para o dinheiro, e do dinheiro para o banco; banco → dinheiro é
 * "Saque", dinheiro → banco é "Depósito". Não pede categoria: a linha grava a
 * categoria 'Transferência', que o realizado deixa de fora (ehTransferencia),
 * então não vira receita nem despesa em tela nenhuma — só move o saldo das
 * duas contas.
 */

/** A carteira usa a mesma chave de mês das contas: `dinheiro-AAAA-MM`. */
export const CARTEIRA_ID = 'dinheiro'

export type DestinoTransferencia = { id: string; nome: string }

type ContaBanco = { id: string; nome: string; banco?: string; tipo?: string }

/** Para onde dá para transferir a partir da conta aberta. */
export function destinosDaTransferencia(bancos: ContaBanco[], origemId: string): DestinoTransferencia[] {
  const lista = bancos
    .filter(c => c.id !== origemId)
    .map(c => ({ id: c.id, nome: (c.banco && c.banco !== c.nome ? `${c.nome} — ${c.banco}` : c.nome)
      + (c.tipo === 'poupanca' ? ' · Investimento' : '') }))
  return origemId === CARTEIRA_ID ? lista : [...lista, { id: CARTEIRA_ID, nome: 'Dinheiro (carteira)' }]
}

/**
 * O texto das duas linhas. `tipo` é o da conta aberta: 'saida' = o dinheiro
 * sai dela para o destino; 'entrada' = chega nela vindo do destino.
 * Texto digitado pela pessoa vale nas duas.
 */
export function descricoesDaTransferencia(p: {
  origemId: string
  destinoId: string
  tipo: 'saida' | 'entrada'
  nomeOrigem: string
  nomeDestino: string
  texto?: string
}): { primaria: string; espelho: string } {
  const t = p.texto?.trim()
  if (t) return { primaria: t, espelho: t }
  const de = p.tipo === 'saida' ? p.origemId : p.destinoId
  const para = p.tipo === 'saida' ? p.destinoId : p.origemId
  if (de === CARTEIRA_ID || para === CARTEIRA_ID) {
    const rotulo = para === CARTEIRA_ID ? 'Saque' : 'Depósito'
    // Na carteira vai o nome do banco, para saber de onde veio ou para onde foi.
    const banco = p.origemId === CARTEIRA_ID ? p.nomeDestino : p.nomeOrigem
    const naCarteira = banco ? `${rotulo} · ${banco}` : rotulo
    return p.origemId === CARTEIRA_ID
      ? { primaria: naCarteira, espelho: rotulo }
      : { primaria: rotulo, espelho: naCarteira }
  }
  return p.tipo === 'saida'
    ? { primaria: `→ ${p.nomeDestino}`, espelho: `← ${p.nomeOrigem}` }
    : { primaria: `← ${p.nomeDestino}`, espelho: `→ ${p.nomeOrigem}` }
}

type LinhaTransf = { id: string; tipo: 'entrada' | 'saida'; valor: number; formaPagamento?: string }

/**
 * A outra ponta de uma transferência, na lista do mesmo dia da outra conta:
 * forma 'transferencia', sentido oposto e mesmo valor. As duas pontas nascem
 * juntas com ids vizinhos (`v-<ms>` e `v-<ms+1>`), então entre duas iguais
 * vale a de id mais perto. Editar ou excluir uma ponta só mexia nela, e a
 * outra conta ficava com o valor velho ou sem a linha (21/12/2026, relatado
 * pelo Guilherme: saiu do BB e não entrou no Sicredi).
 */
export function acharEspelho<T extends LinhaTransf>(lista: T[] | undefined, l: LinhaTransf): T | undefined {
  const oposto = l.tipo === 'saida' ? 'entrada' : 'saida'
  const num = (id: string) => Number(id.replace(/^v-/, ''))
  const alvo = num(l.id)
  const candidatas = (lista ?? []).filter(x => x.id !== l.id && x.formaPagamento === 'transferencia'
    && x.tipo === oposto && Math.abs(x.valor - l.valor) < 0.005)
  if (!Number.isFinite(alvo)) return candidatas[0]
  return [...candidatas].sort((a, b) => {
    const da = Math.abs(num(a.id) - alvo), db = Math.abs(num(b.id) - alvo)
    return (Number.isFinite(da) ? da : Infinity) - (Number.isFinite(db) ? db : Infinity)
  })[0]
}
