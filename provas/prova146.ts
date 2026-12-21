// prova146 — a outra ponta da transferência (21/12/2026, relatado pelo
// Guilherme: "saiu do BB mas não entrou no Sicredi"). Editar ou excluir uma
// ponta acha a outra por acharEspelho: forma 'transferencia', sentido oposto,
// mesmo valor, id mais perto.
import { acharEspelho } from '../src/utils/transferencia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
type L = { id: string; tipo: 'entrada' | 'saida'; valor: number; formaPagamento?: string }
const bb: L = { id: 'v-1000', tipo: 'saida', valor: 500, formaPagamento: 'transferencia' }

t('acha a entrada de mesmo valor', acharEspelho([{ id: 'v-1001', tipo: 'entrada', valor: 500, formaPagamento: 'transferencia' }], bb)?.id === 'v-1001')
t('sentido igual não serve', acharEspelho([{ id: 'v-1001', tipo: 'saida', valor: 500, formaPagamento: 'transferencia' }], bb) === undefined)
t('valor diferente não serve', acharEspelho([{ id: 'v-1001', tipo: 'entrada', valor: 50, formaPagamento: 'transferencia' }], bb) === undefined)
t('Pix de mesmo valor não serve', acharEspelho([{ id: 'v-1001', tipo: 'entrada', valor: 500, formaPagamento: 'pix' }], bb) === undefined)
t('lista vazia', acharEspelho(undefined, bb) === undefined)
const duas: L[] = [
  { id: 'v-50', tipo: 'entrada', valor: 500, formaPagamento: 'transferencia' },
  { id: 'v-1001', tipo: 'entrada', valor: 500, formaPagamento: 'transferencia' },
]
t('duas iguais: a de id mais perto', acharEspelho(duas, bb)?.id === 'v-1001')
t('id fora do padrão ainda acha', acharEspelho([{ id: 'abc', tipo: 'entrada', valor: 500, formaPagamento: 'transferencia' }], bb)?.id === 'abc')
t('centavo de ponto flutuante', acharEspelho([{ id: 'v-1001', tipo: 'entrada', valor: 0.1 + 0.2, formaPagamento: 'transferencia' }], { ...bb, valor: 0.3 })?.id === 'v-1001')

console.log(`prova146: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
