import type { Categoria } from '../../context/AppContext'
import { cadastroDaLinha, pickReal } from './evolucaoCalcs'
import { ehFixaPaga } from './radarCores'
import type { CatReal } from './AcShared'
import type { EstadoSimples } from './radarSimples'

/**
 * Os dois velocímetros do MÊS no Radar (23/12/2026, pedido do Guilherme, em
 * escolha): fixas × variáveis ou débito × crédito. Só divide as linhas de
 * despesa de totaisDoMes; as duas partes somam o total do mês.
 */
export type ModoVelocimetro = 'fixas' | 'debito'
export type Velocimetro = { titulo: string; prev: number; real: number; rotulo: string; valor: number; estado: EstadoSimples; pago?: boolean }

type Linha = { nome: string; descricao?: string; prev: number; real: number }

export function velocimetrosDoMes(modo: ModoVelocimetro, linhas: Linha[], categorias: Categoria[], saidasMap: Record<string, CatReal>): Velocimetro[] {
  const a = { prev: 0, real: 0 }, b = { prev: 0, real: 0 }
  let aPagar = 0
  for (const l of linhas) {
    const cad = cadastroDaLinha(l, categorias)
    if (modo === 'fixas') {
      const lado = cad?.fixa ? a : b
      lado.prev += l.prev; lado.real += l.real
      if (cad?.fixa && !ehFixaPaga(l.prev, l.real, false, true)) aPagar += Math.max(0, l.prev - l.real)
    } else {
      // O plano vai para onde o cadastro diz que a categoria é paga; o gasto,
      // para onde foi pago de verdade.
      const cart = pickReal(saidasMap, l.nome, l.descricao, categorias)?.totalCart ?? 0
      ;(cad?.tipoMovimento === 'cartao' ? b : a).prev += l.prev
      a.real += l.real - cart
      b.real += cart
    }
  }
  const medir = (titulo: string, t: { prev: number; real: number }): Velocimetro => {
    const dif = t.prev - t.real
    if (dif < -0.005) return { titulo, ...t, rotulo: 'Passou do plano', valor: -dif, estado: t.prev > 0.005 ? 'passou' : 'neutro' }
    return { titulo, ...t, rotulo: 'Disponível', valor: Math.max(0, dif), estado: t.prev > 0.005 && Math.round(t.real / t.prev * 100) >= 90 ? 'perto' : 'ok' }
  }
  if (modo === 'debito') return [medir('Débito', a), medir('Crédito', b)]
  const fixas = medir('Fixas', a)
  // Fixa chegar a 100% é o esperado: não fica laranja, e o que falta é "A pagar".
  if (fixas.estado !== 'passou') Object.assign(fixas, { rotulo: 'A pagar', valor: aPagar, estado: 'ok', pago: a.prev > 0.005 && aPagar <= 0.005 })
  return [fixas, medir('Variáveis', b)]
}
