// prova141 (04/12/2026): no Radar, o grupo aberto não lista a categoria sem
// plano no mês e sem lançamento (Guilherme: "Academia · Pri" sem plano e R$ 0,00
// deve sumir). Fica com plano (inclusive "não vai ocorrer", o plano segue),
// com realizado no banco, cartão ou dinheiro, ou com fixa programada na fatura.
import { categoriasParaListar } from '../src/components/acompanhamento/evolucaoCalcs'
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { c ? ok++ : (falha++, console.log('FALHA', n)) }
const mes = 11
const v = (x: number) => Array.from({ length: 12 }, (_, i) => i === mes ? x : 0)
const categorias = [
  { id: '1', nome: 'Academia', descricao: 'Pri', tipo: 'saida', ativa: true },
  { id: '2', nome: 'Academia', descricao: 'Gui', tipo: 'saida', ativa: true },
  { id: '3', nome: 'Mercado', tipo: 'saida', ativa: true },
  { id: '4', nome: 'Farmácia', tipo: 'saida', ativa: true },
  { id: '5', nome: 'Streaming', tipo: 'saida', ativa: true, fixa: true },
  { id: '6', nome: 'Presentes', tipo: 'saida', ativa: true },
] as any[]
const real = (total: number, extra: any = {}) => ({ total, totalBanc: 0, totalCart: total, totalDinheiro: 0,
  lancamentos: total ? [{ valor: total }] : [], ...extra })
const realMap: any = {
  'Mercado': real(320),
  'Streaming': { ...real(0), programado: 55.9 },
  'Presentes': real(0, { lancamentos: [{ valor: 50 }, { valor: -50 }] }),
}
const cats = [
  { nome: 'Academia', descricao: 'Pri', v: v(0) },
  { nome: 'Academia', descricao: 'Gui', v: v(103) },
  { nome: 'Mercado', descricao: '', v: v(0) },
  { nome: 'Farmácia', descricao: '', v: v(0) },
  { nome: 'Streaming', descricao: '', v: v(0) },
  { nome: 'Presentes', descricao: '', v: v(0) },
]
const r = categoriasParaListar(cats, realMap, categorias, mes).map(c => c.nome + (c.descricao ? ' · ' + c.descricao : ''))
t('sem plano e sem lançamento some (Academia · Pri)', !r.includes('Academia · Pri'))
t('sem plano e sem lançamento some (Farmácia)', !r.includes('Farmácia'))
t('com plano fica, mesmo sem lançamento', r.includes('Academia · Gui'))
t('sem plano com gasto fica', r.includes('Mercado'))
t('fixa programada na fatura fica', r.includes('Streaming'))
t('lançamento e estorno que zeram ficam (há lançamento)', r.includes('Presentes'))
t('ordem mantida', r.join() === 'Academia · Gui,Mercado,Streaming,Presentes')
t('plano de outro mês não conta', categoriasParaListar([{ nome: 'Farmácia', descricao: '', v: v(0).map((x, i) => i === 3 ? 80 : x) }], {}, categorias, mes).length === 0)
t('meio centavo vale zero', categoriasParaListar([{ nome: 'Farmácia', descricao: '', v: v(0.004) }], {}, categorias, mes).length === 0)
t('vazio continua vazio', categoriasParaListar([], realMap, categorias, mes).length === 0)
console.log(`prova141: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
