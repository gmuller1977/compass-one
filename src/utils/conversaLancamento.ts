import type { Categoria, Conta } from '../context/AppContext'
import { interpretarLancamento, type JaLancado, type LancamentoInterpretado } from './interpretarLancamento'
import { valorFalado } from './respostaFalada'

/**
 * A conversa do Lançar por voz (24/12/2026, pedido do Guilherme): "lançar
 * supermercado", "crédito XP", "50", "sim". Aqui moram a pergunta de cada passo
 * e a leitura da resposta; a tela só guarda o que já foi dito.
 */
export type PassoDaConversa = 'modo' | 'banco' | 'cartao' | 'valor' | 'confirmar'

export type RespostaDaConversa =
  | { tipo: 'sim' | 'nao' | 'cancelar' | 'nada' }
  /** Perguntou ou falou de outra categoria: a conversa recomeça nela. */
  | { tipo: 'outra'; lido: LancamentoInterpretado }
  | { tipo: 'dados'; lido: LancamentoInterpretado }

const palavras = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
const SIM = /^(sim|pode|isso|ok|okay|certo|claro|beleza|confirm\w*|registr\w*|lanc\w*|grav\w*)$/

/** `atual`: o que já está na tela, para "pode lançar os 50" não virar correção. */
export function lerResposta(
  passo: PassoDaConversa, frase: string, categorias: Categoria[], contas: Conta[],
  atual: { categoriaId: string; valor: number; contaId?: string }, hoje: Date = new Date(),
): RespostaDaConversa {
  const ps = palavras(frase)
  if (ps.some(p => /^(cancel\w*|esquec\w*)$/.test(p)) || ps.join(' ') === 'para' || ps.join(' ') === 'parar') return { tipo: 'cancelar' }
  let lido = interpretarLancamento(frase, categorias, contas, [], hoje)
  // "Sicredi" pode ser o banco ou o cartão: vale o que a pessoa já escolheu.
  if (!lido.forma && (passo === 'banco' || passo === 'cartao')) {
    const comModo = interpretarLancamento(`${passo === 'banco' ? 'débito' : 'crédito'} ${frase}`, categorias, contas, [], hoje)
    if (comModo.forma) lido = { ...lido, forma: comModo.forma }
  }
  const outraCategoria = lido.categoriaId !== undefined && lido.categoriaId !== atual.categoriaId
  if (lido.consulta && lido.categoriaId) return { tipo: 'outra', lido }

  const contaDita = lido.forma && (lido.forma.tipo === 'dinheiro' ? 'dinheiro' : lido.forma.contaId)
  const mudou = (lido.valor !== undefined && lido.valor !== atual.valor) || (contaDita !== undefined && contaDita !== atual.contaId)
    || (!contaDita && lido.modo !== undefined) || lido.parcelas > 1 || lido.quando !== 'hoje'
  if (passo === 'confirmar' && !mudou) {
    if (ps.some(p => p === 'nao')) return { tipo: 'nao' }
    if (ps.some(p => SIM.test(p))) return { tipo: 'sim' }
    return { tipo: 'nada' }
  }
  if (mudou) return { tipo: 'dados', lido }
  if (passo === 'modo' && outraCategoria) return { tipo: 'outra', lido }
  return { tipo: 'nada' }
}

/**
 * "Lançar 50" e, à pergunta "Em qual categoria?", "supermercado" (27/12/2026,
 * a ordem pedida pelo Guilherme): junta a resposta ao que já foi dito.
 */
export function juntarCategoria(
  antes: { frase: string; lido: LancamentoInterpretado }, frase: string,
  categorias: Categoria[], contas: Conta[], jaLancadas: JaLancado[] = [], hoje: Date = new Date(),
): LancamentoInterpretado | 'cancelar' {
  if (palavras(frase).some(p => /^(cancel\w*|esquec\w*)$/.test(p))) return 'cancelar'
  // "Recebi 50" e depois "vendas": a resposta sozinha não diz que é receita.
  const receita = palavras(antes.frase).some(p => /^(recebi|ganhei|caiu|entrou)$/.test(p))
  const novo = interpretarLancamento(receita ? `recebi ${frase}` : frase, categorias, contas, jaLancadas, hoje)
  const a = antes.lido
  const forma = novo.forma || novo.modo ? novo : a
  return {
    ...novo, valor: novo.valor ?? a.valor, forma: forma.forma, modo: forma.modo, pix: forma.pix,
    parcelas: novo.parcelas > 1 ? novo.parcelas : a.parcelas, quando: novo.quando !== 'hoje' ? novo.quando : a.quando,
    descricao: a.descricao || novo.descricao, consulta: a.consulta || novo.consulta,
  }
}

const lista = (nomes: string[]) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} ou ${nomes[nomes.length - 1]}`)

export function perguntaDoPasso(passo: Exclude<PassoDaConversa, 'confirmar'>, entrada: boolean, opcoes: string[] = []): string {
  if (passo === 'valor') return 'Qual o valor?'
  if (passo === 'modo' && !entrada) return 'Débito ou crédito?'
  const q = passo === 'cartao' ? 'Qual cartão?' : entrada ? 'Em qual conta entrou?' : 'De qual conta?'
  // Lista longa cansa de ouvir: ela está na tela.
  return opcoes.length > 1 && opcoes.length <= 4 ? `${q} ${lista(opcoes)}?` : q
}

/** Lê de volta tudo o que vai ser gravado, antes do "sim". */
export function perguntaDeConfirmar({ valor, categoria, conta, cartao, parcelas, quando }: {
  valor: number; categoria: string; conta: string; cartao: boolean; parcelas: number; quando: string
}): string {
  const dia = quando === 'hoje' ? '' : quando === 'ontem' ? ', ontem' : `, dia ${Number(quando.slice(8))}`
  return `${valorFalado(valor)} em ${categoria}, ${cartao ? `no cartão ${conta}` : conta}${cartao && parcelas > 1 ? `, em ${parcelas} vezes` : ''}${dia}. Posso lançar?`
}
