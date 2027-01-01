// prova144 (15/12/2026): o "Radar 2", cards com Planejado · Realizado ·
// Disponível (ou Passou do plano / A receber). Réguas do Radar de hoje.
import { gastoSemPlano, tresValoresDoGrupo, tresValoresDaCategoria } from '../src/components/acompanhamento/radarSimples'
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { c ? ok++ : (falha++, console.log('FALHA', n)) }
const tem = (s: string, v: string) => s.replace(/\s/g, ' ').includes(v)
// Despesa dentro do plano, abaixo de 90%: verde e Disponível.
let g = tresValoresDoGrupo([{ prev: 1000, real: 500, fixa: false }], false)
t('verde', g.estado === 'ok' && g.valores[2].rotulo === 'Disponível' && tem(g.valores[2].valor, '500,00'))
// Entre 90% e 100%: laranja.
g = tresValoresDoGrupo([{ prev: 1000, real: 920, fixa: false }], false)
t('laranja', g.estado === 'perto' && tem(g.valores[2].valor, '80,00'))
// Passou: vermelho e "Passou do plano".
g = tresValoresDoGrupo([{ prev: 300, real: 450, fixa: false }, { prev: 55, real: 55, fixa: true }], false)
t('passou', g.estado === 'passou' && g.valores[2].rotulo === 'Passou do plano' && tem(g.valores[2].valor, '150,00'))
// Fixa não paga não conta no Realizado.
g = tresValoresDoGrupo([{ prev: 1500, real: 1500, fixa: true }, { prev: 200, real: 0, fixa: true }], false)
t('fixa não paga fora do realizado', tem(g.valores[1].valor, '1.500,00') && tem(g.valores[2].valor, '200,00'))
// Grupo só de fixas pagas: "✓ pago".
g = tresValoresDoGrupo([{ prev: 1500, real: 1500, fixa: true }], false)
t('pago', g.estado === 'ok' && g.valores[2].valor === '✓ pago')
// Receita: a receber linha a linha, sem compensar o que veio a mais.
g = tresValoresDoGrupo([{ prev: 5000, real: 5100, fixa: true }, { prev: 800, real: 300, fixa: false }], true)
t('a receber 500', g.valores[2].rotulo === 'A receber' && tem(g.valores[2].valor, '500,00') && g.estado === 'neutro')
// Sem plano e sem movimento.
t('sem planejamento', tresValoresDoGrupo([{ prev: 0, real: 0, fixa: false }], false).vazio === 'Sem planejamento')
// Categoria: fixa a pagar neutra, variável passou vermelha.
let c = tresValoresDaCategoria(200, 0, false, { fixa: true })
t('fixa a pagar', c.valores[2].rotulo === 'A pagar' && c.estado === 'neutro')
c = tresValoresDaCategoria(300, 450, false)
t('categoria passou', c.valores[2].rotulo === 'Passou do plano' && c.estado === 'passou')
c = tresValoresDaCategoria(200, 0, false, { fixa: true, naoOcorre: true })
t('não vai ocorrer', c.valores[2].valor === 'não vai ocorrer' && c.estado === 'neutro')
// Gasto sem plano enche o gráfico de vermelho (01/01/2027); receita, estorno e o que tem plano, não.
t('gasto sem plano', gastoSemPlano(0, 306.99, false))
t('controles do gasto sem plano', !gastoSemPlano(0, 0, false) && !gastoSemPlano(0, -50, false) && !gastoSemPlano(0, 300, true) && !gastoSemPlano(100, 94.52, false))
console.log(`prova144: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
