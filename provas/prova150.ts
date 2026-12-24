// prova150 — Análise do mês (24/12/2026, pedido do Guilherme): documento curto
// do mês, na tela e em PDF. A análise não tem conta própria, então:
// A) receitas, despesas e plano são as linhas do Radar (mesDoRadar/balancoDoPlano);
// B) o saldo é o da memória do Radar, e "guardou" fecha com inicial e final;
// C) os cenários são a série da previsão, cada um no seu cenário;
// D) o comparativo de cada mês é a análise daquele mês;
// E) mês sem plano, sem lançamento, antigo e em andamento;
// F) as frases: "Disponível/previsto", promessa e pergunta ficam fora;
// G) o PDF sai com 1 a 3 páginas em todo caso, inclusive com R$ 999.999,99.
import { readFileSync } from 'node:fs'
import { analiseDoMes, mesDeAbertura, mesesComAnalise, reais, valorCurto } from '../src/utils/analiseDoMes'
import { gerarAnalisePdf } from '../src/utils/analisePdf'
import { balancoDoPlano } from '../src/utils/balancoDoPlano'
import { mesDoRadar } from '../src/utils/relatorioPlanoRealizado'
import { memoriaDoRadar, saldoBancosEDinheiro, saldoTotalNoFim } from '../src/utils/saldoConta'
import { CENARIOS, depsDe, hoje } from './familia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const perto = (a: number, b: number) => Math.abs(a - b) < 1e-6
const soma = (ls: { real: number }[]) => ls.reduce((s, l) => s + l.real, 0)
const OUT = { ano: 2026, mes: 9 }, NOV = { ano: 2026, mes: 10 }
const deps = depsDe('pessimista') as any

// A e B
for (const ref of [OUT, NOV]) {
  const a = analiseDoMes(deps, ref, hoje)
  const r = mesDoRadar({ ...deps, ...ref })
  t(`${ref.mes}: receitas = Radar`, perto(a.receitas, soma(r.entrada)))
  t(`${ref.mes}: despesas = Radar`, perto(a.despesas, soma(r.saida)) && a.despesas > 0)
  t(`${ref.mes}: sobrou = receitas − despesas`, perto(a.sobrou, a.receitas - a.despesas))
  t(`${ref.mes}: grupos somam as despesas`, perto(a.gastos.grupos.reduce((s, g) => s + g.valor, 0), a.despesas))
  t(`${ref.mes}: fixas + variáveis = despesas`, perto(a.gastos.fixas + a.gastos.variaveis, a.despesas) && a.gastos.fixas > 0)
  const b = balancoDoPlano(r.saida)!
  t(`${ref.mes}: plano = balanço do Radar`, perto(a.plano!.despesas.planejado, b.prev) && perto(a.plano!.despesas.realizado, b.gasto))
  t(`${ref.mes}: passaram e abaixo = balanço`, a.plano!.passaram.length === b.passaram.length && a.plano!.abaixo.length === b.abaixo.length)
  t(`${ref.mes}: abertura = memória do Radar`, a.saldo.inicial === memoriaDoRadar(ref.ano, ref.mes, deps, { hoje }).abertura)
  t(`${ref.mes}: final = saldo de bancos e dinheiro`, a.saldo.final === saldoBancosEDinheiro(ref.ano, ref.mes, deps))
  t(`${ref.mes}: guardou fecha`, perto(a.saldo.guardou, a.saldo.final - a.saldo.inicial + a.saldo.investido))
}
t('outubro termina onde novembro começa', perto(analiseDoMes(deps, OUT, hoje).saldo.final, analiseDoMes(deps, NOV, hoje).saldo.inicial))

// C
for (const id of CENARIOS) {
  const a = analiseDoMes(depsDe(id) as any, NOV, hoje).cenarios!
  t(`${id}: é o escolhido`, a.escolhido === id && a.lista.length === 3)
  t(`${id}: cada mês = saldo previsto`, a.meses.every(m => perto(m.valor, saldoTotalNoFim(m.ano, m.mes, depsDe(id), { comoAbertura: true, hoje } as any).valor)),
    a.meses.map(m => [m.valor, saldoTotalNoFim(m.ano, m.mes, depsDe(id), { comoAbertura: true, hoje } as any).valor]))
  t(`${id}: o cartão dele = a memória do Radar`, perto(a.lista.find(c => c.id === id)!.fimDoMes, memoriaDoRadar(2026, 10, depsDe(id), { hoje }).fechamento))
  t(`${id}: seis meses, atravessando o ano`, a.meses.length === 6 && a.meses[5].ano === 2027 && a.meses[5].mes === 3)
}
const lista = analiseDoMes(deps, NOV, hoje).cenarios!.lista
t('controle: pessimista ≤ moderado ≤ otimista, e diferem', lista[0].fimDoMes <= lista[1].fimDoMes && lista[1].fimDoMes <= lista[2].fimDoMes && lista[0].fimDoMes < lista[2].fimDoMes, lista)

// D
const nov = analiseDoMes(deps, NOV, hoje), out = analiseDoMes(deps, OUT, hoje)
t('comparativo: outubro e novembro', nov.comparativo!.meses.length === 2)
t('comparativo: outubro = a análise de outubro', perto(nov.comparativo!.meses[0].despesas, out.despesas) && perto(nov.comparativo!.meses[0].receitas, out.receitas))
t('mês em andamento não compara grupo a grupo', nov.comparativo!.mudancas.length === 0 && nov.comparativo!.meses[1].emAndamento)
t('o primeiro mês não tem com que comparar', out.comparativo === null)
const dez = new Date(2026, 11, 24)
const novFechado = analiseDoMes(deps, NOV, dez)
t('fechado: mostra o que mudou desde outubro', novFechado.comparativo!.mudancas.length > 0 && novFechado.comparativo!.mudancas.every(m => perto(m.dif, m.agora - m.antes)))

// E
t('mês antigo não leva a previsão de hoje', analiseDoMes(deps, OUT, dez).cenarios === null && novFechado.cenarios !== null)
t('meses: outubro e o de hoje', mesesComAnalise(deps.extratoData, hoje).length === 2)
t('abre no mês de hoje no dia 15 e no fechado até o dia 5',
  mesDeAbertura(deps.extratoData, hoje).mes === 10 && mesDeAbertura(deps.extratoData, new Date(2026, 10, 5)).mes === 9 && mesDeAbertura(deps.extratoData, new Date(2026, 10, 6)).mes === 10)
const semPlano = analiseDoMes({ ...deps, planos: {} }, NOV, hoje)
t('sem plano: sem quadro de plano e sem cenários', semPlano.plano === null && semPlano.cenarios === null && semPlano.despesas > 0)
const nada = analiseDoMes({ ...deps, extratoData: {}, faturaData: {}, planos: {} }, NOV, hoje)
t('sem lançamentos: vazio e sem observações', nada.vazio && nada.observacoes.length === 0 && nada.comparativo === null)
const comMeta = structuredClone(deps.planos); comMeta[2026].objetivos = Array(12).fill(100)
t('a meta é a do Planejamento', analiseDoMes({ ...deps, planos: comMeta }, OUT, hoje).saldo.meta === 100)

// F
const todos = [nov, out, novFechado, semPlano, nada]
const frases = todos.flatMap(a => [a.frase, a.gastos.frase, a.plano?.frase, a.saldo.frase, a.comparativo?.frase, a.cenarios?.frase, ...a.observacoes.flatMap(o => [o.titulo, o.texto])].filter(Boolean) as string[])
t('nenhuma pergunta, "previsto", "dá para gastar" ou travessão', frases.every(f => !/\?|previsto|para gastar|—|undefined|NaN/i.test(f)), frases.filter(f => /\?|previsto|para gastar|—|undefined|NaN/i.test(f)))
t('no máximo quatro observações', todos.every(a => a.observacoes.length <= 4))
t('reais e valor curto', reais(-999999.99) === '−R$ 999.999,99' && reais(-0.001) === 'R$ 0,00' && valorCurto(-1234) === '−1,2 mil' && valorCurto(999999.99) === '1 mi' && valorCurto(850) === '850')

// G
const ler = (n: string) => readFileSync(new URL(`../src/assets/pdf/${n}.ttf`, import.meta.url)).toString('base64')
const fontes = { texto: ler('texto'), negrito: ler('negrito') }
const trocar = (x: any): any => typeof x === 'number' ? (Math.abs(x) > 40 && x !== 2026 && x !== 2027 ? Math.sign(x) * 999999.99 : x)
  : Array.isArray(x) ? x.map(trocar) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, /^pct|^ano$|^mes$/.test(k) ? v : trocar(v)])) : x
for (const [nome, a] of [['novembro', nov], ['outubro', out], ['fechado', novFechado], ['sem plano', semPlano], ['vazio', nada], ['valores no limite', trocar(novFechado)]] as const) {
  const doc = gerarAnalisePdf(a, fontes, hoje)
  const bytes = doc.output('arraybuffer').byteLength
  t(`PDF ${nome}: 1 a 3 páginas e menos de 300 KB`, doc.getNumberOfPages() >= 1 && doc.getNumberOfPages() <= 3 && bytes > 5000 && bytes < 300_000, [doc.getNumberOfPages(), bytes])
}

console.log(`prova150: ${ok} ok, ${falhas} falhas`)
process.exit(falhas ? 1 : 0)
