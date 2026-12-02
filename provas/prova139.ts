// prova139 — Exportar para Excel (02/12/2026, pedido do Guilherme).
// A) o .xlsx é um ZIP válido (CRC, arquivos, abas, mescla, R$ 999.999,99);
// B) o relatório do Radar repete, mês a mês, os números de totaisDoMes (a
//    régua do Radar), e o total de cada aba fecha com o Resumo;
// C) o extrato de Banco/Dinheiro: fixa paga soma, a pagar não, "não vai
//    ocorrer" vale 0, transferência sem categoria, sinal da saída;
// D) a fatura: compra soma, estorno abate, fixa programada fica fora do total.
import { gerarXlsx, letraDaColuna, serialDaData, nomeDeArquivo, type Aba } from '../src/utils/planilhaXlsx'
import { csvPlanoRealizado, mesesDoRelatorio, relatorioPlanoRealizado } from '../src/utils/relatorioPlanoRealizado'
import { abaDosLancamentos, linhasDoMes } from '../src/utils/exportarLancamentos'
import { gerarCsv } from '../src/utils/planilhaCsv'
import { saldoRealizadoConta } from '../src/utils/saldoConta'
import { construirRealizadoMes } from '../src/utils/realizadoMes'
import { totaisDoMes, nomesDeCartao } from '../src/components/acompanhamento/evolucaoCalcs'
import { idsQueNaoOcorrem } from '../src/utils/fixasDoMes'
import { contas, categoriasBase, planos, extratoData, faturaData } from './familia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const perto = (a: number, b: number) => Math.abs(a - b) < 1e-6

// ── A) O arquivo ──────────────────────────────────────────────────────
function lerZip(b: Uint8Array): Map<string, string> {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const dec = new TextDecoder()
  const out = new Map<string, string>()
  let p = 0
  while (dv.getUint32(p, true) === 0x04034b50) {
    const tam = dv.getUint32(p + 18, true), nl = dv.getUint16(p + 26, true), xl = dv.getUint16(p + 28, true)
    const nome = dec.decode(b.subarray(p + 30, p + 30 + nl))
    out.set(nome, dec.decode(b.subarray(p + 30 + nl + xl, p + 30 + nl + xl + tam)))
    p += 30 + nl + xl + tam
  }
  t('diretório central depois dos arquivos', dv.getUint32(p, true) === 0x02014b50)
  return out
}
t('coluna A', letraDaColuna(0) === 'A')
t('coluna Z', letraDaColuna(25) === 'Z')
t('coluna AA', letraDaColuna(26) === 'AA')
t('coluna AL', letraDaColuna(37) === 'AL')
t('data 01/01/2026 = 46023', serialDaData(new Date(2026, 0, 1)) === 46023)
t('nome de arquivo sem acento', nomeDeArquivo('compass-one', 'Itaú · Gui', '2026-12') === 'compass-one-itau-gui-2026-12.xlsx')

const aba: Aba = {
  nome: 'Dezembro/2026 [teste]', larguras: [10, 20], prenderLinhas: 1, mesclar: ['A1:B1'],
  linhas: [[{ v: 'Título & <cia>', cabecalho: true }], [{ v: 999999.99, f: 'moeda' }, { v: -999999.99, f: 'moeda' }], [0.1 + 0.2 as number]],
}
const zip = lerZip(gerarXlsx([aba, { ...aba, nome: 'Dezembro/2026 [teste]' }]))
t('content types', zip.has('[Content_Types].xml'))
t('workbook', zip.has('xl/workbook.xml'))
t('estilos', zip.get('xl/styles.xml')?.includes('#,##0.00') === true)
const wb = zip.get('xl/workbook.xml') ?? ''
t('nome de aba sem / [ ]', wb.includes('name="Dezembro 2026  teste"'), wb)
t('nome repetido ganha (2)', wb.includes('(2)'), wb)
const s1 = zip.get('xl/worksheets/sheet1.xml') ?? ''
t('texto escapado', s1.includes('Título &amp; &lt;cia&gt;'))
t('R$ 999.999,99 gravado inteiro', s1.includes('<v>999999.99</v>') && s1.includes('<v>-999999.99</v>'))
t('mescla', s1.includes('<mergeCell ref="A1:B1"/>'))
t('linha presa', s1.includes('state="frozen"'))

// ── B) Radar ──────────────────────────────────────────────────────────
const ano = 2026
const meses = mesesDoRelatorio({ ano, ateMes: 10, extratoData, faturaData, contas: contas as any, categorias: categoriasBase as any, planos })
t('jan a nov', meses.length === 11)
for (const m of meses) {
  const { saidasMap, entradasMap } = construirRealizadoMes({ ano, mes: m.mes, extratoData, faturaData, contas: contas as any, categorias: categoriasBase as any, planoAno: planos[ano] })
  const naoOcorre = idsQueNaoOcorrem(extratoData, contas, categoriasBase as any, ano, m.mes)
  const tt = totaisDoMes({ mes: m.mes, planoAno: planos[ano], categorias: categoriasBase as any, cartaoNomes: nomesDeCartao(contas), entradasMap, saidasMap, naoOcorre })
  const sum = (ls: { prev: number; real: number }[], k: 'prev' | 'real') => ls.reduce((s, l) => s + l[k], 0)
  t(`mês ${m.mes + 1}: despesa planejada = Radar`, perto(sum(m.saida, 'prev'), tt.saida.prev), [sum(m.saida, 'prev'), tt.saida.prev])
  t(`mês ${m.mes + 1}: despesa realizada = Radar`, perto(sum(m.saida, 'real'), tt.saida.real), [sum(m.saida, 'real'), tt.saida.real])
  t(`mês ${m.mes + 1}: receita planejada = Radar`, perto(sum(m.entrada, 'prev'), tt.entrada.prev))
  t(`mês ${m.mes + 1}: receita realizada = Radar`, perto(sum(m.entrada, 'real'), tt.entrada.real))
}
const nov = meses[10]
const mercado = nov.saida.find(l => l.nome === 'Mercado')
// Mercado em novembro: 300 no débito + 500 no XP (vence em novembro) = 800.
t('Mercado nov: realizado 800 de 1.000', !!mercado && perto(mercado.real, 800) && perto(mercado.prev, 1000), mercado)
const luz = nov.saida.find(l => l.nome === 'Luz')
t('Luz não paga: realizado 0 (fixa não paga não conta)', !!luz && perto(luz.real, 0), luz)

const abas = relatorioPlanoRealizado(meses, ano, categoriasBase as any)
t('três abas', abas.map(a => a.nome).join('|') === 'Resumo|Despesas|Receitas')
const valor = (c: unknown) => typeof c === 'object' && c && 'v' in c ? (c as { v: unknown }).v : c
const resumo = abas[0]
const linhaNov = resumo.linhas.find(l => valor(l[0]) === 'Novembro')!
const desp = abas[1]
const totalDesp = desp.linhas.find(l => valor(l[0]) === 'Total de despesas')!
// Colunas de novembro: 3 fixas + 10 meses × 4 → planejado 43, realizado 44, % 45, saldo 46.
t('Despesas: total de nov = Resumo (planejado)', perto(valor(totalDesp[43]) as number, valor(linhaNov[4]) as number), [valor(totalDesp[43]), valor(linhaNov[4])])
t('Despesas: total de nov = Resumo (realizado)', perto(valor(totalDesp[44]) as number, valor(linhaNov[5]) as number))
t('% do plano = realizado ÷ planejado', perto(valor(totalDesp[45]) as number, (valor(totalDesp[44]) as number) / (valor(totalDesp[43]) as number)))
t('Saldo do plano = planejado − realizado', perto(valor(totalDesp[46]) as number, (valor(totalDesp[43]) as number) - (valor(totalDesp[44]) as number)))
t('Resumo: % das despesas', perto(valor(linhaNov[6]) as number, (valor(linhaNov[5]) as number) / (valor(linhaNov[4]) as number)))
const totalAno = desp.linhas.find(l => valor(l[0]) === 'Total de despesas')!
const colTotal = 3 + 11 * 4
const somaPlan = meses.reduce((s, m) => s + m.saida.reduce((x, l) => x + l.prev, 0), 0)
t('coluna do total do período soma os meses', perto(valor(totalAno[colTotal]) as number, somaPlan))
t('mescla do cabeçalho de janeiro', desp.mesclar?.includes('D4:G4') === true, desp.mesclar)
t('Academia desativada aparece em Outras', desp.linhas.some(l => valor(l[0]) === 'Outras' && String(valor(l[1])).startsWith('Academia')))
// Fórmulas (02/12/2026, pedido do Guilherme): % e saldo recalculam se a pessoa
// mexer num valor; o resultado vai gravado junto, para quem abre sem recalcular.
const fml = (c: unknown) => typeof c === 'object' && c && 'formula' in c ? (c as { formula?: string }).formula : undefined
const rowTot = desp.linhas.indexOf(totalDesp) + 1
t('% do plano é fórmula', fml(totalDesp[45]) === `IF(AR${rowTot}=0,"",AS${rowTot}/AR${rowTot})`, fml(totalDesp[45]))
t('saldo do plano é fórmula', fml(totalDesp[46]) === `AR${rowTot}-AS${rowTot}`)
t('Resumo lê o total da aba Despesas', fml(linhaNov[4]) === `'Despesas'!AR${rowTot}`, fml(linhaNov[4]))
const s2 = lerZip(gerarXlsx(abas)).get('xl/worksheets/sheet2.xml') ?? ''
t('fórmula gravada com o resultado', /<f>IF\([A-Z]+\d+=0,&quot;&quot;,[A-Z]+\d+\/[A-Z]+\d+\)<\/f><v>[\d.]+<\/v>/.test(s2))
t('recalcula ao abrir', (lerZip(gerarXlsx(abas)).get('xl/workbook.xml') ?? '').includes('fullCalcOnLoad="1"'))
t('relatório gera o arquivo', lerZip(gerarXlsx(abas)).size === 5 + 3)

// ── C) Lançamentos do mês (Exportar dados) ────────────────────────────
const dep = { contas: contas as any, categorias: categoriasBase as any, planos, extratoData, faturaData }
const sic = linhasDoMes('sic', 2026, 10, dep)
t('Sicredi nov: 2 lançados + salário + aluguel', sic.length === 4, sic.map(l => l.descricao))
t('em ordem de dia', sic.every((l, i) => i === 0 || l.data >= sic[i - 1].data))
t('salário recebido 5.000', sic.some(l => l.descricao === 'Salário' && l.valor === 5000 && l.status === 'Recebida'))
t('aluguel pago −1.500', sic.some(l => l.descricao === 'Aluguel' && l.valor === -1500 && l.status === 'Paga'))
// A soma das linhas é o movimento da conta: explica o saldo de fim de mês.
const depsSaldo = { ...dep, saldoInicialDinheiro: 200 } as any
const mov = saldoRealizadoConta('sic', 2026, 10, depsSaldo) - saldoRealizadoConta('sic', 2026, 9, depsSaldo)
t('Sicredi: soma = movimento do saldo', perto(sic.reduce((s, l) => s + l.valor, 0), mov), [sic.reduce((s, l) => s + l.valor, 0), mov])
// Outubro: a fatura do XP paga (250) aparece como "Fatura XP".
const sicOut = linhasDoMes('sic', 2026, 9, dep)
t('fatura paga com o total dela', sicOut.some(l => l.descricao === 'Fatura XP' && l.valor === -250 && l.status === 'Paga'), sicOut)
const movOut = saldoRealizadoConta('sic', 2026, 9, depsSaldo) - saldoRealizadoConta('sic', 2026, 8, depsSaldo)
t('Sicredi out: soma = movimento', perto(sicOut.reduce((s, l) => s + l.valor, 0), movOut))
const din = linhasDoMes('dinheiro', 2026, 10, dep)
t('dinheiro: Fitway (categoria inativa) recebida e lazer', din.length === 2 && din.some(l => l.descricao === 'Fitway' && l.valor === 663))
const xp = linhasDoMes('xp', 2026, 10, dep)
t('XP nov: 2 compras negativas', xp.length === 2 && xp.every(l => l.valor < 0 && l.forma === 'Crédito'))
t('Nubank vence em nov: compras de out (nenhuma)', linhasDoMes('nub', 2026, 10, dep).length === 0)
const todas = linhasDoMes('todas', 2026, 10, dep)
t('todas = soma das contas', todas.length === sic.length + linhasDoMes('cx', 2026, 10, dep).length + din.length + xp.length)
const aba2 = abaDosLancamentos('Todas', 2026, 10, todas)
t('cabeçalho com Conta e Parcela', JSON.stringify(aba2.linhas[3]).includes('Conta') && JSON.stringify(aba2.linhas[3]).includes('Parcela'))

// ── D) Fatura: parcela, estorno, programada ───────────────────────────
const fat2 = { 'xp-2026-12': { lancamentos: {
  14: [{ id: 'c1', tipo: 'entrada', descricao: 'Tênis', categoria: 'Vestuário', valor: 300, parcelas: 3, parcelaAtual: 2, diaCompra: 14, mesCompra: 10, anoCompra: 2026 }],
  3: [{ id: 'c2', tipo: 'saida', descricao: 'Estorno', categoria: 'Vestuário', valor: 50 },
      { id: 'fx', tipo: 'entrada', descricao: 'Streaming', categoria: 'Streaming', valor: 55, fixaId: 'str' }],
  20: [{ id: 'c3', tipo: 'entrada', descricao: '', categoria: 'Mercado', subCategoria: 'Feira', valor: 999999.99 }],
}, conferidos: { c3: true } } }
const lf = linhasDoMes('xp', 2026, 11, { ...dep, faturaData: fat2 })
t('por data da compra (novembro primeiro)', lf[0].descricao === 'Tênis', lf.map(l => l.descricao))
t('parcela 2 de 3', lf[0].parcela === '2 de 3')
t('estorno positivo', lf.find(l => l.descricao === 'Estorno')!.valor === 50)
t('programada não soma', lf.find(l => l.descricao === 'Streaming')!.soma === false)
t('R$ 999.999,99 conferida', lf.some(l => l.descricao === 'Mercado · Feira' && l.valor === -999999.99 && l.status === 'Conferida'))

// ── E) CSV ────────────────────────────────────────────────────────────
const csv = gerarCsv([['Data', 'Valor', 'Texto'], [new Date(2026, 11, 2), -999999.99, 'a;b "c"']])
t('CSV com BOM, ponto e vírgula e vírgula decimal', csv === '\uFEFFData;Valor;Texto\r\n02/12/2026;-999999,99;"a;b ""c"""\r\n', csv)
const csvPlano = csvPlanoRealizado(meses, categoriasBase as any)
const merc = csvPlano.find(l => l[0] === 'Novembro' && l[3] === 'Mercado')
t('CSV plano: Mercado nov 80,0%', !!merc && merc[7] === '80,0%', merc)

console.log(`prova139: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
