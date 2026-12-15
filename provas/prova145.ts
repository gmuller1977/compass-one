// prova145 — Exportar o Planejamento anual (14/12/2026, pedido do Guilherme).
// A) as linhas são as da tela do Planejamento (dadosPrevistoDoAno) e somam
//    os totais do calcSaldos; fixas + variáveis = total de despesas;
// B) o pé repete o previstoDoAno: saldo inicial, resultado, saldo final, e a
//    cadeia saldo final de um mês = saldo inicial do seguinte (fora da âncora);
// C) totais e saldos são fórmulas apontando para as linhas certas;
// D) cabe R$ 999.999,99 (e o negativo), e o .xlsx é gerado;
// E) CSV: uma linha por categoria com o total do ano; linha zerada fica fora.
import { abaDoPlanejamento, csvDoPlanejamento, linhasDoPlano } from '../src/utils/exportarPlanejamento'
import { gerarXlsx, type Celula } from '../src/utils/planilhaXlsx'
import { dadosBaseDoPlano, dadosPrevistoDoAno, previstoDoAno, saldoInicialJanDoAno, type CtxPlano } from '../src/components/planejamento/previstoDoAno'
import type { AnoData } from '../src/components/planejamento/types'
import { contas, categoriasBase, planos, depsDe } from './familia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const perto = (a: number, b: number) => Math.abs(a - b) < 1e-6
const soma = (v: number[]) => v.reduce((s, x) => s + x, 0)

function montar(ano: number, planosX: any) {
  const ctx: CtxPlano = {
    anoCorrente: 2026, mesAtual: 10, categorias: categoriasBase, contas, faturaData: {}, planos: planosX,
    depsSaldo: { ...depsDe('pessimista'), planos: planosX } as any,
    saldoInicialFixo: contas.filter((c: any) => c.tipo === 'corrente').reduce((s: number, c: any) => s + c.saldoInicial, 0),
  }
  const jan = saldoInicialJanDoAno(ano, ctx)
  const dados = dadosPrevistoDoAno(planosX[ano] as AnoData, dadosBaseDoPlano(categoriasBase, jan), jan, categoriasBase)
  const saldos = previstoDoAno(ano, ctx)
  const metas = Array.from({ length: 12 }, (_, i) => planosX[ano]?.objetivos?.[i] ?? 0)
  return { dados, saldos, metas, aba: abaDoPlanejamento(ano, dados, categoriasBase, { saldos, metas }) }
}

const valor = (c: Celula): number => (c && typeof c === 'object' && !(c instanceof Date) ? Number((c as any).v) : Number(c))
const formula = (c: Celula): string => (c && typeof c === 'object' ? (c as any).formula ?? '' : '')
const texto = (c: Celula): string => (c && typeof c === 'object' ? String((c as any).v ?? '') : String(c ?? ''))
const acharLinha = (linhas: Celula[][], rotulo: string) => linhas.findIndex(l => texto(l[0]) === rotulo)

// ── A, B, C) 2026 com meta e o ano corrente ─────────────────────────────
const p26 = { ...planos, 2026: { ...planos[2026], objetivos: [0, 0, 0, 0, 0, 0, 0, 0, 1000, 1000, 1000, 1000] } }
const { dados, saldos, aba } = montar(2026, p26)
const L = aba.linhas
const MES0 = 3

const linhas = linhasDoPlano(dados, categoriasBase)
t('só linhas com valor', linhas.every(l => l.v.some(x => x !== 0)))
for (let i = 0; i < 12; i++) {
  t(`receitas ${i} = calcSaldos`, perto(soma(linhas.filter(l => l.lado === 'entrada').map(l => l.v[i])), saldos.totalEntradas[i]))
  t(`despesas ${i} = calcSaldos`, perto(soma(linhas.filter(l => l.lado === 'saida').map(l => l.v[i])), saldos.totalSaidas[i]))
}
t('Aluguel é fixa', linhas.find(l => l.categoria === 'Aluguel')?.fixa === true)
t('Mercado é variável', linhas.find(l => l.categoria === 'Mercado')?.fixa === false)

const rTotRec = acharLinha(L, 'Total de receitas')
const rTotDesp = acharLinha(L, 'Total de despesas')
const rFix = acharLinha(L, 'Despesas fixas')
const rVar = acharLinha(L, 'Despesas variáveis')
const rSI = acharLinha(L, 'Saldo inicial')
const rRes = acharLinha(L, 'Resultado (receitas − despesas)')
const rSF = acharLinha(L, 'Saldo final')
const rMeta = acharLinha(L, 'Quanto quero guardar (meta de economia)')
const rFalta = acharLinha(L, 'Falta para a meta')
t('todas as linhas do pé existem', [rTotRec, rTotDesp, rFix, rVar, rSI, rRes, rSF, rMeta, rFalta].every(r => r > 0))
const linhaXls = (r: number) => r + 1 // índice 0 do array = linha 1 do Excel

for (let i = 0; i < 12; i++) {
  const c = MES0 + i
  t(`total receitas ${i}`, perto(valor(L[rTotRec][c]), saldos.totalEntradas[i]))
  t(`total despesas ${i}`, perto(valor(L[rTotDesp][c]), saldos.totalSaidas[i]))
  t(`fixas + variáveis = despesas ${i}`, perto(valor(L[rFix][c]) + valor(L[rVar][c]), saldos.totalSaidas[i]))
  const fixas = soma(linhas.filter(l => l.lado === 'saida' && l.fixa).map(l => l.v[i]))
  t(`fixas ${i}`, perto(valor(L[rFix][c]), fixas))
  t(`saldo inicial ${i}`, perto(valor(L[rSI][c]), saldos.saldoInicial[i]))
  t(`saldo final ${i}`, perto(valor(L[rSF][c]), saldos.saldoFinal[i]))
  t(`SI + resultado = SF ${i}`, perto(valor(L[rSI][c]) + valor(L[rRes][c]), valor(L[rSF][c])))
}
// Cadeia: fora da âncora, o saldo inicial é a fórmula do saldo final anterior.
t('dezembro abre com o saldo final de novembro (fórmula)', formula(L[rSI][MES0 + 11]) === `N${linhaXls(rSF)}`, formula(L[rSI][MES0 + 11]))
t('novembro abre com o saldo real (âncora, valor)', formula(L[rSI][MES0 + 10]) === '' && saldos.inicialReal[10])
t('saldo final é fórmula', formula(L[rSF][MES0]) === `D${linhaXls(rSI)}+D${linhaXls(rRes)}`, formula(L[rSF][MES0]))
t('total do ano é SUM', formula(L[rTotDesp][MES0 + 12]) === `SUM(D${linhaXls(rTotDesp)}:O${linhaXls(rTotDesp)})`)
t('total do ano = soma', perto(valor(L[rTotDesp][MES0 + 12]), soma(saldos.totalSaidas)))
t('fixas por SOMASE na coluna Tipo', formula(L[rFix][MES0]).startsWith('SUMIF(C'), formula(L[rFix][MES0]))
// Meta: setembro com 1.000; resultado = receitas − despesas.
const res8 = saldos.totalEntradas[8] - saldos.totalSaidas[8]
t('meta de setembro', valor(L[rMeta][MES0 + 8]) === 1000)
t('falta para a meta', perto(valor(L[rFalta][MES0 + 8]), Math.max(0, 1000 - res8)))
t('sem meta, falta vazio', texto(L[rFalta][MES0]) === '')
t('cabeçalho Jan..Dez', texto(L[3][MES0]) === 'Jan' && texto(L[3][MES0 + 11]) === 'Dez' && texto(L[3][MES0 + 12]) === 'Total 2026')
t('sem a palavra "previsto"', !JSON.stringify(L).toLowerCase().includes('previsto'))

// ── A') ano futuro abre com o dezembro do anterior ───────────────────────
const f27 = montar(2027, p26)
t('2027 abre com o saldo final de dez/2026', perto(f27.saldos.saldoInicial[0], saldos.saldoFinal[11]))

// ── D) R$ 999.999,99 ─────────────────────────────────────────────────────
const grande = JSON.parse(JSON.stringify(planos))
grande[2027].entradas[0].v = Array(12).fill(999999.99)
grande[2027].saidas[0].v = Array(12).fill(999999.99)
grande[2027].saidas[3].v = Array(12).fill(999999.99)
const g = montar(2027, grande)
const gL = g.aba.linhas
t('999.999,99 na célula', valor(gL[acharLinha(gL, 'Salário' as any) >= 0 ? acharLinha(gL, 'Salário') : gL.findIndex(l => texto(l[1]) === 'Salário')][MES0]) === 999999.99)
const gRes = acharLinha(gL, 'Resultado (receitas − despesas)')
t('resultado negativo grande', perto(valor(gL[gRes][MES0]), -999954.99))
const xlsx = gerarXlsx([g.aba])
const xml = new TextDecoder().decode(xlsx)
t('xlsx com 999999.99', xml.includes('<v>999999.99</v>'))
t('nome da aba', xml.includes('name="Planejamento 2027"'))

// ── E) CSV ───────────────────────────────────────────────────────────────
const csv = csvDoPlanejamento(dados, categoriasBase)
t('CSV: cabeçalho', csv[0][0] === 'Tipo' && csv[0][4] === 'Janeiro' && csv[0][16] === 'Total do ano')
t('CSV: uma linha por categoria', csv.length === linhas.length + 1)
const alu = csv.find(l => l[2] === 'Aluguel')!
t('CSV: total do ano do aluguel', perto(Number(alu[16]), soma(linhas.find(l => l.categoria === 'Aluguel')!.v)))

console.log(`prova145: ${ok} ok, ${falhas} falhas`)
