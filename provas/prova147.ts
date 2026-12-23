// prova147 — Manter o plano sem revisar (23/12/2026, pedido do Guilherme: "não
// tem opção de não fazer alterações; se cancelar ainda fica mostrando a
// mensagem"). Família de teste com a bicicleta parcelada que passa do plano de
// Vestuário.
//   - manter faz o aviso sumir sem mudar valor nem o saldo previsto;
//   - vale por categoria e mês: o que não foi mantido segue avisando;
//   - compra nova na mesma categoria e mês não reabre o aviso;
//   - renomear a categoria e editar o plano preservam a escolha.
import { hoje, categoriasBase, faturaData, depsDe } from './familia'
import { saldoTotalNoFim, type Deps } from '../src/utils/saldoConta'
import { lancadoAcimaDoPlano } from '../src/utils/lancadoAcimaDoPlano'
import { textoDaRevisao } from '../src/utils/revisaoDoPlano'
import { manterPlano, mesesDoAviso } from '../src/utils/revisaoMantida'
import { renomearNosPlanos } from '../src/utils/renomearCategoria'
import { dadosBaseDoPlano, dadosPrevistoDoAno } from '../src/components/planejamento/previstoDoAno'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}

const compra = (id: string, valor: number, categoria: string, parcela?: number) =>
  ({ id, tipo: 'entrada', valor, categoria, descricao: categoria, ...(parcela ? { parcelas: 3, parcelaAtual: parcela } : {}) })
const faturas: any = { ...faturaData }
const por = (k: string, l: object) => {
  faturas[k] = { ...faturas[k], lancamentos: { ...faturas[k]?.lancamentos, 1: [...(faturas[k]?.lancamentos?.[1] ?? []), l] } }
}
por('xp-2026-12', compra('bk-1', 450, 'Vestuário', 1))
por('xp-2027-01', compra('bk-2', 450, 'Vestuário', 2))
por('xp-2027-02', compra('bk-3', 450, 'Vestuário', 3))
por('xp-2027-01', compra('ac', 90, 'Academia')) // desativada: o plano não resolve

const deps: Deps = { ...depsDe('pessimista'), faturaData: faturas }
const acima = lancadoAcimaDoPlano(deps, hoje)
const conta = (l: typeof acima) => mesesDoAviso(l).length
t('controle: antes há aviso de Vestuário e Academia', acima.some(a => a.nome === 'Vestuário') && acima.some(a => a.nome === 'Academia'), acima.map(a => a.nome))

const originais = JSON.stringify(deps.planos)
const mantidos = manterPlano(deps.planos as any, mesesDoAviso(acima))
const d2: Deps = { ...deps, planos: mantidos as any }
t('manter tudo: nenhum aviso, nem o da categoria desativada', textoDaRevisao(lancadoAcimaDoPlano(d2, hoje)) === null)
t('o plano original não é alterado', JSON.stringify(deps.planos) === originais)
t('nenhum valor do plano muda', [2026, 2027].every(a =>
  JSON.stringify([mantidos[a].entradas, mantidos[a].saidas]) === JSON.stringify([(deps.planos as any)[a].entradas, (deps.planos as any)[a].saidas])))
for (const [a, m] of [[2026, 10], [2026, 11], [2027, 0], [2027, 5]] as const) {
  t(`saldo previsto igual em ${m + 1}/${a}`, saldoTotalNoFim(a, m, deps, { comoAbertura: true, hoje }).valor === saldoTotalNoFim(a, m, d2, { comoAbertura: true, hoje }).valor)
}
t('manter de novo não duplica', JSON.stringify(manterPlano(mantidos, mesesDoAviso(acima))) === JSON.stringify(mantidos))

// Só um mês mantido: os outros seguem.
const soDez = manterPlano(deps.planos as any, [{ nome: 'Vestuário', descricao: '', ano: 2026, mes: 11 }])
const r = lancadoAcimaDoPlano({ ...deps, planos: soDez as any }, hoje)
t('mantido um mês: sai só ele', conta(r) === conta(acima) - 1 && !mesesDoAviso(r).some(m => m.nome === 'Vestuário' && m.mes === 11))

// Compra nova.
const maisCompra = { ...faturas, 'xp-2027-01': { lancamentos: { 1: [...faturas['xp-2027-01'].lancamentos[1], compra('n1', 80, 'Vestuário')] } } }
t('compra nova na mesma categoria e mês não reabre', lancadoAcimaDoPlano({ ...d2, faturaData: maisCompra }, hoje).length === 0)
const outroMes = { ...faturas, 'xp-2027-04': { lancamentos: { 1: [compra('n2', 700, 'Vestuário')] } } }
const novo = lancadoAcimaDoPlano({ ...d2, faturaData: outroMes }, hoje)
t('mês que não passava antes avisa', conta(novo) === 1 && novo[0].meses[0].mes === 3, novo)

// Renomear leva a escolha junto; a edição no Planejamento a preserva.
const ves = categoriasBase.find(c => c.id === 'ves')
const ren = renomearNosPlanos(mantidos, ves, { nome: 'Vestuário' }, { nome: 'Roupas' }, categoriasBase)
t('renomear leva a escolha', !!ren[2027].revisaoMantida?.includes('Roupas||||0') && !ren[2027].revisaoMantida?.some(k => k.startsWith('Vestuário')), ren[2027].revisaoMantida)
t('renomear não mexe na de outra categoria', !!ren[2027].revisaoMantida?.some(k => k.startsWith('Academia')))
const base = dadosPrevistoDoAno(mantidos[2027] as any, dadosBaseDoPlano(categoriasBase, 0), 0, categoriasBase) as any
t('a lista que o Planejamento grava preserva a escolha', base.revisaoMantida?.length === mantidos[2027].revisaoMantida?.length)

console.log(`prova147: ${ok} ok, ${falhas} falhas`)
