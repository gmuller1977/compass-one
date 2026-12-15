import type { Categoria, TipoCategoria } from '../context/AppContext'
import { CATEGORIAS_PADRAO, GRUPOS_PADRAO } from '../data/categoriasPadrao'
import { buscarCategoria } from './categoriaIcone'

/**
 * Criar categoria a partir do próprio lançamento.
 *
 * Uma categoria tem doze campos e o usuário digita UM. Todos os outros já
 * estão na tela em que ele está: o tipo é entrada ou saída do formulário, o
 * movimento é banco ou dinheiro conforme a aba, a conta é a que ele está
 * lançando. Pedir ícone, cor, grupo e forma de pagamento na hora é cobrar a
 * conclusão antes da observação — e cada campo a mais é uma chance de
 * abandonar o registro, que é a tarefa do dia a dia.
 *
 * `fixa` sai sempre falso. Não se sabe se algo se repete todo mês a partir de
 * um gasto só; essa pergunta pertence ao fechamento do mês, quando ele já viu
 * o gasto acontecer.
 *
 * Ícone, cor e grupo saem do casamento com `CATEGORIAS_PADRAO` — "mercado"
 * traz 🛒 e "Alimentação". Sem casamento, o neutro: a categoria nasce em
 * "Outros" e ele reclassifica depois se quiser.
 */

export type Recusa = { erro: string }

/** O contexto que o formulário já tem e não precisa ser perguntado. */
export type Contexto = {
  tipo: TipoCategoria
  /** A aba do dinheiro cria categoria de dinheiro; o extrato, de banco. */
  isDinheiro: boolean
  /** A conta em que ele está lançando. Ignorada no dinheiro e no cartão. */
  contaId?: string
  /** A fatura do cartão cria categoria de cartão (sem conta de débito). */
  isCartao?: boolean
  categorias: Categoria[]
  /** Nomes dos cartões cadastrados: categoria com o nome deles é a fatura. */
  nomesCartoes?: string[]
  /**
   * Grupo escolhido na caixa. Vence a sugestão — o campo nasce preenchido
   * com ela, então quando os dois diferem é porque o usuário trocou de
   * propósito. Vazio ou ausente, vale a sugestão.
   */
  grupo?: string
}

/**
 * Os grupos que a caixa oferece: os padrão mais os que o usuário já criou,
 * SÓ do tipo da categoria. Sem isso, quem inventou "Filhos" em Configurações
 * não o encontraria aqui e criaria um segundo grupo com o mesmo propósito.
 *
 * Receita só vê grupo de receita (15/12/2026, relatado pelo Guilherme: "Nova
 * receita" oferecia "Outros", "Moradia"…). A regra é a de Configurações: um
 * grupo é do tipo quando tem categoria daquele tipo; grupo sem categoria
 * nenhuma é de despesa (os padrão são), menos "Renda", que é de receita.
 * "Cartão de Crédito" nunca: a fatura não é categoria.
 */
export function gruposDisponiveis(categorias: Categoria[], tipo: TipoCategoria = 'saida'): string[] {
  const todos = new Set<string>(GRUPOS_PADRAO)
  for (const c of categorias) if (c.grupo?.trim()) todos.add(c.grupo.trim())
  const tipoDoPadrao = (g: string) =>
    CATEGORIAS_PADRAO.some(c => c.grupo === g && c.tipo === 'entrada') ? 'entrada' : 'saida'
  const doTipo = (g: string) => {
    const usadas = categorias.filter(c => c.grupo?.trim() === g && c.ativa)
    if (usadas.length) return usadas.some(c => c.tipo === tipo)
    return tipoDoPadrao(g) === tipo
  }
  return [...todos]
    .filter(g => g !== 'Cartão de Crédito' && doTipo(g))
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

/** Grupo de quem não foi reconhecido: "Outros" na despesa, "Renda" na receita. */
export const grupoNeutro = (tipo: TipoCategoria) => tipo === 'entrada' ? 'Renda' : 'Outros'

const normalizar = (s: string) =>
  s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function novoId() {
  return `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

/**
 * A sugestão padrão de mesmo nome, se existir. É daqui que vêm ícone, cor e
 * grupo — e só do MESMO tipo: "salário" de entrada não empresta nada para uma
 * despesa homônima.
 */
function sugestaoDe(nome: string, tipo: TipoCategoria) {
  const alvo = normalizar(nome)
  return CATEGORIAS_PADRAO.find(c => c.tipo === tipo && normalizar(c.nome) === alvo)
}

/**
 * O nome é a FATURA do cartão, e não um gasto ("Cartão de crédito", "Fatura
 * Nubank", o nome do próprio cartão). Isso não pode virar categoria
 * (18/10/2026, Guilherme: "ela não pode existir"): a fatura entra pelo
 * cartão, e as compras dela já estão nas categorias do que foi comprado.
 * Uma categoria assim contaria a mesma compra duas vezes. "Anuidade do
 * cartão" é gasto de verdade e passa.
 */
export function ehFaturaDoCartao(nomeCru: string, nomesCartoes: string[] = []): boolean {
  const n = normalizar(nomeCru).replace(/\s+/g, ' ')
  if (!n) return false
  if (/^(a |minha |meu )?(fatura|cartao|cartoes)\b/.test(n)) return true
  return nomesCartoes.some(c => normalizar(c) && normalizar(c) === n)
}

export const MSG_FATURA_NAO_E_CATEGORIA =
  'Cartão de crédito é uma forma de pagamento, não uma categoria. O cartão se cadastra em Configurações › Cartões, e cada compra entra na categoria do que foi comprado (mercado, farmácia…).'

export function montarCategoria(nomeCru: string, ctx: Contexto): Categoria | Recusa {
  const nome = nomeCru.trim().replace(/\s+/g, ' ')
  if (!nome) return { erro: 'Dê um nome à categoria.' }
  if (nome.length > 40) return { erro: 'Nome muito longo — até 40 caracteres.' }
  if (ehFaturaDoCartao(nome, ctx.nomesCartoes)) return { erro: MSG_FATURA_NAO_E_CATEGORIA }

  // buscarCategoria já normaliza acento e caixa, então "mercado" encontra
  // "Mercado". Sinônimo ele não pega: "supermercado" nasce como categoria
  // nova, e juntar as duas é assunto do fechamento do mês.
  const existente = buscarCategoria(ctx.categorias, nome)
  if (existente) {
    return existente.tipo === ctx.tipo
      ? { erro: `"${existente.nome}" já existe. É só escolher na lista.` }
      : { erro: `Já existe "${existente.nome}" como ${existente.tipo === 'entrada' ? 'receita' : 'despesa'}.` }
  }

  const sug = sugestaoDe(nome, ctx.tipo)

  return {
    id: novoId(),
    nome: sug?.nome ?? nome,
    tipo: ctx.tipo,
    fixa: false,
    ativa: true,
    tipoMovimento: ctx.isCartao ? 'cartao' : ctx.isDinheiro ? 'dinheiro' : 'banco',
    contaDebitoId: ctx.isDinheiro || ctx.isCartao ? undefined : ctx.contaId,
    icone: sug?.icone ?? '📁',
    cor: sug?.cor ?? '#6b7280',
    grupo: ctx.grupo?.trim() || sug?.grupo || grupoNeutro(ctx.tipo),
  }
}

/** O que a caixa mostra antes de confirmar: como a categoria vai nascer. */
export function previaDe(nomeCru: string, tipo: TipoCategoria) {
  const sug = sugestaoDe(nomeCru, tipo)
  return {
    icone: sug?.icone ?? '📁',
    grupo: sug?.grupo ?? grupoNeutro(tipo),
    reconhecida: !!sug,
  }
}
