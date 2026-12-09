// prova142 — Histórico: o passado por categoria (09/12/2026, pedido do Guilherme).
// A) os meses: só os FECHADOS, do primeiro com registro até o mês passado,
//    atravessando a virada do ano;
// B) cada célula é a linha do Radar daquele mês (mesDoRadar = construirRealizadoMes
//    + totaisDoMes com as "não vai ocorrer"), o grupo é a soma das categorias e
//    o total do mês fecha com o Radar;
// C) a planilha de Exportar segue igual (mesesDoRelatorio usa a mesma passagem).
import { mesesFechados, historicoPorCategoria, somaDe, mediaDe } from '../src/utils/historicoPorCategoria'
import { mesesDoRelatorio } from '../src/utils/relatorioPlanoRealizado'
import { construirRealizadoMes } from '../src/utils/realizadoMes'
import { totaisDoMes, nomesDeCartao, catKey } from '../src/components/acompanhamento/evolucaoCalcs'
import { idsQueNaoOcorrem } from '../src/utils/fixasDoMes'
import { contas, categoriasBase, planos, extratoData, faturaData } from './familia'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const perto = (a: number, b: number) => Math.abs(a - b) < 1e-6
const cats = categoriasBase as any
const cts = contas as any

// ── A) Os meses ───────────────────────────────────────────────────────
const hoje = new Date(2026, 11, 9)
const todos = mesesFechados(extratoData, hoje)
t('há meses fechados', todos.length > 0)
const ultimo = todos[todos.length - 1]
t('o último é o mês passado (nov/2026)', ultimo.ano === 2026 && ultimo.mes === 10, ultimo)
t('o mês de hoje fica de fora', !todos.some(m => m.ano === 2026 && m.mes === 11))
t('meses em sequência', todos.every((m, i) => i === 0 || (m.ano * 12 + m.mes) === (todos[i - 1].ano * 12 + todos[i - 1].mes) + 1))
const vazio = mesesFechados({}, hoje)
t('sem registro, sem meses', vazio.length === 0)
const virada = mesesFechados(extratoData, new Date(2027, 1, 3))
t('atravessa a virada: termina em jan/2027', virada[virada.length - 1].ano === 2027 && virada[virada.length - 1].mes === 0)
t('a virada inclui dez/2026', virada.some(m => m.ano === 2026 && m.mes === 11))
const noPrimeiro = mesesFechados(extratoData, new Date(todos[0].ano, todos[0].mes, 15))
t('no primeiro mês com registro, nada fechou', noPrimeiro.length === 0)

// ── B) Os números são os do Radar ─────────────────────────────────────
const janela = todos.slice(-6)
const dados = { extratoData, faturaData, contas: cts, categorias: cats, planos }
const h = historicoPorCategoria(dados, janela)
t('há grupos de despesa', h.saida.length > 0)
janela.forEach((m, i) => {
  const planoAno = planos[m.ano]
  const { saidasMap, entradasMap } = construirRealizadoMes({ ano: m.ano, mes: m.mes, extratoData, faturaData, contas: cts, categorias: cats, planoAno })
  const naoOcorre = idsQueNaoOcorrem(extratoData, contas, cats, m.ano, m.mes)
  const tt = totaisDoMes({ mes: m.mes, planoAno, categorias: cats, cartaoNomes: nomesDeCartao(contas), entradasMap, saidasMap, naoOcorre })
  const rot = `${m.mes + 1}/${m.ano}`
  t(`${rot}: despesa realizada = Radar`, perto(somaDe(h.saida.map(g => g.real[i])), tt.saida.real), [somaDe(h.saida.map(g => g.real[i])), tt.saida.real])
  t(`${rot}: despesa planejada = Radar`, perto(somaDe(h.saida.map(g => g.prev[i])), tt.saida.prev))
  t(`${rot}: receita realizada = Radar`, perto(somaDe(h.entrada.map(g => g.real[i])), tt.entrada.real))
  t(`${rot}: receita planejada = Radar`, perto(somaDe(h.entrada.map(g => g.prev[i])), tt.entrada.prev))
  // Linha a linha: cada categoria do Radar com valor aparece com o mesmo número.
  for (const l of tt.saida.linhas) {
    if (Math.abs(l.real) < 0.005 && Math.abs(l.prev) < 0.005) continue
    const achada = h.saida.flatMap(g => g.linhas).find(x => catKey(x.nome, x.descricao) === catKey(l.nome, l.descricao))
    t(`${rot}: ${catKey(l.nome, l.descricao)} igual ao Radar`, !!achada && perto(achada.real[i], l.real) && perto(achada.prev[i], l.prev),
      [achada?.real[i], l.real])
  }
})
for (const g of [...h.saida, ...h.entrada]) {
  janela.forEach((_, i) => {
    t(`grupo ${g.nome} = soma das categorias (${i})`, perto(g.real[i], somaDe(g.linhas.map(l => l.real[i]))) && perto(g.prev[i], somaDe(g.linhas.map(l => l.prev[i]))))
  })
  t(`grupo ${g.nome} tem categoria com valor`, g.linhas.every(l => l.real.some(v => Math.abs(v) > 0.004) || l.prev.some(v => Math.abs(v) > 0.004)))
}
t('"Outras" por último', h.saida.findIndex(g => g.nome === 'Outras') in { [-1]: 1, [h.saida.length - 1]: 1 })
t('média conta os zeros', perto(mediaDe([300, 0, 0]), 100))
t('média de nada é zero', mediaDe([]) === 0)

// ── C) A planilha segue igual ─────────────────────────────────────────
const rel = mesesDoRelatorio({ ano: 2026, ateMes: 10, extratoData, faturaData, contas: cts, categorias: cats, planos })
const novRel = rel[10]
const iNov = janela.findIndex(m => m.ano === 2026 && m.mes === 10)
t('nov/2026 na janela', iNov >= 0)
t('planilha de nov = Histórico de nov', perto(somaDe(novRel.saida.map(l => l.real)), somaDe(h.saida.map(g => g.real[iNov]))))

console.log(`prova142: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
