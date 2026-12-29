// prova149 (24/12/2026): lançar por voz no Lançar do celular. A frase vira
// valor, categoria, conta, dia e parcelas; na dúvida, não escolhe.
import { interpretarLancamento, descricoesJaLancadas } from '../src/utils/interpretarLancamento'
import { comandosDaVoz, PALAVRAS_DE_COMECO, PALAVRAS_DE_SIM } from '../src/utils/comandosDaVoz'
import { juntarCategoria, lerResposta, perguntaDeConfirmar, perguntaDoPasso, type PassoDaConversa } from '../src/utils/conversaLancamento'
import { calar, falar, fraseDoDisponivel, valorFalado } from '../src/utils/respostaFalada'
let ok = 0, falha = 0
const t = (n: string, a: unknown, b: unknown) => {
  if (JSON.stringify(a) === JSON.stringify(b)) ok++
  else { falha++; console.log('FALHA', n, '| veio', JSON.stringify(a), '| esperado', JSON.stringify(b)) }
}
const cat = (id: string, nome: string, extra: object = {}) => ({ id, nome, tipo: 'saida', fixa: false, ativa: true, tipoMovimento: 'banco', cor: '', icone: '', ...extra }) as any
const cats = [
  cat('merc', 'Supermercado'), cat('ali', 'Alimentação'), cat('comb', 'Combustível'), cat('farm', 'Farmácia'),
  cat('segC', 'Seguro', { descricao: 'Civic' }), cat('segM', 'Seguro', { descricao: 'March' }),
  cat('acad', 'Academia'), cat('acadM', 'Academia', { descricao: 'Martin' }),
  cat('cuid', 'Cuidados Pessoais'), cat('vest', 'Vestuário'), cat('lazer', 'Lazer'),
  cat('alug', 'Aluguel', { fixa: true }), cat('inat', 'Viagem', { ativa: false }),
  cat('cli', 'Clientes a Receber', { tipo: 'entrada' }), cat('fat', 'Nubank'),
]
const conta = (id: string, nome: string, tipo: string, banco = nome) => ({ id, nome, banco, tipo, saldoInicial: 0, cor: '', icone: '' }) as any
const contas = [conta('sic', 'Sicredi', 'corrente'), conta('bb', 'Conta BB', 'corrente', 'Banco do Brasil'), conta('nuC', 'Nubank', 'corrente'),
  conta('nu', 'Nubank', 'cartao'), conta('xp', 'XP', 'cartao'), conta('inv', 'Cofre', 'poupanca')]
const hoje = new Date(2026, 11, 24)
const hist = descricoesJaLancadas(
  { 'sic-2026-10': { lancamentos: { 3: [{ descricao: 'Zé da Esquina', categoria: 'Lazer' }] } },
    'sic-2026-12': { lancamentos: { 3: [{ descricao: 'Zé da Esquina', categoria: 'Alimentação' }] } } }, {})
const f = (s: string, cs = contas) => interpretarLancamento(s, cats, cs, hist, hoje)

let r = f('gastei R$ 47,50 no mercado no débito do Sicredi')
t('valor com centavos', r.valor, 47.5); t('mercado → Supermercado', r.categoriaId, 'merc'); t('banco dito', r.forma, { tipo: 'banco', contaId: 'sic' })
t('hoje', r.quando, 'hoje'); t('à vista', r.parcelas, 1)
r = f('350 reais em 3 vezes no cartão Nubank roupa')
t('parcelado: total', r.valor, 350); t('3 vezes', r.parcelas, 3); t('Nubank é o cartão', r.forma, { tipo: 'cartao', contaId: 'nu' }); t('roupa → Vestuário', r.categoriaId, 'vest')
r = f('3x de 50 no XP farmácia')
t('3x de 50 = 150', r.valor, 150); t('XP', r.forma, { tipo: 'cartao', contaId: 'xp' }); t('farmácia', r.categoriaId, 'farm'); t('nome da categoria não vira descrição', r.descricao, '')
r = f('vinte e cinco reais de gasolina ontem em dinheiro')
t('por extenso', r.valor, 25); t('ontem', r.quando, 'ontem'); t('dinheiro', r.forma, { tipo: 'dinheiro' }); t('gasolina → Combustível', r.categoriaId, 'comb'); t('gasolina na descrição', r.descricao, 'Gasolina')
t('mil e duzentos', f('mil e duzentos reais mercado').valor, 1200)
t('duzentos e trinta e dois', f('duzentos e trinta e dois no mercado').valor, 232)
t('dois mil trezentos', f('dois mil e trezentos reais').valor, 2300)
t('quarenta e sete e cinquenta', f('quarenta e sete e cinquenta mercado').valor, 47.5)
t('47 reais e 50 centavos', f('47 reais e 50 centavos mercado').valor, 47.5)
t('47 reais e 5 centavos', f('47 reais e 5 centavos').valor, 47.05)
t('80 centavos', f('80 centavos').valor, 0.8)
t('1.234,56', f('1.234,56 mercado').valor, 1234.56)
t('999.999,99', f('R$ 999.999,99 mercado').valor, 999999.99)
t('2 mil', f('2 mil reais mercado').valor, 2000)
t('2 pizzas 80 reais', f('2 pizzas 80 reais').valor, 80)
t('um lanche 20', f('comprei um lanche 20 reais').valor, 20)
t('sem valor', f('mercado no débito').valor, undefined)
t('Seguro empata', f('seguro 300').candidatas, ['segC', 'segM'])
t('Seguro não escolhe', f('seguro 300').categoriaId, undefined)
t('seguro do Civic', f('300 seguro do Civic').categoriaId, 'segC')
t('mãe ganha', f('academia 100').categoriaId, 'acad')
t('variante dita', f('academia do Martin 100').categoriaId, 'acadM')
t('histórico, o mais recente', f('32 no Zé da Esquina').categoriaId, 'ali')
t('descrição inteira', f('32 no Zé da Esquina').descricao, 'Zé da Esquina')
t('fixa não se lança de novo', [f('aluguel 1200').categoriaId, f('aluguel 1200').fixaId], [undefined, 'alug'])
t('inativa fora', f('viagem 100').categoriaId, undefined)
t('nome do cartão não é categoria', f('50 no Nubank').categoriaId, undefined)
t('Nubank sem dizer: banco ou cartão, pergunta', f('50 mercado Nubank').forma, undefined)
t('pix no Nubank é a conta', [f('50 mercado pix Nubank').forma, f('50 pix Nubank').pix], [{ tipo: 'banco', contaId: 'nuC' }, true])
t('crédito com dois cartões pergunta', [f('50 mercado no crédito').forma, f('50 mercado no crédito').modo], [undefined, 'credito'])
t('crédito com um cartão', f('50 mercado no crédito', [contas[0], contas[4]]).forma, { tipo: 'cartao', contaId: 'xp' })
t('cartão de débito', f('50 mercado cartão de débito Sicredi').forma, { tipo: 'banco', contaId: 'sic' })
t('Banco do Brasil', f('50 mercado Banco do Brasil').forma, { tipo: 'banco', contaId: 'bb' })
t('investimento fora', f('50 mercado Cofre').forma, undefined)
t('dia 20', f('50 mercado dia 20').quando, '2026-12-20'); t('dia 20 não vira valor', f('dia 20 mercado 50').valor, 50)
t('dia 28 é do mês passado', f('50 mercado dia 28').quando, '2026-11-28')
t('anteontem', f('50 mercado anteontem').quando, '2026-12-22')
t('receita', f('recebi 663 de clientes').categoriaId, 'cli')
t('sem pista, sem categoria', [f('50 reais parafuso').categoriaId, f('50 reais parafuso').candidatas], [undefined, []])
// Consulta (24/12/2026): mostra o disponível, não lança.
r = f('quanto tenho disponível no mercado?')
t('consulta', [r.consulta, r.categoriaId, r.descricao, r.valor], [true, 'merc', '', undefined])
t('quanto posso gastar em lazer', [f('quanto ainda posso gastar em lazer').consulta, f('quanto ainda posso gastar em lazer').categoriaId], [true, 'lazer'])
t('disponível na farmácia', f('disponível farmácia').consulta, true)
t('consulta de Seguro pergunta qual', f('quanto tenho no seguro').candidatas, ['segC', 'segM'])
t('lançamento não é consulta', f('gastei 50 no mercado').consulta, undefined)
t('vazio', f('').valor, undefined)
// Resposta falada (24/12/2026): os números do quadro, por extenso para a voz.
t('valor falado', [387.6, 1, 0.01, 0, 1.01, 999999.99, 1e6].map(valorFalado),
  ['387 reais e 60 centavos', '1 real', '1 centavo', '0 reais', '1 real e 1 centavo', '999999 reais e 99 centavos', '1000000 de reais'])
const fr = (prev: number, real: number, tipo: 'saida' | 'entrada' = 'saida') => fraseDoDisponivel({ nome: 'Mercado', tipo, prev, real, mes: 'dezembro' })
t('fala o disponível', fr(800, 412.4), 'Mercado: 387 reais e 60 centavos disponíveis em dezembro.')
t('fala que passou', fr(800, 850), 'Mercado: passou 50 reais do plano em dezembro.')
t('resíduo não vira passou', fr(0.3, 0.1 + 0.2), 'Mercado: 0 reais disponíveis em dezembro.')
t('fala sem plano', fr(0, 90), 'Mercado: sem plano em dezembro. Gastou 90 reais no mês.')
t('fala receita', [fr(500, 200, 'entrada'), fr(500, 500, 'entrada')], ['Mercado: falta receber 300 reais em dezembro.', 'Mercado: já recebeu 500 reais em dezembro.'])
// A conversa (24/12/2026): "lançar supermercado", "crédito XP", "50", "sim".
const CARTAO = contas.find(c => c.tipo === 'cartao')!, BANCO = contas.find(c => c.tipo === 'corrente')!
const resp = (passo: PassoDaConversa, frase: string, valor = 0, contaId?: string) => {
  const x = lerResposta(passo, frase, cats, contas, { categoriaId: 'merc', valor, contaId }, hoje)
  return x.tipo === 'dados' ? { valor: x.lido.valor, conta: x.lido.forma && ('contaId' in x.lido.forma ? x.lido.forma.contaId : 'dinheiro'), modo: x.lido.modo } : x.tipo
}
t('lançar crédito + cartão', resp('modo', `lançar crédito ${CARTAO.nome}`), { valor: undefined, conta: CARTAO.id, modo: 'credito' })
t('só débito pergunta a conta', (resp('modo', 'no débito') as { modo?: string }).modo, 'debito')
t('nome da conta', (resp('banco', BANCO.nome) as { conta?: string }).conta, BANCO.id)
t('dinheiro', (resp('banco', 'dinheiro') as { conta?: string }).conta, 'dinheiro')
t('50', (resp('valor', '50', 0, CARTAO.id) as { valor?: number }).valor, 50)
t('cinquenta e cinco e noventa', (resp('valor', 'cinquenta e cinco e noventa', 0, CARTAO.id) as { valor?: number }).valor, 55.9)
t('sim', ['sim', 'pode lançar', 'pode lançar os 50', 'isso, confirma'].map(x => resp('confirmar', x, 50, CARTAO.id)), ['sim', 'sim', 'sim', 'sim'])
t('não lança', ['não', 'não pode', 'sei lá', 'que horas são'].map(x => resp('confirmar', x, 50, CARTAO.id)), ['nao', 'nao', 'nada', 'nada'])
t('correção no fim não lança', (resp('confirmar', 'não, foi 60', 50, CARTAO.id) as { valor?: number }).valor, 60)
t('sim com outro valor é correção', (resp('confirmar', 'pode lançar 60', 50, CARTAO.id) as { valor?: number }).valor, 60)
t('"sim" fora de hora não lança', [resp('modo', 'sim'), resp('valor', 'sim', 0, CARTAO.id)], ['nada', 'nada'])
t('cancelar', [resp('valor', 'cancelar'), resp('confirmar', 'cancela isso', 50)], ['cancelar', 'cancelar'])
t('outra categoria', resp('modo', 'e quanto tenho em lazer?'), 'outra')
t('perguntas', [perguntaDoPasso('modo', false), perguntaDoPasso('cartao', false, ['XP', 'Nubank']), perguntaDoPasso('banco', false, ['A', 'B', 'C', 'D', 'E']), perguntaDoPasso('valor', false)],
  ['Débito ou crédito?', 'Qual cartão? XP ou Nubank?', 'De qual conta?', 'Qual o valor?'])
t('confirmação lê tudo', [
  perguntaDeConfirmar({ valor: 50, categoria: 'Supermercado', conta: 'XP', cartao: true, parcelas: 1, quando: 'hoje' }),
  perguntaDeConfirmar({ valor: 300, categoria: 'Roupa', conta: 'XP', cartao: true, parcelas: 3, quando: 'ontem' }),
  perguntaDeConfirmar({ valor: 20, categoria: 'Lazer', conta: 'Sicredi', cartao: false, parcelas: 1, quando: '2026-12-05' })],
  ['50 reais em Supermercado, no cartão XP. Posso lançar?', '300 reais em Roupa, no cartão XP, em 3 vezes, ontem. Posso lançar?', '20 reais em Lazer, Sicredi, dia 5. Posso lançar?'])
// A ajuda (27/12/2026, pedido do Guilherme): tudo o que ela ensina funciona.
for (const p of [...PALAVRAS_DE_COMECO, 'recebi']) {
  const r = f(`${p} 50 reais`)
  t(`começo "${p}"`, [r.valor, r.categoriaId, r.descricao], [50, undefined, ''])
}
{
  const nome = cats.find(c => c.tipo === 'saida' && !c.fixa && !c.descricao)!.nome
  const { passos, deUmaVez, consulta } = comandosDaVoz(nome, CARTAO.nome)
  const id = cats.find(c => c.nome === nome)!.id
  const inicio = { frase: passos[0].exemplo, lido: f(passos[0].exemplo) }
  const junta = (frase: string, de = inicio) => juntarCategoria(de, frase, cats, contas, hist, hoje) as ReturnType<typeof f>
  const j = junta(passos[1].exemplo)
  t('ajuda: valor e depois categoria', [j.valor, j.categoriaId], [50, id])
  t('ajuda: crédito', (lerResposta('modo', passos[2].exemplo, cats, contas, { categoriaId: id, valor: 50 }, hoje) as any).lido?.modo, 'credito')
  t('ajuda: cartão', (lerResposta('cartao', passos[3].exemplo, cats, contas, { categoriaId: id, valor: 50 }, hoje) as any).lido?.forma, { tipo: 'cartao', contaId: CARTAO.id })
  t('ajuda: sim', lerResposta('confirmar', passos[4].exemplo, cats, contas, { categoriaId: id, valor: 50, contaId: CARTAO.id }, hoje).tipo, 'sim')
  for (const p of PALAVRAS_DE_SIM) t(`ajuda: ${p}`, lerResposta('confirmar', p, cats, contas, { categoriaId: id, valor: 50, contaId: CARTAO.id }, hoje).tipo, 'sim')
  const u = f(deUmaVez)
  t('ajuda: tudo de uma vez', [u.valor, u.categoriaId, u.forma], [50, id, { tipo: 'cartao', contaId: CARTAO.id }])
  t('ajuda: consulta', [f(consulta).consulta, f(consulta).categoriaId], [true, id])
  t('categoria não entendida guarda o valor', [junta('abacaxi').valor, junta('abacaxi').categoriaId], [50, undefined])
  t('cancelar na categoria', junta('cancelar'), 'cancelar')
  const rec = cats.find(c => c.tipo === 'entrada' && !c.fixa)
  if (rec) t('recebi 50, depois a receita', junta(rec.nome, { frase: 'recebi 50', lido: f('recebi 50') }).categoriaId, rec.id)
}
// No Android do Guilherme a resposta não saía (24/12/2026): um speak colado num
// cancel some calado. A fala espera, e tenta de novo uma vez se não começar.
const espera = (ms: number) => new Promise(r => setTimeout(r, ms))
function vozDeMentira(perde: number) {
  let cancelou = -1e9
  const s = { speaking: false, pending: false, ditas: [] as string[], tentativas: 0, acaba: false, vozes: [] as unknown[],
    getVoices: () => [{ lang: 'pt_BR', localService: true }], resume() {}, cancel() { cancelou = Date.now(); s.speaking = false },
    speak(u: { text: string; voice?: unknown; onstart?: () => void; onend?: () => void; onerror?: () => void }) {
      s.tentativas++; s.vozes.push(u.voice)
      if (Date.now() - cancelou < 200) return
      if (perde-- > 0) { setTimeout(() => u.onerror?.(), 5); return }
      s.speaking = true; s.ditas.push(u.text); u.onstart?.(); if (s.acaba) setTimeout(() => { s.speaking = false; u.onend?.() }, 50)
    } }
  class Fala { text: string; voice?: unknown; constructor(x: string) { this.text = x } }
  Object.assign(globalThis, { window: { speechSynthesis: s, SpeechSynthesisUtterance: Fala }, SpeechSynthesisUtterance: Fala })
  return s
}
async function provasDaFala() {
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Linux; Android 15' }, configurable: true })
  let v = vozDeMentira(0)
  falar('um'); await espera(400)
  t('fala no Android, sem impor voz', [v.ditas, v.vozes], [['um'], [undefined]])
  falar('dois'); await espera(400)
  t('repetir por cima da fala não some', v.ditas, ['um', 'dois'])
  falar('três'); calar(); await espera(400)
  t('calar antes de começar', v.ditas, ['um', 'dois'])
  v = vozDeMentira(1)
  falar('erro'); await espera(800)
  t('erro tenta de novo', [v.ditas, v.tentativas], [['erro'], 2])
  v = vozDeMentira(9)
  falar('nada'); await espera(1100)
  t('só tenta duas vezes', v.tentativas, 2)
  let fins = 0
  falar('muda', () => { fins++ }); await espera(1100)
  t('sem voz, a conversa segue mesmo assim', fins, 1)
  v = vozDeMentira(0); v.acaba = true; fins = 0
  falar('pergunta', () => { fins++ }); await espera(320); const antes = fins; await espera(150)
  t('só ouve depois de falar', [antes, fins], [0, 1])
  falar('corta', () => { fins++ }); calar(); await espera(500)
  t('calar não volta a ouvir', fins, 1)
}
provasDaFala().then(() => console.log(`prova149: ${ok} ok, ${falha} falhas`))
