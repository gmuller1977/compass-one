import type { Categoria, PlanoCat } from '../../context/AppContext'
import { juntarNaMae, maeDe } from '../../utils/categoriaMae'
import { ehZero } from '../../utils/moeda'
import type { CatReal } from './AcShared'

/** Linha do plano. O plano já carrega descricao (variante) e grupo vindos do cadastro. */
export type PlanCat = { nome: string; v: number[]; descricao?: string; grupo?: string }
export type CatComDesc = { nome: string; v: number[]; descricao: string }

const SEM_GRUPO = '__sem_grupo__'

/**
 * Normaliza nome/variante antes de virar chave. Espaco sobrando no cadastro
 * ("Civic " vs "Civic") renderiza identico na tela mas gerava duas chaves
 * distintas — e a categoria aparecia duplicada no radar.
 */
export function norm(s?: string) { return (s ?? '').trim() }

/** Chave composta (nome + variante) usada nas chaves do realMap. */
export function catKey(nome: string, descricao?: string) {
  const d = norm(descricao)
  return d ? `${norm(nome)}||${d}` : norm(nome)
}

/**
 * Transferência entre contas próprias — `lancar()` grava os DOIS lados com esta
 * categoria literal, que nunca foi um cadastro.
 *
 * Quem filtra é o `realizadoMes`, na origem: ela não entra no realizado, então
 * não existe linha nem grupo para ela em tela nenhuma. O dinheiro que ela move
 * aparece no saldo inicial e final das contas, que é o que precisa bater entre
 * o Radar e o extrato.
 */
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

export function ehTransferencia(nome: string) {
  return semAcento(norm(nome).toLowerCase()) === 'transferencia'
}

export function splitCatKey(key: string): { nome: string; descricao: string } {
  const i = key.indexOf('||')
  return i === -1
    ? { nome: key, descricao: '' }
    : { nome: key.slice(0, i), descricao: key.slice(i + 2) }
}

/**
 * Chave do realMap que corresponde a uma categoria (nome + variante).
 * - Variante explícita casa só com a chave exata — nunca cai no nome puro,
 *   senão somaria o realizado de outra variante.
 * - Sem variante, aceita a chave única do nome: espelha a inferência de
 *   variante única feita ao montar o realMap (resolverSub).
 * - MAS não quando existe a categoria SEM variante, ativa: aí a linha sem
 *   variante é dela, e o gasto da variante é da variante. Corrigido em
 *   09/10/2026: com "Academia", "Academia · Martin" e "· Gui" cadastradas, o
 *   gasto do Martin caía no plano da Academia nos meses em que só ele gastou
 *   — a mesma compra mudava de linha conforme o Gui gastava ou não —, e com
 *   plano nas duas linhas os mesmos 100 apareciam nas duas e o grupo somava
 *   200.
 */
export function resolverRealKey(
  realMap: Record<string, unknown>,
  nome: string,
  descricao: string | undefined,
  categorias: Categoria[],
): string | undefined {
  const exata = catKey(nome, descricao)
  if (exata in realMap) return exata
  if (norm(descricao)) return undefined
  const doNome = Object.keys(realMap).filter(k => norm(splitCatKey(k).nome) === norm(nome))
  if (doNome.length !== 1) return undefined
  const temCategoriaSemVariante = categorias.some(c => c.ativa && norm(c.nome) === norm(nome) && !norm(c.descricao))
  return temCategoriaSemVariante ? undefined : doNome[0]
}

/**
 * Variante de um lancamento. O lancamento novo ja grava subCategoria; o antigo
 * nao tem, e ai so da para inferir quando a categoria tem UMA variante ativa —
 * com duas, chutar somaria no lugar errado.
 *
 * Existe uma copia local desta funcao em RadarFinanceiro. Ficou la de
 * proposito: a tela funciona e nao vale mexer agora.
 */
export function resolverSub(
  categorias: Categoria[],
  nome: string,
  tipo: 'entrada' | 'saida',
  sub?: string,
): string | undefined {
  if (norm(sub)) return norm(sub)
  const variantes = categorias.filter(
    c => norm(c.nome) === norm(nome) && c.tipo === tipo && c.ativa && norm(c.descricao),
  )
  return variantes.length === 1 ? norm(variantes[0].descricao) : undefined
}

/**
 * Linha do plano correspondente a uma categoria.
 *
 * Casa pelo par (nome, variante). O fallback pelo nome puro so entra quando
 * existe UMA linha com aquele nome — plano antigo, gravado antes das
 * variantes, que resolverPlanCats exibe com a variante inferida. Exigir o
 * par exato ali fazia a categoria aparecer com previsto e sem realizado.
 *
 * Com duas linhas de mesmo nome nao ha fallback: escolher uma somaria no
 * lugar errado.
 */
export function acharPlanCat<T extends { nome: string; descricao?: string }>(
  cats: T[] | undefined,
  nome: string,
  descricao?: string,
): T | undefined {
  if (!cats) return undefined
  const alvo = catKey(nome, descricao)
  const exato = cats.find(c => catKey(c.nome, c.descricao) === alvo)
  if (exato) return exato
  const doNome = cats.filter(c => norm(c.nome) === norm(nome))
  return doNome.length === 1 ? doNome[0] : undefined
}

export function pickReal(
  realMap: Record<string, CatReal>,
  nome: string,
  descricao: string | undefined,
  categorias: Categoria[],
): CatReal | undefined {
  const k = resolverRealKey(realMap, nome, descricao, categorias)
  return k ? realMap[k] : undefined
}

/**
 * Resolve a variante e o grupo de cada linha do plano.
 * O plano é a fonte de verdade quando traz descricao; o casamento posicional
 * fica apenas como fallback para planos antigos, salvos antes das variantes.
 */
export function resolverPlanCats(
  tipo: 'saida' | 'entrada',
  planCats: PlanCat[],
  categorias: Categoria[],
): (CatComDesc & { grupo: string })[] {
  // Variantes que somam na categoria mãe entram na linha dela (utils/categoriaMae).
  planCats = juntarNaMae(planCats as PlanoCat[], tipo, categorias)
  const doTipo = categorias.filter(c => c.tipo === tipo)
  const ativas = doTipo.filter(c => c.ativa)
  const mesmoNome = (c: Categoria, nome: string) => norm(c.nome) === norm(nome)

  // 1ª passada — linhas que já trazem a variante
  const claimed = new Set<string>()
  const exatas = planCats.map(cat => {
    const descricao = norm(cat.descricao)
    if (!descricao) return null
    const reg = doTipo.find(c => mesmoNome(c, cat.nome) && norm(c.descricao) === descricao)
    claimed.add(catKey(cat.nome, descricao))
    return {
      nome: cat.nome,
      v: cat.v,
      descricao,
      grupo: cat.grupo ?? reg?.grupo ?? SEM_GRUPO,
    }
  })

  // 2ª passada — fallback legado sobre as variantes ainda não reivindicadas.
  // Se não sobrar variante livre, a linha fica SEM variante: reaproveitar uma
  // já reivindicada criaria linha duplicada e contaria o realizado duas vezes.
  return planCats.map((cat, i) => {
    const exata = exatas[i]
    if (exata) return exata
    // Linha sem variante de um nome com mãe é da mãe — não se atribui variante.
    if (maeDe(cat.nome, tipo, categorias)) {
      claimed.add(catKey(cat.nome))
      return { nome: cat.nome, v: cat.v, descricao: '', grupo: cat.grupo ?? maeDe(cat.nome, tipo, categorias)?.grupo ?? SEM_GRUPO }
    }
    // claimed cresce a cada atribuição, então a próxima livre é sempre a [0]
    const reg = ativas.find(c => mesmoNome(c, cat.nome) && !claimed.has(catKey(c.nome, c.descricao)))
    if (reg) claimed.add(catKey(reg.nome, reg.descricao))
    return {
      nome: cat.nome,
      v: cat.v,
      descricao: norm(reg?.descricao),
      grupo: cat.grupo ?? reg?.grupo ?? ativas.find(c => mesmoNome(c, cat.nome))?.grupo ?? SEM_GRUPO,
    }
  })
}

export function buildAllCats(
  tipo: 'saida' | 'entrada',
  grupo: string,
  planCats: PlanCat[],
  realMap: Record<string, CatReal>,
  categorias: Categoria[],
  cartaoNomes: Set<string>,
): CatComDesc[] {
  const resolvidas = resolverPlanCats(tipo, planCats, categorias)

  /**
   * Cadastro correspondente a (nome + variante). Uma variante excluida NAO cai
   * no registro de uma irma: senao a categoria deletada continuava aparecendo,
   * emprestando o "ativa" da variante que sobrou.
   */
  const acharReg = (nome: string, descricao: string, herdarDeIrma = false) => {
    const doNome = categorias.filter(c => c.tipo === tipo && norm(c.nome) === norm(nome))
    const exato = descricao
      ? doNome.find(c => norm(c.descricao) === descricao)
      : doNome.find(c => !norm(c.descricao))
    // So a chave crua (lancamento sem variante marcada) herda grupo/ativa de
    // qualquer registro do nome — e dinheiro real, precisa aparecer em algum
    // lugar. Linha de plano exige registro exato, senao ressuscita excluida.
    return exato ?? (herdarDeIrma && !descricao ? doNome[0] : undefined)
  }
  const visivel = (nome: string, descricao: string, herdarDeIrma = false) => {
    const reg = acharReg(nome, descricao, herdarDeIrma)
    return !!reg && !!reg.ativa && !cartaoNomes.has(norm(reg.nome).toLowerCase())
  }

  // Linha do plano so aparece se a categoria ainda existir e estiver ativa.
  // O plano persistido nao e limpo ao excluir uma categoria, entao sem isso
  // a linha orfa continuava no radar depois da exclusao.
  const vivas = resolvidas.filter(c => visivel(c.nome, c.descricao))

  // Chaves do realMap já consumidas por alguma linha do plano (de qualquer grupo)
  const cobertas = new Set<string>()
  for (const c of vivas) {
    const k = resolverRealKey(realMap, c.nome, c.descricao, categorias)
    if (k) cobertas.add(k)
  }

  const doGrupo: CatComDesc[] = vivas
    .filter(c => c.grupo === grupo)
    .map(({ nome, v, descricao }) => ({ nome, v, descricao }))

  // Categorias com lançamento mas sem plano — deduplicadas pela chave COMPLETA,
  // para não esconder uma variante quando outra do mesmo nome está planejada
  const extraCats: CatComDesc[] = Object.keys(realMap)
    .filter(k => !cobertas.has(k))
    .flatMap(k => {
      const { nome, descricao } = splitCatKey(k)
      // A fatura entra pelo lançamento do cartão, não pela categoria homônima.
      if (cartaoNomes.has(norm(nome).toLowerCase())) return []
      const reg = acharReg(nome, descricao, true)
      // Dinheiro que se moveu tem de aparecer em algum lugar. Sem cadastro
      // vivo — categoria excluída ou desativada — a linha cai em "Outras" em
      // vez de sumir: era por isso que a soma dos grupos ficava abaixo da
      // saída das contas. Transferência tem endereço próprio.
      const g = reg?.ativa ? (reg.grupo ?? SEM_GRUPO) : SEM_GRUPO
      if (g !== grupo) return []
      return [{ nome, v: Array(12).fill(0) as number[], descricao }]
    })

  return [...doGrupo, ...extraCats]
}

export function calcGrupoReal(allCats: CatComDesc[], realMap: Record<string, CatReal>, categorias: Categoria[]): number {
  return allCats.reduce((s, cat) => s + (pickReal(realMap, cat.nome, cat.descricao, categorias)?.total ?? 0), 0)
}

export function calcGrupoPrev(allCats: CatComDesc[], mes: number): number {
  return allCats.reduce((s, cat) => s + (cat.v[mes] ?? 0), 0)
}

/** Nomes das contas-cartão, em minúsculas: a categoria homônima é a fatura. */
export function nomesDeCartao(contas: { tipo: string; nome: string }[]): Set<string> {
  return new Set(contas.filter(c => c.tipo === 'cartao').map(c => c.nome.toLowerCase()))
}

/**
 * Os grupos do Radar, na ordem da tela. "Outras" entra sempre: é onde cai o
 * realizado sem cadastro vivo — categoria excluída ou desativada. Sem ele na
 * lista esse dinheiro não seria somado por ninguém. Vazio, não é renderizado.
 */
export function gruposDoRadar(tipo: 'saida' | 'entrada', categorias: Categoria[], cartaoNomes: Set<string>): string[] {
  const cats = categorias.filter(c =>
    c.tipo === tipo && c.ativa && !cartaoNomes.has(c.nome.toLowerCase())
  )
  const gs = Array.from(new Set(cats.map(c => c.grupo ?? SEM_GRUPO)))
  if (!gs.includes(SEM_GRUPO)) gs.push(SEM_GRUPO)
  return gs.sort((a, b) => {
    if (a === SEM_GRUPO) return 1
    if (b === SEM_GRUPO) return -1
    return a.localeCompare(b, 'pt-BR')
  })
}

export type LinhaDoMes = { nome: string; descricao: string; grupo: string; prev: number; real: number }

/**
 * O cadastro de uma linha do mês, como o Radar o acha (EvolucaoLinha): pelo par
 * (nome, variante), e pelo nome sozinho só quando ele é único — senão Seguro ·
 * Civic e Seguro · March se confundem.
 */
export function cadastroDaLinha(l: { nome: string; descricao?: string }, categorias: Categoria[]): Categoria | undefined {
  return categorias.find(c => c.nome === l.nome && (c.descricao ?? '') === (l.descricao ?? ''))
    ?? (categorias.filter(c => c.nome === l.nome).length === 1 ? categorias.find(c => c.nome === l.nome) : undefined)
}
/**
 * As categorias de um grupo aberto no Radar, separadas em FIXAS e VARIÁVEIS
 * (31/10/2026, pedido do Guilherme), na ordem de sempre dentro de cada parte.
 * Fixa é o que o cadastro diz (`cadastroDaLinha`, o marcador da linha); sem
 * cadastro ("Outras", categoria excluída) fica nas variáveis. Parte vazia não vem.
 */
export function fixasEVariaveis<T extends { nome: string; descricao?: string }>(
  cats: T[], categorias: Categoria[],
): { rotulo: 'Fixas' | 'Variáveis'; cats: T[] }[] {
  const fixas = cats.filter(c => !!cadastroDaLinha(c, categorias)?.fixa)
  const variaveis = cats.filter(c => !cadastroDaLinha(c, categorias)?.fixa)
  return ([['Fixas', fixas], ['Variáveis', variaveis]] as const)
    .filter(([, l]) => l.length > 0)
    .map(([rotulo, l]) => ({ rotulo, cats: l }))
}
type LadoDoMes = { prev: number; real: number; linhas: LinhaDoMes[]; naoOcorre: number }

/**
 * Receitas e despesas do mês — previsto e realizado —, somadas grupo a grupo
 * como o Radar desenha. É a fonte dos cartões do Radar E da tela Início: uma
 * cópia na Início somava só o extrato (sem fixa, sem cartão, com
 * transferência) e discordava do Radar sobre o mesmo mês.
 *
 * Os totais seguem somados por grupo, na ordem de antes, para não mover nem o
 * último bit; `linhas` vem ao lado, da mesma passagem, e é o que a Início usa
 * para "Maiores despesas".
 */
export function totaisDoMes(p: {
  mes: number
  planoAno: { entradas?: PlanCat[]; saidas?: PlanCat[] } | undefined
  categorias: Categoria[]
  cartaoNomes: Set<string>
  entradasMap: Record<string, CatReal>
  saidasMap: Record<string, CatReal>
  /** Ids das fixas marcadas "Não vai ocorrer neste mês" (`idsQueNaoOcorrem`). */
  naoOcorre?: Set<string>
}): { entrada: LadoDoMes; saida: LadoDoMes } {
  const { mes, categorias, cartaoNomes } = p
  // Fixa marcada "não vai ocorrer" e sem nada lançado sai do planejado do mês
  // (28/11/2026, decisão do Guilherme: o card do grupo já a tirava, e o topo,
  // as barras e a frase do Radar seguiam contando — R$ 169 de diferença em
  // novembro). O plano do Planejamento não muda.
  const foraDoMes = (nome: string, descricao: string | undefined, real: number) =>
    !!p.naoOcorre?.size && Math.abs(real) <= 0.005 && p.naoOcorre.has(cadastroDaLinha({ nome, descricao }, categorias)?.id ?? '')
  const lado = (tipo: 'saida' | 'entrada', planCats: PlanCat[], realMap: Record<string, CatReal>): LadoDoMes => {
    const linhas: LinhaDoMes[] = []
    const tot = gruposDoRadar(tipo, categorias, cartaoNomes).reduce((acc, grupo) => {
      const cats = buildAllCats(tipo, grupo, planCats, realMap, categorias, cartaoNomes)
      let fora = 0
      for (const c of cats) {
        const real = pickReal(realMap, c.nome, c.descricao, categorias)?.total ?? 0
        const prev = c.v[mes] ?? 0
        const sai = foraDoMes(c.nome, c.descricao, real)
        if (sai) fora += prev
        linhas.push({ nome: c.nome, descricao: c.descricao, grupo, prev: sai ? 0 : prev, real })
      }
      return { prev: acc.prev + calcGrupoPrev(cats, mes) - fora, real: acc.real + calcGrupoReal(cats, realMap, categorias), naoOcorre: acc.naoOcorre + fora }
    }, { prev: 0, real: 0, naoOcorre: 0 })
    return { ...tot, linhas }
  }
  return {
    entrada: lado('entrada', p.planoAno?.entradas ?? [], p.entradasMap),
    saida:   lado('saida',   p.planoAno?.saidas   ?? [], p.saidasMap),
  }
}

/**
 * As categorias que o grupo aberto do Radar lista (04/12/2026, Guilherme:
 * "quando a categoria não tem planejamento e não teve nada realizado, não deve
 * ser listada, para reduzir a lista"). Fica a linha com plano no mês (a fixa
 * "não vai ocorrer" também: o plano segue) ou com algum lançamento no banco,
 * no cartão ou no dinheiro (a fixa programada na fatura, sem bolinha, conta).
 * Só a lista muda: o card do grupo segue somando todas, e as que saem valem 0.
 */
export function categoriasParaListar<T extends { nome: string; descricao?: string; v: number[] }>(
  cats: T[], realMap: Record<string, CatReal>, categorias: Categoria[], mes: number,
): T[] {
  return cats.filter(c => {
    if (!ehZero(c.v[mes] ?? 0)) return true
    const cd = pickReal(realMap, c.nome, c.descricao, categorias)
    return !!cd && (!ehZero(cd.total) || cd.lancamentos.length > 0 || !ehZero(cd.programado ?? 0))
  })
}
