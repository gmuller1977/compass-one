// prova140 (02/12/2026): "Desmarcar todas" da fatura, pedido do Guilherme
// ("deselecionar os conferidos caso o usuário queira conferir do zero").
// A fatura na tela perde todas as bolinhas; a parcelada perde em todas as
// parcelas (senão a carga a marcaria de novo); outro cartão não muda; e o
// Desfazer devolve tudo.
import { desmarcarConferidasDaFatura, voltarConferidas, propagarConferidasDasCompras, chaveDoMes } from '../src/utils/serieDeParcelas'
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { c ? ok++ : (falha++, console.log('FALHA', n)) }
type L = { id: string; valor: number; parcelas?: number; parcelaAtual?: number }
type M = { lancamentos: Record<number, L[]>; conferidos?: Record<string, boolean>; faturaAtual?: string }
const k = (c: string, a: number, m: number) => chaveDoMes(c, a, m)
const p = (base: string, i: number, n: number): L => ({ id: `${base}-${i}`, valor: 999999.99, parcelas: n, parcelaAtual: i })

const d0: Record<string, M> = {
  [k('xp', 2026, 10)]: { lancamentos: { 3: [p('v-1', 1, 3), { id: 'v-2-1', valor: 50 }, { id: 'v-3-1', valor: 20 }] },
    conferidos: { 'v-1-1': true, 'v-2-1': true }, faturaAtual: '1.000,00' },
  [k('xp', 2026, 11)]: { lancamentos: { 3: [p('v-1', 2, 3), { id: 'v-9-1', valor: 5 }] }, conferidos: { 'v-1-2': true, 'v-9-1': true } },
  [k('xp', 2027, 0)]: { lancamentos: { 3: [p('v-1', 3, 3)] }, conferidos: { 'v-1-3': true } },
  [k('sic', 2026, 10)]: { lancamentos: { 3: [{ id: 'v-1-1', valor: 1 }] }, conferidos: { 'v-1-1': true } },
}
const r = desmarcarConferidasDaFatura(d0, { contaId: 'xp', ano: 2026, mes: 10 })
t('conta 2 compras conferidas', r.compras === 2)
t('fatura sem bolinha', Object.keys(r.dados[k('xp', 2026, 10)].conferidos ?? {}).length === 0)
t('parcela 2 desmarcada', !r.dados[k('xp', 2026, 11)].conferidos?.['v-1-2'])
t('parcela 3 (ano seguinte) desmarcada', !r.dados[k('xp', 2027, 0)].conferidos?.['v-1-3'])
t('outra compra de dezembro segue conferida', r.dados[k('xp', 2026, 11)].conferidos?.['v-9-1'] === true)
t('outro cartão não muda', r.dados[k('sic', 2026, 10)] === d0[k('sic', 2026, 10)])
t('valor do banco não muda', r.dados[k('xp', 2026, 10)].faturaAtual === '1.000,00')
t('lançamentos não mudam', JSON.stringify(Object.values(r.dados).map(m => m.lancamentos)) === JSON.stringify(Object.values(d0).map(m => m.lancamentos)))
t('a carga não marca de novo', propagarConferidasDasCompras(r.dados) === r.dados)
const v = voltarConferidas(r.dados, r.antes)
t('desfazer devolve tudo', JSON.stringify(v) === JSON.stringify(d0))
// Marcada depois do desmarcar continua no desfazer.
const depois = { ...r.dados, [k('xp', 2026, 10)]: { ...r.dados[k('xp', 2026, 10)], conferidos: { 'v-3-1': true } } }
const v2 = voltarConferidas(depois, r.antes)
t('desfazer mantém a marcada depois', v2[k('xp', 2026, 10)].conferidos?.['v-3-1'] === true && v2[k('xp', 2026, 10)].conferidos?.['v-2-1'] === true)
const vazio = desmarcarConferidasDaFatura(r.dados, { contaId: 'xp', ano: 2026, mes: 10 })
t('sem conferida não muda nada', vazio.compras === 0 && vazio.dados === r.dados)

console.log(`prova140: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
