// prova148 (23/12/2026): os velocímetros de Fixas e Variáveis dentro do grupo
// aberto do Radar. A régua é a do grupo; só a despesa fixa diz "A pagar".
import { tresValoresDaParte, tresValoresDoGrupo } from '../src/components/acompanhamento/radarSimples'
import { destaqueDoGrupo } from '../src/components/acompanhamento/radarCores'
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { c ? ok++ : (falha++, console.log('FALHA', n)) }
const tem = (s: string, v: string) => s.replace(/\s/g, ' ').includes(v)
const L = (prev: number, real: number, fixa: boolean, naoOcorre = false) => ({ prev, real, fixa, naoOcorre })
// Moradia: aluguel pago, luz a pagar, seguro que não ocorre; casa e um gasto sem plano.
const fixas = [L(1800, 1800, true), L(220, 0, true), L(100, 0, true, true)]
const vars = [L(300, 190, false), L(0, 40, false)]
const f = tresValoresDaParte(fixas, false, true), v = tresValoresDaParte(vars, false, false)
t('fixas: a pagar 220, sem a que não ocorre', f.valores[2].rotulo === 'A pagar' && tem(f.valores[2].valor, '220,00'))
t('variáveis: disponível 70, com o sem plano', v.valores[2].rotulo === 'Disponível' && tem(v.valores[2].valor, '70,00'))
const g = destaqueDoGrupo([...fixas, ...vars], false), a = destaqueDoGrupo(fixas, false), b = destaqueDoGrupo(vars, false)
t('as duas partes somam o grupo', Math.abs(a.prev + b.prev - g.prev) < 1e-9 && Math.abs(a.real + b.real - g.real) < 1e-9)
// 95% das fixas pagas é o esperado: verde. Controle: o grupo com os mesmos números é laranja.
const q = [L(950, 950, true), L(50, 0, true)]
t('fixas a 95% verde', tresValoresDaParte(q, false, true).estado === 'ok')
t('controle: grupo com variável a 95% laranja', tresValoresDoGrupo([L(950, 950, true), L(50, 0, false)], false).estado === 'perto')
t('variáveis a 95% laranja', tresValoresDaParte([L(1000, 950, false)], false, false).estado === 'perto')
t('fixa paga abaixo do plano: ✓ pago', tresValoresDaParte([L(199, 190, true)], false, true).valores[2].valor === '✓ pago')
const p = tresValoresDaParte([L(973, 1123, true), L(100, 0, true)], false, true)
t('fixas acima do plano: passou 50', p.estado === 'passou' && p.valores[2].rotulo === 'Passou do plano' && tem(p.valores[2].valor, '50,00'))
t('sem plano não julga', tresValoresDaParte([L(0, 80, true)], false, true).estado === 'neutro')
const r = tresValoresDaParte([L(5000, 0, true)], true, true)
t('receita fixa: a receber', r.valores[2].rotulo === 'A receber' && tem(r.valores[2].valor, '5.000,00'))
const z = tresValoresDaParte([L(216.13, 216.13, false)], false, false)
t('variáveis no valor exato: disponível 0,00, verde', z.estado === 'ok' && z.valores[2].rotulo === 'Disponível' && tem(z.valores[2].valor, 'R$ 0,00'))
t('fixas no valor exato: ✓ pago', tresValoresDaParte([L(856, 856, true)], false, true).valores[2].valor === '✓ pago')
// Tecnologia (23/12/2026): 387,45 de 387,60 com as três pagas é "✓ pago", não "Disponível 0,15".
const tec = [L(173.7, 173.7, true), L(114, 113.85, true), L(99.9, 99.9, true), L(0, 0, false)]
t('grupo só de fixas pagas: ✓ pago', tresValoresDoGrupo(tec, false).valores[2].valor === '✓ pago')
const falta1 = tresValoresDoGrupo([...tec, L(50, 0, true)], false)
t('grupo só de fixas com uma em aberto: a pagar 50', falta1.valores[2].rotulo === 'A pagar' && tem(falta1.valores[2].valor, '50,00'))
t('controle: com variável, disponível', tresValoresDoGrupo([...tec, L(50, 20, false)], false).valores[2].rotulo === 'Disponível')
console.log(`prova148: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
