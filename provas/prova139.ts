// prova139 — Exportar para Excel (02/12/2026, pedido do Guilherme).
// A) o .xlsx é um ZIP válido (CRC, arquivos, abas, mescla, R$ 999.999,99);
// B) o relatório do Radar repete, mês a mês, os números de totaisDoMes (a
//    régua do Radar), e o total de cada aba fecha com o Resumo;
// C) o extrato de Banco/Dinheiro: fixa paga soma, a pagar não, "não vai
//    ocorrer" vale 0, transferência sem categoria, sinal da saída;
// D) a fatura: compra soma, estorno abate, fixa programada fica fora do total.
import { gerarXlsx, letraDaColuna, serialDaData, nomeDeArquivo, type Aba } from '../src/utils/planilhaXlsx'
import { mesesDoRelatorio, relatorioPlanoRealizado } from '../src/utils/relatorioPlanoRealizado'
import { abaDaFatura, abaDoExtrato, linhasDaFatura, linhasDoExtrato } from '../src/utils/exportarLancamentos'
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
// Colunas de novembro: 3 fixas + 10 meses × 3 → planejado na 33, realizado na 34.
t('Despesas: total de nov = Resumo (planejado)', perto(valor(totalDesp[33]) as number, valor(linhaNov[3]) as number), [valor(totalDesp[33]), valor(linhaNov[3])])
t('Despesas: total de nov = Resumo (realizado)', perto(valor(totalDesp[34]) as number, valor(linhaNov[4]) as number))
t('Saldo do plano = planejado − realizado', perto(valor(totalDesp[35]) as number, (valor(totalDesp[33]) as number) - (valor(totalDesp[34]) as number)))
const totalAno = desp.linhas.find(l => valor(l[0]) === 'Total de despesas')!
const colTotal = 3 + 11 * 3
const somaPlan = meses.reduce((s, m) => s + m.saida.reduce((x, l) => x + l.prev, 0), 0)
t('coluna do total do período soma os meses', perto(valor(totalAno[colTotal]) as number, somaPlan))
t('mescla do cabeçalho de janeiro', desp.mesclar?.includes('D4:F4') === true, desp.mesclar)
t('Academia desativada aparece em Outras', desp.linhas.some(l => valor(l[0]) === 'Outras' && String(valor(l[1])).startsWith('Academia')))
t('relatório gera o arquivo', lerZip(gerarXlsx(abas)).size === 5 + 3)

// ── C) Extrato ────────────────────────────────────────────────────────
const fixas = [
  { id: 'alu', nome: 'Aluguel', categoria: 'Aluguel', valor: 1500, tipo: 'saida' as const, formaPagamento: 'pix', diaVencimento: 10 },
  { id: 'luz', nome: 'Luz', categoria: 'Luz', valor: 200, tipo: 'saida' as const, formaPagamento: 'boleto', diaVencimento: 20 },
  { id: 'sal', nome: 'Salário', categoria: 'Salário', valor: 5000, tipo: 'entrada' as const, formaPagamento: 'automatico', diaVencimento: 5 },
  { id: 'gas', nome: 'Gás', categoria: 'Gás', valor: 90, tipo: 'saida' as const, formaPagamento: 'pix', diaVencimento: 12, naoOcorre: true },
]
const mesDados = {
  lancamentos: {
    6: [{ id: 'a', tipo: 'saida' as const, descricao: 'Mercado', categoria: 'Mercado', valor: 300, formaPagamento: 'debito' }],
    9: [{ id: 'b', tipo: 'saida' as const, descricao: 'Saque', categoria: 'Transferência', valor: 100, formaPagamento: 'transferencia' }],
  },
  fixasConsolidadas: { alu: true, sal: true },
  fixasValorOverride: { alu: 1480 },
}
const le = linhasDoExtrato({ ano: 2026, mes: 10, totalDias: 30, fixas, mesDados, ehAutomatico: f => f.formaPagamento === 'automatico', cartaoNomes: new Set(['xp']) })
t('6 linhas (4 fixas + 2 lançamentos)', le.length === 6, le.length)
t('em ordem de dia', le.every((l, i) => i === 0 || l.data >= le[i - 1].data))
const al = le.find(l => l.descricao === 'Aluguel')!
t('aluguel pago: valor digitado, negativo, Paga', al.valor === -1480 && al.status === 'Paga' && al.conta)
const lz = le.find(l => l.descricao === 'Luz')!
t('luz a pagar: fora do total', lz.status === 'A pagar' && !lz.conta && lz.valor === -200)
const gs = le.find(l => l.descricao === 'Gás')!
t('gás não vai ocorrer: 0', gs.valor === 0 && gs.status.startsWith('Não vai ocorrer'))
const tr = le.find(l => l.categoria === 'Transferência')!
t('transferência sem categoria, com a descrição', tr.descricao === 'Saque' && tr.valor === -100)
const ae = abaDoExtrato({ titulo: 'Sicredi', ano: 2026, mes: 10, linhas: le })
const lv = (rot: string) => valor(ae.linhas.find(l => valor(l[3]) === rot)?.[4]) as number
t('entradas 5.000', perto(lv('Entradas'), 5000))
t('saídas 1.480 + 300 + 100', perto(lv('Saídas'), -1880), lv('Saídas'))
t('resultado', perto(lv('Resultado'), 3120))
t('ainda a realizar = luz', perto(lv('Ainda a realizar'), -200))

// ── D) Fatura ─────────────────────────────────────────────────────────
const lf = linhasDaFatura({
  anoCompra: 2026, mesCompra: 10,
  mesDados: {
    lancamentos: {
      14: [{ id: 'c1', tipo: 'entrada', descricao: 'Tênis', categoria: 'Vestuário', valor: 300, parcelas: 3, parcelaAtual: 2, diaCompra: 14, mesCompra: 9, anoCompra: 2026 }],
      3: [{ id: 'c2', tipo: 'saida', descricao: 'Estorno', categoria: 'Vestuário', valor: 50 },
          { id: 'fx', tipo: 'entrada', descricao: 'Streaming', categoria: 'Streaming', valor: 55, fixaId: 'str' }],
      20: [{ id: 'c3', tipo: 'entrada', descricao: '', categoria: 'Mercado', subCategoria: 'Feira', valor: 999999.99 }],
    },
    conferidos: { c3: true },
  },
})
t('por data da compra (outubro primeiro)', lf[0].descricao === 'Tênis', lf.map(l => l.descricao))
t('parcela 2 de 3', lf[0].parcela === '2 de 3')
t('estorno negativo', lf.find(l => l.descricao === 'Estorno')!.valor === -50)
t('programada fora do total', lf.find(l => l.descricao === 'Streaming')!.conta === false)
t('sem descrição usa a categoria · variante', lf.some(l => l.descricao === 'Mercado · Feira'))
const af = abaDaFatura({ cartao: 'XP', anoVenc: 2026, mesVenc: 11, linhas: lf })
const fv = (rot: string) => valor(af.linhas.find(l => valor(l[4]) === rot)?.[5]) as number
t('lançado no Compass = 300 − 50 + 999.999,99', perto(fv('Lançado no Compass'), 1000249.99), fv('Lançado no Compass'))
t('conferido = 999.999,99', perto(fv('Conferido'), 999999.99))

console.log(`prova139: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
