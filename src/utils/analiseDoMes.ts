import type { Categoria, Conta, DadosMes, PlanoAnoData } from '../context/AppContext'
import { cadastroDaLinha, type LinhaDoMes } from '../components/acompanhamento/evolucaoCalcs'
import { balancoDoPlano, type GrupoNoBalanco } from './balancoDoPlano'
import { mesesFechados, type MesRef } from './historicoPorCategoria'
import { aplicadoNoMes, isoDe, resumoDosInvestimentos } from './investimentos'
import { mesDaChegada } from './primeiroPlano'
import { mesDoRadar } from './relatorioPlanoRealizado'
import { memoriaDoRadar, saldoBancosEDinheiro, saldosPrevistosEmSerie, type CenarioPrevisao, type Deps } from './saldoConta'
import { fimDoPlanejamento } from './simulacaoCompra'

/**
 * "Análise do mês" (24/12/2026, pedido do Guilherme): um documento curto, que
 * qualquer pessoa entenda, com gráficos, comparativo e cenários, para ver na
 * tela ou guardar em PDF.
 *
 * Aqui moram os números E as frases: a tela e o PDF só desenham este objeto,
 * então os dois dizem sempre a mesma coisa.
 *
 * Nenhum número novo. Receitas, despesas e plano são as linhas do Radar
 * (`mesDoRadar`, a mesma passagem do Histórico e da planilha); o que passou do
 * plano é o `balancoDoPlano`; o saldo é a `memoriaDoRadar`; os cenários são
 * `saldosPrevistosEmSerie`, a série do Simulador, uma vez por cenário.
 *
 * Tom: mostra e explica, sem julgar, sem cobrar e sem prometer resultado.
 */

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const mesCurto = (m: MesRef) => `${MESES_CURTOS[m.mes]}/${String(m.ano).slice(2)}`
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Quantos meses o comparativo e a previsão mostram. */
const JANELA = 6
const MAX_GRUPOS = 5
const SEM_GRUPO = '__sem_grupo__'
const MEIO_CENTAVO = 0.005

export type GrupoDaAnalise = { nome: string; valor: number; /** Parte das despesas do mês, 0 a 100. */ pct: number }
export type MudancaDoGrupo = { nome: string; antes: number; agora: number; dif: number }
export type MesDoComparativo = MesRef & { rotulo: string; receitas: number; despesas: number; emAndamento: boolean }
export type CenarioDaAnalise = {
  id: CenarioPrevisao; nome: string; explica: string
  /** Com quanto o mês de hoje termina. */
  fimDoMes: number
  /** Com quanto termina o último mês da previsão. */
  fimDaPrevisao: number
}
export type Observacao = { tom: 'bom' | 'atencao' | 'neutro'; icone: string; titulo: string; texto: string }

export type AnaliseDoMes = MesRef & {
  /** "Novembro de 2026" */
  titulo: string
  nomeDoMes: string
  emAndamento: boolean
  /** "Mês fechado" ou "Até 24 de dezembro" */
  situacao: string
  vazio: boolean
  frase: string
  receitas: number
  despesas: number
  /** receitas − despesas: positivo sobrou, negativo faltou. */
  sobrou: number
  gastos: {
    grupos: GrupoDaAnalise[]
    fixas: number; variaveis: number; pctFixas: number
    frase: string
  }
  /** null: mês sem plano, ou o mês em que a pessoa chegou (não se julga). */
  plano: {
    receitas: { planejado: number; realizado: number }
    despesas: { planejado: number; realizado: number }
    passaram: GrupoNoBalanco[]
    abaixo: GrupoNoBalanco[]
    frase: string
  } | null
  saldo: {
    inicial: number
    /** Mês fechado: o fechamento. Mês em andamento: o saldo de hoje. */
    final: number
    investido: number
    /** final − inicial + investido, a régua do "guardou" do Planejamento. */
    guardou: number
    /** "Quanto quero guardar" do Planejamento. 0: sem meta. */
    meta: number
    frase: string
  }
  comparativo: {
    meses: MesDoComparativo[]
    mesAnterior: string | null
    mudancas: MudancaDoGrupo[]
    frase: string
  } | null
  cenarios: {
    lista: CenarioDaAnalise[]
    /** O cenário escolhido em Preferências: é o do gráfico. */
    escolhido: CenarioPrevisao
    meses: { ano: number; mes: number; rotulo: string; valor: number }[]
    mesDeHoje: string
    ultimoMes: string
    frase: string
  } | null
  observacoes: Observacao[]
}

export type DadosDaAnalise = Deps & {
  extratoData: Record<string, DadosMes>
  faturaData: Record<string, unknown>
  contas: Conta[]; categorias: Categoria[]
  planos: Record<number, PlanoAnoData>
}

export const reais = (v: number) =>
  `${v < -MEIO_CENTAVO ? '−' : ''}R$ ${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const somaReal = (ls: LinhaDoMes[]) => ls.reduce((s, l) => s + l.real, 0)
const somaPrev = (ls: LinhaDoMes[]) => ls.reduce((s, l) => s + l.prev, 0)
const nomeDoGrupo = (g: string) => (g === SEM_GRUPO ? 'Outras' : g)

/** Os meses que têm análise: os fechados com registro e o mês de hoje. */
export function mesesComAnalise(extratoData: Record<string, DadosMes>, hoje: Date = new Date()): MesRef[] {
  return [...mesesFechados(extratoData, hoje), { ano: hoje.getFullYear(), mes: hoje.getMonth() }]
}

/** Com que mês a tela abre: até o dia 5 quase não há o que analisar no mês de
 *  hoje, então abre no que acabou de fechar. */
export function mesDeAbertura(extratoData: Record<string, DadosMes>, hoje: Date = new Date()): MesRef {
  const meses = mesesComAnalise(extratoData, hoje)
  return hoje.getDate() <= 5 && meses.length > 1 ? meses[meses.length - 2] : meses[meses.length - 1]
}

function porGrupo(linhas: LinhaDoMes[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const l of linhas) m.set(l.grupo, (m.get(l.grupo) ?? 0) + l.real)
  return m
}

const EXPLICA: Record<CenarioPrevisao, { nome: string; explica: string }> = {
  pessimista: { nome: 'Pessimista', explica: 'Tudo o que foi planejado e ainda não saiu vai sair.' },
  moderado: { nome: 'Moderado', explica: 'O que passou numa categoria é compensado em outra do mesmo grupo.' },
  otimista: { nome: 'Otimista', explica: 'O que passou numa categoria é compensado em qualquer outra.' },
}

export function analiseDoMes(d: DadosDaAnalise, { ano, mes }: MesRef, hoje: Date = new Date()): AnaliseDoMes {
  const emAndamento = ano === hoje.getFullYear() && mes === hoje.getMonth()
  const nomeDoMes = MESES[mes]
  const radar = mesDoRadar({ ...d, ano, mes })
  const receitas = somaReal(radar.entrada)
  const despesas = somaReal(radar.saida)
  const sobrou = receitas - despesas
  const vazio = Math.abs(receitas) < MEIO_CENTAVO && Math.abs(despesas) < MEIO_CENTAVO

  // ── Para onde foi ─────────────────────────────────────────────────────
  const ordenados = [...porGrupo(radar.saida)]
    .map(([g, valor]) => ({ nome: nomeDoGrupo(g), valor }))
    .filter(g => Math.abs(g.valor) > MEIO_CENTAVO)
    .sort((a, b) => b.valor - a.valor)
  // Seis grupos cabem sem "Demais": juntar um só esconderia o nome à toa.
  const corte = ordenados.length > MAX_GRUPOS + 1 ? MAX_GRUPOS : ordenados.length
  const visiveis = ordenados.slice(0, corte)
  const resto = ordenados.slice(corte)
  if (resto.length) visiveis.push({ nome: `Outros ${resto.length} grupos`, valor: resto.reduce((s, g) => s + g.valor, 0) })
  const pctDe = (v: number) => (despesas > MEIO_CENTAVO ? Math.round((v / despesas) * 100) : 0)
  const grupos = visiveis.map(g => ({ ...g, pct: pctDe(g.valor) }))
  const fixas = radar.saida.filter(l => cadastroDaLinha(l, d.categorias)?.fixa).reduce((s, l) => s + l.real, 0)
  const pctFixas = Math.min(100, Math.max(0, pctDe(fixas)))
  const fraseGastos = grupos.length && despesas > MEIO_CENTAVO
    ? `A maior parte foi para ${grupos[0].nome}: ${grupos[0].pct} de cada 100 reais gastos.`
    : 'Nenhuma despesa neste mês.'

  // ── O plano ───────────────────────────────────────────────────────────
  const chegada = mesDaChegada(d.planos, ano, mes)
  const balanco = chegada ? null : balancoDoPlano(radar.saida)
  const difPlano = balanco?.diferenca ?? 0
  const plano = balanco && balanco.prev > MEIO_CENTAVO ? {
    receitas: { planejado: somaPrev(radar.entrada), realizado: receitas },
    despesas: { planejado: balanco.prev, realizado: balanco.gasto },
    passaram: balanco.passaram,
    abaixo: balanco.abaixo,
    frase: Math.abs(difPlano) < MEIO_CENTAVO ? 'As despesas ficaram iguais ao plano.'
      : difPlano < 0 ? `As despesas passaram do plano em ${reais(-difPlano)}.`
      : emAndamento ? `Até agora, as despesas estão ${reais(difPlano)} abaixo do plano. Contas que ainda vão ser pagas entram aqui quando saírem.`
      : `As despesas ficaram ${reais(difPlano)} abaixo do plano.`,
  } : null

  // ── O saldo e a meta ──────────────────────────────────────────────────
  const memoria = memoriaDoRadar(ano, mes, d, { hoje })
  const inicial = memoria.abertura
  const final = saldoBancosEDinheiro(ano, mes, d)
  const investido = aplicadoNoMes(d.contas, d.extratoData, ano, mes, isoDe(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()))
  const guardou = final - inicial + investido
  const meta = chegada ? 0 : d.planos[ano]?.objetivos?.[mes] ?? 0
  const verboGuardou = emAndamento ? 'Até agora, o' : 'O'
  const fraseSaldo = Math.abs(guardou) < MEIO_CENTAVO ? `${verboGuardou} saldo está igual ao do começo do mês.`
    : guardou > 0
      ? `${verboGuardou} que você tem cresceu ${reais(guardou)}${investido > MEIO_CENTAVO ? ', contando o que foi investido' : ''}.`
      : `${verboGuardou} que você tem diminuiu ${reais(-guardou)}.`

  // ── Comparado com os meses anteriores ─────────────────────────────────
  const anteriores = mesesFechados(d.extratoData, hoje).filter(m => m.ano * 12 + m.mes < ano * 12 + mes).slice(-(JANELA - 1))
  const radarAnt = anteriores.map(m => mesDoRadar({ ...d, ...m }))
  const mesesComp: MesDoComparativo[] = [
    ...anteriores.map((m, i) => ({ ...m, rotulo: mesCurto(m), receitas: somaReal(radarAnt[i].entrada), despesas: somaReal(radarAnt[i].saida), emAndamento: false })),
    { ano, mes, rotulo: mesCurto({ ano, mes }), receitas, despesas, emAndamento },
  ]
  const ultimo = radarAnt[radarAnt.length - 1]
  let comparativo: AnaliseDoMes['comparativo'] = null
  if (ultimo) {
    const mesAnterior = MESES[anteriores[anteriores.length - 1].mes]
    const antesDesp = somaReal(ultimo.saida)
    const difDesp = despesas - antesDesp
    const a = porGrupo(ultimo.saida), b = porGrupo(radar.saida)
    // Mês em andamento não se compara grupo a grupo com um mês inteiro.
    const mudancas = emAndamento ? [] : [...new Set([...a.keys(), ...b.keys()])]
      .map(g => ({ nome: nomeDoGrupo(g), antes: a.get(g) ?? 0, agora: b.get(g) ?? 0, dif: (b.get(g) ?? 0) - (a.get(g) ?? 0) }))
      .filter(m => Math.abs(m.dif) >= 1)
      .sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif)).slice(0, 3)
    comparativo = {
      meses: mesesComp, mesAnterior, mudancas,
      frase: emAndamento
        ? `${maiuscula(nomeDoMes)} ainda está em andamento: a linha dele mostra só o que já entrou e saiu.`
        : Math.abs(difDesp) < 1 ? `Você gastou praticamente o mesmo que em ${mesAnterior}.`
        : `Você gastou ${reais(Math.abs(difDesp))} a ${difDesp > 0 ? 'mais' : 'menos'} do que em ${mesAnterior}.`,
    }
  }

  // ── Os cenários, sempre a partir de hoje ──────────────────────────────
  // Só no mês de hoje e no que acabou de fechar: na análise de um mês antigo,
  // a previsão de agora não diria nada sobre ele.
  const hojeYm = hoje.getFullYear() * 12 + hoje.getMonth()
  const fim = fimDoPlanejamento(d.planos)
  const nMeses = fim ? Math.min(JANELA, fim.ano * 12 + fim.mes - hojeYm + 1) : 0
  let cenarios: AnaliseDoMes['cenarios'] = null
  if (nMeses > 0 && hojeYm - (ano * 12 + mes) <= 1) {
    const escolhido = d.cenarioPrevisao ?? 'pessimista'
    const ids: CenarioPrevisao[] = ['pessimista', 'moderado', 'otimista']
    const series = ids.map(id => saldosPrevistosEmSerie(nMeses, { ...d, cenarioPrevisao: id }, hoje))
    const refs = Array.from({ length: nMeses }, (_, i) => ({ ano: Math.floor((hojeYm + i) / 12), mes: (hojeYm + i) % 12 }))
    const serie = series[ids.indexOf(escolhido)]
    const ultimoRef = refs[nMeses - 1]
    const iguais = series.every(s => Math.abs(s[0] - series[0][0]) < MEIO_CENTAVO)
    const negativo = serie.findIndex(v => v < -MEIO_CENTAVO)
    cenarios = {
      escolhido,
      lista: ids.map((id, i) => ({ id, ...EXPLICA[id], fimDoMes: series[i][0], fimDaPrevisao: series[i][nMeses - 1] })),
      meses: refs.map((r, i) => ({ ...r, rotulo: mesCurto(r), valor: serie[i] })),
      mesDeHoje: MESES[hoje.getMonth()],
      ultimoMes: `${MESES[ultimoRef.mes]} de ${ultimoRef.ano}`,
      frase: `${iguais ? 'Hoje os três cenários dão o mesmo número, porque não há nada a compensar entre categorias. ' : ''}${
        negativo >= 0
          ? `Seguindo o plano, ${MESES[refs[negativo].mes]} é o primeiro mês que termina abaixo de zero.`
          : nMeses > 1 ? `Seguindo o plano, nenhum mês até ${MESES[ultimoRef.mes]} termina abaixo de zero.`
          : `O seu plano vai até ${MESES[ultimoRef.mes]}. Com mais meses planejados, a previsão vai mais longe.`}`,
    }
  }

  // ── O que vale observar ───────────────────────────────────────────────
  const observacoes: Observacao[] = []
  if (!vazio) {
    if (!emAndamento && meta > 0 && guardou >= meta - MEIO_CENTAVO) {
      observacoes.push({ tom: 'bom', icone: 'ti-target-arrow', titulo: 'Você guardou a sua meta',
        texto: `Queria guardar ${reais(meta)} e guardou ${reais(guardou)}. Dar um destino a esse valor, como uma reserva ou um objetivo, ajuda a mantê-lo guardado.` })
    } else if (sobrou > MEIO_CENTAVO && !emAndamento) {
      observacoes.push({ tom: 'bom', icone: 'ti-trending-up', titulo: 'Entrou mais do que saiu',
        texto: `De cada 100 reais recebidos, ${Math.round((sobrou / receitas) * 100)} não foram gastos em ${nomeDoMes}. É desse espaço que saem a reserva e os objetivos.` })
    }
    const negativo = cenarios?.meses.find(m => m.valor < -MEIO_CENTAVO)
    if (negativo) {
      observacoes.push({ tom: 'atencao', icone: 'ti-calendar-exclamation', titulo: `Olhe para ${MESES[negativo.mes]} com antecedência`,
        texto: `Pelo plano de hoje, ${MESES[negativo.mes]} de ${negativo.ano} termina com ${reais(negativo.valor)}. Vendo antes, há mais caminhos: adiar uma compra, rever um valor ou mudar uma data.` })
    }
    const maior = plano?.passaram[0]
    // Diferença miúda não vira observação: ela continua na lista do plano.
    if (maior && maior.valor >= Math.max(10, despesas * 0.01)) {
      // Em quantos dos meses do comparativo o mesmo grupo passou do plano.
      const vezes = radarAnt.filter(m => balancoDoPlano(m.saida)?.passaram.some(g => g.grupo === maior.grupo)).length + 1
      observacoes.push({ tom: 'atencao', icone: 'ti-adjustments', titulo: `Acima do plano: ${maior.nome}`,
        texto: vezes > 1
          ? `Foram ${reais(maior.valor)} acima, e isso aconteceu em ${vezes} dos últimos ${radarAnt.length + 1} meses. Quando se repete, o plano pode estar menor do que a sua vida real: ajustar o valor deixa a previsão mais certa.`
          : `Foram ${reais(maior.valor)} acima do planejado. Se foi algo só deste mês, o plano pode continuar como está.` })
    }
    // O fôlego: quantos meses de gastos o dinheiro disponível cobre.
    const base = (emAndamento ? mesesComp.slice(0, -1) : mesesComp).map(m => m.despesas).filter(v => v > MEIO_CENTAVO)
    const media = base.length ? base.reduce((s, v) => s + v, 0) / base.length : 0
    if (media > 0 && final > 0) {
      const ate = emAndamento ? isoDe(ano, mes, hoje.getDate()) : isoDe(ano, mes, new Date(ano, mes + 1, 0).getDate())
      const aplicado = Math.max(0, resumoDosInvestimentos(d.contas, d.extratoData, ate).total)
      const folego = (final + aplicado) / media
      const n = folego.toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: folego < 10 ? 1 : 0 })
      observacoes.push({ tom: 'neutro', icone: 'ti-shield-half', titulo: `Seu fôlego: ${n} ${folego < 1.95 ? 'mês' : 'meses'} de gastos`,
        texto: `É por quanto tempo o que você tem em bancos e dinheiro${aplicado > MEIO_CENTAVO ? ', mais os investimentos,' : ''} cobriria as suas despesas${base.length > 1 ? `, pela média de ${base.length} meses` : ''}. ${
          folego < 3 ? 'Uma reserva costuma ter de 3 a 6 meses, montada aos poucos.' : 'Uma reserva costuma ter de 3 a 6 meses.'}` })
    }
    if (!plano && !chegada) {
      observacoes.push({ tom: 'neutro', icone: 'ti-calendar-stats', titulo: 'Este mês não tinha um plano',
        texto: 'Com um planejamento, a análise também mostra o que saiu diferente do esperado e como os próximos meses podem terminar.' })
    }
  }

  const frase = vazio
    ? `Ainda não há lançamentos em ${nomeDoMes}.`
    : Math.abs(sobrou) < MEIO_CENTAVO
      ? `${emAndamento ? 'Até agora' : `Em ${nomeDoMes}`}, entrou e saiu o mesmo valor.`
      : emAndamento
        ? `Até agora, ${sobrou > 0 ? 'entraram' : 'saíram'} ${reais(Math.abs(sobrou))} a mais do que ${sobrou > 0 ? 'saíram' : 'entraram'}.`
        : `Em ${nomeDoMes}, ${sobrou > 0 ? 'sobraram' : 'faltaram'} ${reais(Math.abs(sobrou))}.`

  return {
    ano, mes, nomeDoMes, emAndamento, vazio, frase, receitas, despesas, sobrou,
    titulo: `${maiuscula(nomeDoMes)} de ${ano}`,
    situacao: emAndamento ? `Mês em andamento, até ${hoje.getDate()} de ${nomeDoMes}` : 'Mês fechado',
    gastos: { grupos, fixas, variaveis: despesas - fixas, pctFixas, frase: fraseGastos },
    plano,
    saldo: { inicial, final, investido, guardou, meta, frase: fraseSaldo },
    comparativo, cenarios, observacoes: observacoes.slice(0, 4),
  }
}

export const NOTA_DA_ANALISE =
  'As compras no cartão contam no mês em que a fatura vence, como no Radar. Por isso o que sobrou no mês pode ser diferente do quanto o saldo mudou. A previsão segue o seu planejamento e muda quando ele muda.'

/** Valor curto para o topo da coluna: "5,4 mil", "−1,2 mil". */
export const valorCurto = (v: number) => {
  const a = Math.abs(v), sinal = v < -0.5 ? '−' : ''
  if (a >= 999_950) return `${sinal}${(a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (a >= 1000) return `${sinal}${(a / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: a >= 99_950 ? 0 : 1 })} mil`
  return `${sinal}${Math.round(a)}`
}
