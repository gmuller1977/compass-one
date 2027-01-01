import { moedaNaTela } from '../../utils/valoresOcultos'
import { destaqueDoGrupo, terceiraColuna, ehFixaPaga, semPlano } from './radarCores'

/**
 * O "Radar 2" (15/12/2026, pedido do Guilherme: "algo mais simples e fácil de
 * entender"). Cada card, de grupo ou de categoria, tem TRÊS números com o
 * nome em cima: Planejado · Realizado · Disponível. Nenhuma conta nova: o
 * grupo sai de destaqueDoGrupo (realizado = só o que saiu, o gasto sem plano
 * soma, a fixa que não ocorre sai das duas colunas) e a categoria de
 * terceiraColuna, as réguas do Radar de hoje.
 *
 * Estado, que dá a cor da borda:
 *   ok      verde #15803d   dentro do plano (ou tudo pago / recebido)
 *   perto   laranja #c2410c despesa entre 90% e 100% do plano (o corte de
 *                           "atenção" que o Radar já usa, faixaRadar)
 *   passou  vermelho #b91c1c passou do plano, com o ícone de atenção
 *   neutro  borda fina       sem plano, fixa a pagar, receita a receber
 */
export type EstadoSimples = 'ok' | 'perto' | 'passou' | 'neutro'
export type ValorSimples = { rotulo: string; valor: string }
export type TresValores = { valores: ValorSimples[]; estado: EstadoSimples; vazio?: string }

const fmt = (v: number) => moedaNaTela(v)
const PERTO = 0.9

/**
 * Despesa com gasto e sem plano: o gráfico (régua ou mostrador) fica TODO
 * vermelho (01/01/2027, Guilherme: vazio "parece que não foi gasto nada").
 * Receita e estorno maior que a compra não entram.
 */
export const gastoSemPlano = (prev: number, real: number, isEntrada: boolean) =>
  !isEntrada && semPlano(prev) && real > 0.005

type Linha = { prev: number; real: number; fixa: boolean; naoOcorre?: boolean }

/** O card do grupo: Planejado · Realizado · Disponível (ou Passou do plano / A receber). */
export function tresValoresDoGrupo(linhas: Linha[], isEntrada: boolean): TresValores {
  const d = destaqueDoGrupo(linhas, isEntrada)
  if (!d.julgado) {
    // Sem plano o Radar não julga (19/10/2026): mostra o realizado, cor neutra.
    if (Math.abs(d.fora) <= 0.005) return { valores: [], estado: 'neutro', vazio: 'Sem planejamento' }
    return {
      estado: 'neutro',
      valores: [
        { rotulo: 'Planejado', valor: 'sem plano' },
        { rotulo: isEntrada ? 'Recebido' : 'Realizado', valor: fmt(d.fora) },
        isEntrada ? { rotulo: 'A receber', valor: 'sem plano' } : { rotulo: 'Passou do plano', valor: fmt(d.fora) },
      ],
    }
  }
  const base = [
    { rotulo: 'Planejado', valor: fmt(d.prev) },
    { rotulo: isEntrada ? 'Recebido' : 'Realizado', valor: fmt(d.real) },
  ]
  if (isEntrada) {
    // A receber linha a linha: o que entrou a mais numa linha não compensa o
    // que falta em outra (28/11/2026), e o "a mais" não aparece.
    const falta = linhas.reduce((s, l) => {
      if (semPlano(l.prev) || (l.naoOcorre && Math.abs(l.real) <= 0.005)) return s
      return l.prev - l.real > 0.005 ? s + l.prev - l.real : s
    }, 0)
    return falta > 0.005
      ? { estado: 'neutro', valores: [...base, { rotulo: 'A receber', valor: fmt(falta) }] }
      : { estado: 'ok', valores: [...base, { rotulo: 'A receber', valor: '✓ recebido' }] }
  }
  const dif = d.prev - d.real
  if (dif < -0.005) return { estado: 'passou', valores: [...base, { rotulo: 'Passou do plano', valor: fmt(-dif) }] }
  // Só fixas (o grupo inteiro ou a parte das Fixas): o que falta é "A pagar",
  // e a paga abaixo do plano não deixa sobra de centavos como "Disponível"
  // (23/12/2026, Guilherme: "as fixas estão pagas, mas mostra disponível").
  const comValor = linhas.filter(l => !semPlano(l.prev) || Math.abs(l.real) > 0.005)
  if (comValor.every(l => l.fixa)) {
    const aPagar = comValor.reduce((s, l) => {
      if (ehFixaPaga(l.prev, l.real, false, true) || (l.naoOcorre && Math.abs(l.real) <= 0.005)) return s
      return s + Math.max(0, l.prev - l.real)
    }, 0)
    return { estado: 'ok', valores: [...base, { rotulo: 'A pagar', valor: aPagar > 0.005 ? fmt(aPagar) : '✓ pago' }] }
  }
  // Grupo com variáveis no valor exato do plano é "✓ pago": verde.
  if (d.principal.startsWith('✓')) return { estado: 'ok', valores: [...base, { rotulo: 'Disponível', valor: '✓ pago' }] }
  const perc = d.prev > 0 ? Math.round(d.real / d.prev * 100) / 100 : 0
  return { estado: perc >= PERTO ? 'perto' : 'ok', valores: [...base, { rotulo: 'Disponível', valor: fmt(Math.max(0, dif)) }] }
}

/** O card da categoria, com o mesmo desenho: a terceira coluna do Radar (A pagar / Disponível / Passou do plano). */
export function tresValoresDaCategoria(prev: number, real: number, isEntrada: boolean,
  opts: { fixa?: boolean; naoOcorre?: boolean } = {}): TresValores {
  const fixaPaga = ehFixaPaga(prev, real, isEntrada, !!opts.fixa)
  const naoOcorre = !!opts.naoOcorre && prev > 0.005 && Math.abs(real) <= 0.005
  if (semPlano(prev) && Math.abs(real) <= 0.005) return { valores: [], estado: 'neutro', vazio: 'Sem planejamento' }
  const t = terceiraColuna(prev, real, isEntrada, { fixa: opts.fixa, fixaPaga, naoOcorre })
  const valores = [
    { rotulo: 'Planejado', valor: semPlano(prev) ? 'sem plano' : fmt(prev) },
    { rotulo: isEntrada ? 'Recebido' : 'Realizado', valor: fmt(real) },
    { rotulo: t.rotulo === 'Passou' ? 'Passou do plano' : t.rotulo, valor: t.valor },
  ]
  if (semPlano(prev) || naoOcorre) return { valores, estado: 'neutro' }
  if (isEntrada) return { valores, estado: real - prev >= -0.005 ? 'ok' : 'neutro' }
  if (fixaPaga) return { valores, estado: 'ok' }
  if (real - prev > 0.005) return { valores, estado: 'passou' }
  if (opts.fixa) return { valores, estado: 'neutro' }
  return { valores, estado: Math.round(real / prev * 100) / 100 >= PERTO ? 'perto' : 'ok' }
}

/**
 * O velocímetro das Fixas ou das Variáveis dentro do grupo aberto (23/12/2026,
 * pedido do Guilherme: "aparece o geral, ao clicar aparece os 2, e ao clicar
 * na fixa ou variável abre a lista de categoria"). É a régua do grupo sobre
 * as linhas da parte; Planejado e Realizado das duas somam os do grupo. Só a
 * despesa FIXA muda: o que falta é "A pagar" (o termo da categoria fixa), a
 * paga abaixo do plano não deixa nada a pagar, e perto de 100% é o esperado,
 * então não fica laranja.
 */
export function tresValoresDaParte(linhas: Linha[], isEntrada: boolean, fixas: boolean): TresValores {
  const tv = tresValoresDoGrupo(linhas, isEntrada)
  // Variável no valor exato do plano: "Disponível R$ 0,00". "✓ pago" é termo de fixa.
  if (!isEntrada && !fixas && tv.valores[2]?.valor === '✓ pago') {
    return { ...tv, valores: [tv.valores[0], tv.valores[1], { rotulo: 'Disponível', valor: fmt(0) }] }
  }
  return tv
}
