import type { Conta, Categoria } from '../context/AppContext'
import { ehContaDisponivel } from './saldoConta'

/**
 * Lê um lançamento falado (ou escrito): "gastei 47,50 no mercado no débito
 * do Sicredi", "350 em 3 vezes no Nubank, roupa", "vinte reais de padaria
 * ontem em dinheiro".
 *
 * Não grava nada: PREENCHE o Lançar do celular, e a pessoa confirma. Sem IA,
 * de propósito: a frase é lida no aparelho. O que faltar (categoria, conta) a
 * tela pergunta; na dúvida entre duas, devolve as duas e nunca escolhe.
 *
 * A categoria sai, nesta ordem, do nome, da variante, do que a pessoa já
 * lançou com aquela descrição ("ifood"), de um pedaço do nome e, por último,
 * de palavras comuns (gasolina → Combustível).
 */
export type LancamentoInterpretado = {
  valor?: number
  /** Só quando não há dúvida. */
  categoriaId?: string
  /** Empate entre categorias (Seguro · Civic e Seguro · March): a pessoa escolhe. */
  candidatas: string[]
  /** A frase falou de uma conta FIXA: ela se paga em "Contas da semana", não se lança de novo. */
  fixaId?: string
  forma?: { tipo: 'banco' | 'cartao'; contaId: string } | { tipo: 'dinheiro' }
  /** Disse débito/pix ou crédito, mas não de qual conta ou cartão. */
  modo?: 'debito' | 'credito'
  pix?: boolean
  /** 'hoje', 'ontem' ou 'aaaa-mm-dd', como em `dataDoLancamento`. */
  quando: string
  parcelas: number
  descricao: string
  /** Pergunta ("quanto tenho disponível no mercado?"): mostra o disponível, não lança. */
  consulta?: boolean
}

/** O que já foi lançado: a descrição ensina a categoria. Mais recente primeiro. */
export type JaLancado = { descricao: string; categoria: string; subCategoria?: string }

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const palavras = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean)
const raiz = (p: string) => (p.length > 3 ? p.replace(/s$/, '') : p)
const LIGACAO = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'a', 'o', 'as', 'os', 'com', 'em', 'no', 'na', 'nos', 'nas',
  'para', 'pra', 'pro', 'por', 'pelo', 'pela', 'um', 'uma', 'ao'])
const DESCARTAR = new Set([...LIGACAO, 'gastei', 'gasto', 'paguei', 'comprei', 'recebi', 'ganhei', 'caiu', 'lancar', 'lance', 'lanca', 'lancei',
  'anotar', 'anota', 'anote', 'coloca', 'reais', 'real', 'r$', 'rs', 'centavos', 'centavo', 'hoje', 'eu', 'foi', 'foram', 'que', 'conta', 'compra',
  'banco', 'valor', 'parcelado', 'parcelada', 'parcelei', 'usando', 'meu', 'minha', 'x', 'vista', 'categoria', 'passei',
  'pagar', 'gastar', 'comprar', 'registrar', 'registra', 'registre', 'adicionar', 'adiciona', 'adicione', 'colocar', 'coloque', 'incluir', 'inclui', 'inclua'])

// ── Números ──
const UNIDADES: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
  treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
}
const DEZENAS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 }
const CENTENAS: Record<string, number> = {
  cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400,
  quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700,
  oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900,
}

type Tok = { orig: string; n: string; num?: number; usado?: boolean }

/** Número por extenso a partir de `i`: [valor, quantas palavras], ou null. */
function porExtenso(ts: Tok[], i: number): [number, number] | null {
  // `teto`: a próxima palavra tem de ser de uma ordem menor. É o que separa
  // "quarenta e sete e cinquenta" em 47 e 50.
  let total = 0, parte = 0, teto = Infinity, j = i, achou = false
  for (;;) {
    const k = achou && ts[j]?.n === 'e' ? j + 1 : j
    const p = ts[k]?.n
    if (p === undefined) break
    if (p === 'mil' && total === 0) { total = (parte || 1) * 1000; parte = 0; teto = Infinity; j = k + 1; achou = true; continue }
    const [v, ordem] = CENTENAS[p] ? [CENTENAS[p], 100] : DEZENAS[p] ? [DEZENAS[p], 10] : UNIDADES[p] ? [UNIDADES[p], 1] : [0, 0]
    // "cento e quinze": as unidades de 10 a 19 não vêm depois de dezena.
    if (!v || ordem >= teto || (v >= 10 && ordem === 1 && teto <= 10)) break
    parte += v; teto = ordem; j = k + 1; achou = true
  }
  return achou ? [total + parte, j - i] : null
}

function emAlgarismos(t: string): number | undefined {
  const s = t.replace(/^r\$/, '')
  if (!/^\d{1,3}(\.\d{3})+(,\d{1,2})?$|^\d+(,\d{1,2})?$|^\d+\.\d{1,2}$/.test(s)) return undefined
  // "1.200" é milhar; "32.90" (transcrição em inglês) é centavo.
  const v = /^\d+\.\d{1,2}$/.test(s) ? Number(s) : Number(s.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(v) ? v : undefined
}

function separar(entrada: string): Tok[] {
  const crus: Tok[] = entrada.replace(/r\$\s*/gi, ' r$ ').replace(/(^|[^\d\s]\s+)x p(?=\s|$)/gi, '$1XP').replace(/[!?;:"“”()]/g, ' ').replace(/(\d)\s*[x×](?=\s|$|\d)/gi, '$1 x ')
    .split(/\s+/).map(o => o.replace(/[.,]+$/, '')).filter(Boolean).map(orig => ({ orig, n: norm(orig) }))
  const ts: Tok[] = []
  for (let i = 0; i < crus.length; i++) {
    const alg = emAlgarismos(crus[i].n)
    if (alg !== undefined) {
      const mil = crus[i + 1]?.n === 'mil'
      ts.push({ ...crus[i], num: mil ? alg * 1000 : alg })
      if (mil) i++
      continue
    }
    const ext = porExtenso(crus, i)
    // "um lanche": artigo, não número, a não ser em "um real" / "uma vez".
    const artigo = ext?.[1] === 1 && ext[0] === 1 && !/^(real|vez)$/.test(crus[i + 1]?.n ?? '')
    if (ext && !artigo) {
      ts.push({ orig: crus.slice(i, i + ext[1]).map(t => t.orig).join(' '), n: String(ext[0]), num: ext[0] })
      i += ext[1] - 1
    } else ts.push(crus[i])
  }
  return ts
}

const ehInteiro = (v: number | undefined, min: number, max: number): v is number => v !== undefined && Number.isInteger(v) && v >= min && v <= max

/** Índice da sequência de palavras nos tokens ainda livres, ou -1. */
function acharFrase(ts: Tok[], frase: string[]): number {
  if (!frase.length) return -1
  return ts.findIndex((_, i) => frase.every((p, k) => ts[i + k] && !ts[i + k].usado && raiz(ts[i + k].n) === raiz(p)))
}
const usar = (ts: Tok[], i: number, quantos: number) => { for (let k = i; k < i + quantos; k++) if (ts[k]) ts[k].usado = true }

const ddmmaaaa = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function lerData(ts: Tok[], hoje: Date): string {
  const i = ts.findIndex(t => t.n === 'ontem' || t.n === 'anteontem')
  if (i >= 0) {
    ts[i].usado = true
    return ts[i].n === 'ontem' ? 'ontem' : ddmmaaaa(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 2))
  }
  const d = ts.findIndex((t, k) => t.n === 'dia' && ehInteiro(ts[k + 1]?.num, 1, 31))
  if (d < 0) return 'hoje'
  const dia = ts[d + 1].num!
  // "dia 28" dito no dia 5 é o do mês passado: lançamento nunca é futuro.
  const mes = dia > hoje.getDate() ? hoje.getMonth() - 1 : hoje.getMonth()
  const data = new Date(hoje.getFullYear(), mes, dia)
  if (data.getDate() !== dia) return 'hoje'
  usar(ts, d, 2)
  return dia === hoje.getDate() ? 'hoje' : ddmmaaaa(data)
}

function lerParcelas(ts: Tok[]): { parcelas: number; porParcela?: number } {
  const i = ts.findIndex((t, k) => ehInteiro(t.num, 1, 24) && /^(x|vez|vezes|parcelas?)$/.test(ts[k + 1]?.n ?? ''))
  if (i < 0) return { parcelas: 1 }
  const n = ts[i].num!
  usar(ts, i, 2)
  // "3 vezes de 50": 50 é a parcela, e o Lançar trabalha com o total.
  let k = i + 2
  if (ts[k]?.n !== 'de') return { parcelas: n }
  k++
  if (ts[k]?.n === 'r$') k++
  if (ts[k]?.num === undefined) return { parcelas: n }
  const v = lerValorEm(ts, k)
  return { parcelas: n, porParcela: v }
}

/** O valor no token `i`, com os centavos ditos à parte ("47 reais e 50 centavos", "47 e 50"). */
function lerValorEm(ts: Tok[], i: number): number {
  let v = ts[i].num!
  ts[i].usado = true
  if (/^centavos?$/.test(ts[i + 1]?.n ?? '')) return v / 100
  if (!Number.isInteger(v)) return v
  let k = i + 1
  if (/^(reais|real)$/.test(ts[k]?.n ?? '')) k++
  if (ts[k]?.n === 'e') k++; else if (k === i + 1) return v
  const c = ts[k]
  if (c && !c.usado && ehInteiro(c.num, 1, 99) && (/^centavos?$/.test(ts[k + 1]?.n ?? '') || c.num >= 10)) {
    v += c.num / 100
    c.usado = true
  }
  return v
}

function lerValor(ts: Tok[]): number | undefined {
  const livres = ts.map((_, i) => i).filter(i => !ts[i].usado && (ts[i].num ?? 0) > 0)
  if (!livres.length) return undefined
  // "2 pizzas 80 reais": vale o que tem R$ ou "reais"; depois o que tem
  // centavos; senão o maior.
  const comMoeda = livres.find(i => ts[i - 1]?.n === 'r$' || /^(reais|real|centavos?)$/.test(ts[i + 1]?.n ?? ''))
  const quebrado = livres.find(i => !Number.isInteger(ts[i].num))
  // "47 e 50": reais e centavos.
  const par = livres.find(i => Number.isInteger(ts[i].num) && ts[i + 1]?.n === 'e' && ehInteiro(ts[i + 2]?.num, 10, 99))
  const i = comMoeda ?? quebrado ?? par ?? livres.reduce((a, b) => (ts[b].num! > ts[a].num! ? b : a))
  return Math.round(lerValorEm(ts, i) * 100) / 100
}

function lerForma(ts: Tok[], contas: Conta[], parcelas: number): Pick<LancamentoInterpretado, 'forma' | 'modo' | 'pix'> {
  const tem = (re: RegExp) => { const l = ts.filter(t => !t.usado && re.test(t.n)); l.forEach(t => { t.usado = true }); return l.length > 0 }
  const pix = tem(/^pix$/)
  const debito = tem(/^debito$/) || pix
  const credito = tem(/^credito$/)
  const cartao = tem(/^cartao$/)
  const dinheiro = tem(/^(dinheiro|especie)$/)
  const modo = debito ? 'debito' as const : credito || cartao || parcelas > 1 ? 'credito' as const : undefined
  if (dinheiro && !modo) return { forma: { tipo: 'dinheiro' } }

  const usaveis = contas.filter(c => c.tipo === 'cartao' || ehContaDisponivel(c))
  const doModo = usaveis.filter(c => !modo || (modo === 'credito') === (c.tipo === 'cartao'))
  const ditas: { c: Conta; tam: number }[] = []
  const achados: [number, number][] = []
  for (const c of usaveis) {
    let tam = 0
    for (const nome of [c.apelido, c.nome, c.banco]) {
      // "Banco do Brasil" também se diz "Brasil"; "Itaú Personnalité", "Itaú".
      const ps = palavras(nome ?? '').filter(p => !/^(banco|cartao|conta)$/.test(p) && !LIGACAO.has(p))
      const i = acharFrase(ts, ps)
      if (i >= 0) { achados.push([i, ps.length]); tam = Math.max(tam, ps.length) }
    }
    if (tam) ditas.push({ c, tam })
  }
  achados.forEach(([i, n]) => usar(ts, i, n))
  const maior = Math.max(0, ...ditas.map(d => d.tam))
  const nomeadas = ditas.filter(d => d.tam === maior).map(d => d.c).filter(c => doModo.includes(c))
  // Sem nome, "no crédito" só decide quando há um cartão só.
  const opcoes = ditas.length ? nomeadas : modo ? doModo : []
  if (opcoes.length !== 1) return { modo, pix }
  const c = opcoes[0]
  return { forma: { tipo: c.tipo === 'cartao' ? 'cartao' : 'banco', contaId: c.id }, modo, pix }
}

/** Palavras do dia a dia → pedaços de nomes de categoria, na ordem de preferência. */
const COMUNS: [RegExp, string[]][] = [
  [/^(mercado|supermercado|mercadinho|atacadao|feira|hortifruti|sacolao|acougue)$/, ['mercado', 'supermercado', 'feira', 'alimentacao']],
  [/^(padaria|pao|cafe|lanche|lanchonete|almoco|janta|jantar|restaurante|pizza|pizzaria|hamburguer|ifood|delivery|bar)$/,
    ['restaurante', 'lanche', 'alimentacao', 'mercado', 'lazer']],
  [/^(gasolina|etanol|alcool|diesel|posto|abasteci|combustivel)$/, ['combustivel', 'gasolina', 'transporte', 'carro']],
  [/^(uber|taxi|onibus|metro|estacionamento|pedagio|passagem)$/, ['uber', 'transporte', 'mobilidade', 'carro']],
  [/^(farmacia|remedio|medico|consulta|dentista|exame)$/, ['farmacia', 'saude']],
  [/^(cinema|show|teatro|parque|passeio)$/, ['lazer', 'diversao', 'entretenimento']],
  [/^(roupa|sapato|tenis|camisa|calca|vestido)$/, ['vestuario', 'roupa']],
  [/^(cabelo|cabeleireiro|barbeiro|barbearia|manicure|unha|salao)$/, ['cuidado', 'beleza', 'pessoal']],
  [/^(racao|veterinario|petshop|pet)$/, ['pet', 'animal', 'animai']],
  [/^(livro|curso|escola|material)$/, ['educacao', 'curso', 'livro']],
  [/^(presente)$/, ['presente']],
]

function lerCategoria(
  ts: Tok[], categorias: Categoria[], contas: Conta[], historico: JaLancado[], entrada: boolean,
): Pick<LancamentoInterpretado, 'categoriaId' | 'candidatas' | 'fixaId'> {
  const cartoes = new Set(contas.filter(c => c.tipo === 'cartao').map(c => norm(c.nome)))
  const ativas = categorias.filter(c => c.ativa && (c.tipo === 'entrada') === entrada && !cartoes.has(norm(c.nome)))
  const livres = () => ts.filter(t => !t.usado && t.num === undefined && !LIGACAO.has(t.n)).map(t => raiz(t.n))
  const ditas = new Set(livres())
  const sig = (s?: string) => palavras(s ?? '').filter(p => !LIGACAO.has(p)).map(raiz)
  const todas = (ps: string[]) => ps.length > 0 && ps.every(p => ditas.has(p))

  // A descrição mais longa já lançada que aparece inteira na frase.
  let doHistorico: JaLancado | undefined, tamHist = 0
  for (const h of historico) {
    const ps = sig(h.descricao)
    if (norm(h.descricao) === norm(h.categoria) || !todas(ps)) continue
    const tam = ps.join('').length
    if (tam > tamHist) { doHistorico = h; tamHist = tam }
  }

  const nota = (c: Categoria): number => {
    const nome = sig(c.nome), variante = sig(c.descricao)
    if (todas(nome)) return 1000 + nome.join('').length + (todas(variante) ? 200 : c.descricao ? 0 : 100)
    if (todas(variante)) return 800
    if (doHistorico && doHistorico.categoria === c.nome && (doHistorico.subCategoria ?? '') === (c.descricao ?? '')) return 700
    if (nome.some(p => p.length >= 4 && ditas.has(p))) return 500
    // "mercado" dito, "Supermercado" no cadastro.
    if (nome.some(p => [...ditas].some(d => d.length >= 5 && p.length > d.length && p.endsWith(d)))) return 450
    for (const [re, alvos] of COMUNS) {
      if (![...ditas].some(d => re.test(d))) continue
      const i = alvos.findIndex(a => [...nome, ...variante].includes(raiz(a)))
      if (i >= 0) return 300 - i
    }
    return 0
  }
  const notas = ativas.map(c => ({ c, v: nota(c) })).filter(x => x.v > 0)
  if (!notas.length) return { candidatas: [] }
  const melhor = Math.max(...notas.map(x => x.v))
  const topo = notas.filter(x => x.v === melhor).map(x => x.c)
  const variaveis = topo.filter(c => !c.fixa || c.pinQuick)
  if (!variaveis.length) return { candidatas: [], fixaId: topo[0].id }
  if (variaveis.length > 1) return { candidatas: variaveis.map(c => c.id) }

  const c = variaveis[0]
  // O nome dito sai da descrição; "ifood" ou "gasolina" ficam nela.
  if (melhor >= 1000) for (const p of [...sig(c.nome), ...sig(c.descricao)]) ts.forEach(t => { if (raiz(t.n) === p) t.usado = true })
  return { categoriaId: c.id, candidatas: [] }
}

export function interpretarLancamento(
  entrada: string, categorias: Categoria[], contas: Conta[], historico: JaLancado[] = [], hoje: Date = new Date(),
): LancamentoInterpretado {
  const ts = separar(entrada)
  const receita = ts.some(t => /^(recebi|ganhei|caiu|entrou)$/.test(t.n))
  const consulta = ts.some(t => /^(quanto|quantos|disponivel|sobrou|sobra)$/.test(t.n))
  const quando = lerData(ts, hoje)
  const { parcelas, porParcela } = lerParcelas(ts)
  const valor = porParcela !== undefined ? Math.round(porParcela * parcelas * 100) / 100 : lerValor(ts)
  const forma = lerForma(ts, contas, parcelas)
  let cat = lerCategoria(ts, categorias, contas, historico, receita)
  // "salário 3000" sem "recebi" ainda acha a receita.
  if (!receita && !cat.categoriaId && !cat.candidatas.length && !cat.fixaId) cat = lerCategoria(ts, categorias, contas, [], true)
  const resto = ts.filter(t => !t.usado && !/^(reais|real|r\$|centavos?)$/.test(t.n))
  // Ligação só no meio ("pão de queijo"), nunca nas pontas.
  const util = (t: Tok) => !DESCARTAR.has(t.n) && t.num === undefined
  const de = resto.findIndex(util), ate = resto.findLastIndex(util)
  const descricao = de < 0 ? '' : resto.slice(de, ate + 1).filter(t => !DESCARTAR.has(t.n) || LIGACAO.has(t.n)).map(t => t.orig).join(' ')
  return {
    ...(valor ? { valor } : {}), ...cat, ...forma, quando, parcelas,
    // Numa pergunta, o que sobra da frase não descreve gasto nenhum.
    descricao: consulta ? '' : descricao.charAt(0).toUpperCase() + descricao.slice(1),
    ...(consulta ? { consulta } : {}),
  }
}

/** As descrições já lançadas no banco, no dinheiro e no cartão, da mais recente para a mais antiga. */
export function descricoesJaLancadas(...fontes: Record<string, unknown>[]): JaLancado[] {
  const meses = fontes.flatMap(f => Object.entries(f)).map(([k, dm]) => ({ mes: k.slice(-7), dm }))
    .sort((a, b) => b.mes.localeCompare(a.mes))
  const vistos = new Set<string>(), out: JaLancado[] = []
  for (const { dm } of meses) {
    const dias = (dm as { lancamentos?: Record<string, JaLancado[]> } | undefined)?.lancamentos ?? {}
    for (const l of Object.values(dias).flat().reverse()) {
      const k = norm(l?.descricao ?? '')
      if (!k || !l.categoria || vistos.has(k)) continue
      vistos.add(k)
      out.push({ descricao: l.descricao, categoria: l.categoria, subCategoria: l.subCategoria })
    }
  }
  return out
}
