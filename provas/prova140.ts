// prova140 — Google Planilhas (02/12/2026, pedido do Guilherme).
// A tradução das nossas abas para a API do Google: valores, fórmulas, formatos,
// mesclas, colunas e linhas presas. O envio em si (autorização, "a planilha
// existe?", criar de novo) foi testado no navegador com um Google simulado.
import { celulaGoogle, intervaloGoogle, pedidosDaAba } from '../src/utils/googlePlanilhasFormato'
import { relatorioPlanoRealizado, mesesDoRelatorio } from '../src/utils/relatorioPlanoRealizado'
import { contas, categoriasBase, planos, extratoData, faturaData } from './familia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const j = (x: unknown) => JSON.stringify(x)

t('vazio', j(celulaGoogle(null)) === '{}' && j(celulaGoogle('')) === '{}')
t('texto', celulaGoogle('Mercado').userEnteredValue?.stringValue === 'Mercado')
t('texto que começa com = fica texto', celulaGoogle('=HACK()').userEnteredValue?.stringValue === '=HACK()')
const m = celulaGoogle({ v: 999999.994, f: 'moeda' })
t('R$ 999.999,99 ao centavo', m.userEnteredValue?.numberValue === 999999.99, m)
t('formato de moeda R$', j(m.userEnteredFormat).includes('CURRENCY') && j(m.userEnteredFormat).includes('R$'))
const d = celulaGoogle({ v: new Date(2026, 11, 2), f: 'data' })
t('data como número do calendário', d.userEnteredValue?.numberValue === 46358 && j(d).includes('dd/mm/yyyy'), d)
const f = celulaGoogle({ v: 0.8, f: 'pct', formula: 'IF(D9=0,"",E9/D9)' })
t('fórmula com =', f.userEnteredValue?.formulaValue === '=IF(D9=0,"",E9/D9)' && j(f).includes('PERCENT'), f)
t('cabeçalho em negrito com fundo', j(celulaGoogle({ v: 'Mês', cabecalho: true })).includes('"bold":true') && j(celulaGoogle({ v: 'Mês', cabecalho: true })).includes('backgroundColor'))
t('intervalo D4:G4', j(intervaloGoogle('D4:G4', 7)) === j({ sheetId: 7, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 3, endColumnIndex: 7 }))
t('intervalo AR4:AU4', j(intervaloGoogle('AR4:AU4', 1)) === j({ sheetId: 1, startRowIndex: 3, endRowIndex: 4, startColumnIndex: 43, endColumnIndex: 47 }))

const meses = mesesDoRelatorio({ ano: 2026, ateMes: 10, extratoData, faturaData, contas: contas as any, categorias: categoriasBase as any, planos })
const [resumo, desp] = relatorioPlanoRealizado(meses, 2026, categoriasBase as any)
const p = pedidosDaAba(desp, 5) as any[]
const props = p[0].updateSheetProperties.properties.gridProperties
t('colunas suficientes (Despesas tem mais de 26)', props.columnCount >= 3 + 12 * 4, props)
t('linhas e colunas presas', props.frozenRowCount === 5 && props.frozenColumnCount === 2)
const linhas = p[1].updateCells.rows
t('todas as linhas', linhas.length === desp.linhas.length)
const formulas = j(linhas).match(/formulaValue/g)?.length ?? 0
t('as fórmulas do Excel vão para o Google', formulas > 100, formulas)
t('mesclas', p.filter(x => x.mergeCells).length === (desp.mesclar?.length ?? 0))
t('larguras', p.filter(x => x.updateDimensionProperties).length === (desp.larguras?.length ?? 0))
t('Resumo lê a aba Despesas', j(pedidosDaAba(resumo, 1)).includes("'Despesas'!"))

console.log(`prova140: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
