// prova145 — No Resumo, a fatura FECHADA já paga sai do quadro Cartões
// (15/12/2026, relatado pelo Guilherme: a Porto Seguro paga seguia "Fechada").
import { faturasDoResumo, faturaPaga } from '../src/utils/faturasDoResumo'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
// Fecha dia 5, vence dia 15: em 15/12 a fatura de dezembro está fechada.
const porto = { id: 'porto', nome: 'Porto Seguro', tipo: 'cartao', diaFechamento: 5, diaVencimento: 15 } as any
const compra = (v: number) => ({ id: 'c' + v, tipo: 'entrada', valor: v })
const faturas = {
  'porto-2026-12': { lancamentos: { 1: [compra(333.47)] } },
  'porto-2027-01': { lancamentos: { 10: [compra(288.37)] } },
}
const hoje = new Date(2026, 11, 15)

const semPagar = faturasDoResumo([porto], faturas, hoje, {})
t('sem pagamento: fechada aparece', semPagar.some(f => f.situacao === 'fechada' && f.total === 333.47), semPagar)

const extratos = { 'sicredi-2026-12': { fixasConsolidadas: { 'cartao-porto': true } } }
t('faturaPaga lê a marca do mês do vencimento', faturaPaga(porto, { ano: 2026, mes: 11 }, extratos))
t('faturaPaga não vale para outro mês', !faturaPaga(porto, { ano: 2027, mes: 0 }, extratos))
const pago = faturasDoResumo([porto], faturas, hoje, extratos)
t('paga: fechada sai', !pago.some(f => f.situacao === 'fechada'), pago)
t('paga: aberta continua', pago.length === 1 && pago[0].situacao === 'aberta' && pago[0].total === 288.37, pago)

const desmarcado = { 'sicredi-2026-12': { fixasConsolidadas: { 'cartao-porto': false } } }
t('marca false não conta como paga', faturasDoResumo([porto], faturas, hoje, desmarcado).some(f => f.situacao === 'fechada'))

console.log(`prova145: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
