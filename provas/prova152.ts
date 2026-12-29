// prova152 (29/12/2026): no Radar, a categoria abre os lançamentos e cada um
// diz onde está gravado (`ref`), para a edição abrir no registro certo. E
// "Excluir" uma compra parcelada tira todas as parcelas, no mês em que estão
// gravadas (com o mês do vencimento não apagava nenhuma).
import { construirRealizadoMes } from '../src/utils/realizadoMes'
import { chaveDoMes, excluirSerieDeParcelas } from '../src/utils/serieDeParcelas'
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { c ? ok++ : (falha++, console.log('FALHA', n)) }

const l = (id: string, categoria: string, valor: number, x = {}) => ({ id, tipo: 'saida', categoria, descricao: id, valor, formaPagamento: 'debito', tipoLanc: 'variavel', consolidado: true, ...x })
const cat = (id: string, nome: string, x = {}) => ({ id, nome, tipo: 'saida', grupo: 'G', fixa: false, ativa: true, tipoMovimento: 'banco', ...x })
const contas = [
  { id: 'bb', tipo: 'corrente', banco: 'BB', preferida: true, ativo: true }, { id: 'cx', tipo: 'corrente', banco: 'Caixa', ativo: true },
  { id: 'xp', tipo: 'cartao', banco: 'XP', diaFechamento: 29, diaVencimento: 6, ativo: true }, { id: 'nu', tipo: 'cartao', banco: 'Nu', diaFechamento: 5, diaVencimento: 20, ativo: true },
]
const categorias = [cat('m', 'Mercado'), cat('a', 'Aluguel', { fixa: true, diaVencimento: 10, contaDebitoId: 'bb' }), cat('n', 'Internet', { fixa: true, diaVencimento: 15, contaDebitoId: 'bb' })]
const extratoData: Record<string, any> = {
  'bb-2026-12': { lancamentos: { 3: [l('e1', 'Mercado', 50)] }, fixasConsolidadas: { n: true }, fixasMovidas: { n: 17 }, fixasDescOverride: { n: 'Fibra' }, fixasValorOverride: { n: 99 } },
  'cx-2026-12': { lancamentos: { 8: [l('e2', 'Mercado', 20)] }, fixasConsolidadas: { a: true }, fixasValorOverride: { a: 900 } },
  'dinheiro-2026-12': { lancamentos: { 9: [l('e3', 'Mercado', 10)] } },
}
const p = (n: number) => l(`c1-${n}`, 'Mercado', 30, { tipo: 'entrada', parcelas: 3, parcelaAtual: n, diaCompra: 22, mesCompra: 10, anoCompra: 2026 })
const faturaData: Record<string, any> = {
  'xp-2026-11': { lancamentos: { 22: [p(1), l('outra', 'Mercado', 7, { tipo: 'entrada' })] } }, 'xp-2026-12': { lancamentos: { 22: [p(2)] } }, 'xp-2027-01': { lancamentos: { 22: [p(3)] } },
  'nu-2026-12': { lancamentos: { 2: [l('n1', 'Mercado', 5, { tipo: 'entrada' })] } },
}
const r = construirRealizadoMes({ ano: 2026, mes: 11, extratoData, faturaData, contas, categorias, planoAno: undefined } as never)
const linhas = Object.values(r.saidasMap).flatMap(c => c.lancamentos)
const com = (id: string) => linhas.find(x => x.ref?.id === id || x.ref?.fixaId === id)

t('todo lançamento diz onde está', linhas.length === 8 && linhas.every(x => !!x.ref))
for (const [id, conta, dia] of [['e1', 'bb', 3], ['e2', 'cx', 8], ['e3', 'dinheiro', 9]] as const) {
  const { ref } = com(id)!
  t(`${id}: na conta e no dia dele`, ref!.tela === 'extrato' && ref!.contaId === conta && extratoData[chaveDoMes(ref!.contaId, ref!.ano, ref!.mes)].lancamentos[dia].some((x: any) => x.id === id) && ref!.dia === dia)
}
const xp = com('c1-1')!.ref!
t('compra no cartão: mês do vencimento e dia em que está gravada', xp.tela === 'fatura' && xp.contaId === 'xp' && xp.ano === 2026 && xp.mes === 11 && xp.dia === 22)
t('cartão que vence no mesmo mês', com('n1')!.ref!.contaId === 'nu' && com('n1')!.ref!.mes === 11)
t('fixa: a conta em que foi paga, não a do cadastro', com('a')!.ref!.contaId === 'cx' && com('a')!.dia === 10)
t('fixa: o dia movido e o nome do mês', com('n')!.dia === 17 && com('n')!.descricao === 'Fibra')
t('a soma das linhas é o total da categoria', Object.values(r.saidasMap).every(c => Math.abs(c.lancamentos.reduce((s, x) => s + x.valor, 0) - c.total) < 1e-9))

const ids = (d: Record<string, any>) => Object.values(d).flatMap(m => Object.values(m.lancamentos).flat()).map((x: any) => x.id).sort().join()
for (const [n, ano, mes] of [[1, 2026, 10], [2, 2026, 11], [3, 2027, 0]]) {
  t(`excluir pela parcela ${n} tira as três e só elas`, ids(excluirSerieDeParcelas(faturaData, { contaId: 'xp', ano, mes, l: p(n) })) === 'n1,outra')
}
t('controle: pelo mês do vencimento não apagava', ids(excluirSerieDeParcelas(faturaData, { contaId: 'xp', ano: 2026, mes: 11, l: p(1) })) === ids(faturaData))
t('não mexe no original', ids(faturaData).includes('c1-1'))

console.log(`prova152: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
