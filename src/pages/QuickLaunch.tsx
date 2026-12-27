import { useState, useEffect, useRef, useMemo } from 'react'
import { parseBRL, mascaraCentavos, paraMascara } from '../utils/moeda'
import { useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useToast } from '../components/Toast'
import { lancamentoAntesDoSaldo } from '../utils/saldoDesde'
import BottomNav from '../components/BottomNav'
import type { Categoria, Conta, DadosMes } from '../context/AppContext'
import { COR } from '../utils/cores'
import { M, FONTE_SITE, FONTE_TITULO, NOITE, TINTA, AMBAR, BORDA_CLARA } from '../components/mobile/estilo'
import { RotuloTopo } from '../components/mobile/ui'
import { saldoRealizadoConta, saldoBancosEDinheiro, type Deps } from '../utils/saldoConta'
import { construirRealizadoMes } from '../utils/realizadoMes'
import { nomesDeCartao, totaisDoMes, catKey } from '../components/acompanhamento/evolucaoCalcs'
import { CalendarioMes } from '../components/CalendarioMes'
import { lancarNaFatura, comFechamentoDoMes, lancarNoExtrato, dataDoLancamento, dividirParcelas } from '../utils/lancamentoRapido'
import { bancosDoDebito, cartoesDoCredito, gastoDeHoje, type MesRef } from '../utils/lancarPorMes'
import LancarPorVoz, { type VozEntendida } from '../components/quickLaunch/LancarPorVoz'
import AjudaDaVoz from '../components/quickLaunch/AjudaDaVoz'
import { reconhecimentoDeVoz } from '../utils/voz'
import { useEscuta } from '../components/quickLaunch/useEscuta'
import { lerResposta, perguntaDeConfirmar, perguntaDoPasso, type PassoDaConversa } from '../utils/conversaLancamento'
import { calar, falar, fraseDoDisponivel, guardarRespostaFalada, podeFalar, respostaFaladaLigada } from '../utils/respostaFalada'
import { descricoesJaLancadas } from '../utils/interpretarLancamento'
import ContasAPagarRapido from '../components/quickLaunch/ContasAPagarRapido'
import { nomeDaConta } from '../utils/nomeDaConta'
import { IconeCat } from '../components/IconeCat'
import { corDoIcone } from '../utils/iconeDesenhado'
import NleNovaCategoria from '../components/novoLancamentoExtrato/NleNovaCategoria'
import ModalTopo from '../components/ModalTopo'
import { grupoDaCategoria } from '../utils/rotuloCategoria'
import { ehContaDisponivel } from '../utils/saldoConta'
import { useLarguraMenorQue } from '../utils/larguraTela'

function useIsMobile() {
  return useLarguraMenorQue(640)
}

/** Por onde sai o dinheiro do lançamento: uma conta, um cartão ou a carteira. */
type Forma = { tipo: 'banco' | 'cartao' | 'dinheiro'; conta?: Conta }

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const nomeMes = (m: MesRef) => MESES[m.mes]
const Maiusc = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function mesKey(conta: string, ano: number, mes: number) {
  return `${conta}-${ano}-${String(mes + 1).padStart(2, '0')}`
}
function fmt(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
function chip(ativo: boolean): React.CSSProperties {
  return {
    border: `1.5px solid ${ativo ? NOITE : BORDA_CLARA}`, background: ativo ? NOITE : '#fff',
    color: ativo ? '#fff' : TINTA, borderRadius: 20, padding: '8px 14px', minHeight: 40,
    fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  }
}
const MAX_ATALHOS = 9
const corDoDisponivel = (disp: number) => (disp < 0 ? COR.erroTexto : COR.sucessoTexto)

export default function QuickLaunch() {
  const { user, contas, categorias, extratoData, faturaData, planos, updateExtratoMes, setFaturaData, setCategorias, perfil, saldoInicialDinheiro, cenarioPrevisao } = useApp()
  const { toast } = useToast()
  const navigate   = useNavigate()
  const isMobile   = useIsMobile()

  useEffect(() => {
    if (!isMobile) navigate('/novo-lancamento', { replace: true })
  }, [isMobile, navigate])
  // "Pagar contas" da Bússola abre aqui, já nas contas da semana.
  const location = useLocation()
  useEffect(() => {
    if (location.hash !== '#contas') return
    const t = setTimeout(() => document.getElementById('contas-da-semana')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [location.hash])

  const hoje = new Date()
  const ano  = hoje.getFullYear()
  const mes  = hoje.getMonth()
  const dia  = hoje.getDate()

  // Categoria → débito ou crédito → conta ou cartão → valor (26/10/2026,
  // pedido do Guilherme; antes era o mês, e o cartão fechado ia para
  // dezembro). Regras em utils/lancarPorMes.
  // Id da categoria — o nome não basta: variantes (Seguro · Civic, Seguro ·
  // March) têm o mesmo nome e são categorias diferentes.
  const [catSel, setCatSel] = useState<string | null>(null)
  const [etapa, setEtapa] = useState<'modo' | 'forma' | 'cartao' | 'valor'>('modo')
  const [forma, setForma] = useState<Forma | null>(null)
  const [quando, setQuando] = useState<'hoje' | 'ontem' | string>('hoje')
  const [calAberto, setCalAberto] = useState(false)
  const [parcelas, setParcelas] = useState(1)
  const [tipoSel, setTipoSel] = useState<'saida' | 'entrada'>('saida')
  const [valor, setValor]   = useState('')
  const [desc,  setDesc]    = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)

  // Lançar por voz (24/12/2026, pedido do Guilherme): a frase preenche os
  // passos de sempre e a pessoa confirma no "Registrar". `ditado` é o que ela
  // falou, enquanto a folha aberta veio da voz.
  const [vozAberta, setVozAberta] = useState(false)
  const [ajudaVoz, setAjudaVoz] = useState(false)
  const [ditado, setDitado] = useState<VozEntendida | null>(null)
  const jaLancadas = useMemo(() => vozAberta ? descricoesJaLancadas(extratoData, faturaData) : [], [vozAberta, extratoData, faturaData])

  // A conversa (24/12/2026, pedido do Guilherme): o app pergunta o que falta,
  // em voz alta, e volta a ouvir sozinho. Tocar na tela encerra a escuta.
  const [pergunta, setPergunta] = useState('')
  const semEntender = useRef(0)
  const escuta = useEscuta(responder)
  const [falaLigada, setFalaLigada] = useState(respostaFaladaLigada)
  useEffect(() => calar, [])
  // O "+" da barra chega pedindo a voz. O pedido sai do histórico na hora,
  // para recarregar ou voltar não ligar o microfone sozinho.
  const pedeVoz = (location.state as { voz?: boolean } | null)?.voz === true
  useEffect(() => {
    if (!pedeVoz) return
    navigate('/lancar', { replace: true, state: null })
    if (!reconhecimentoDeVoz()) return
    fecharInput(); setGerenciar(false); setVozAberta(true)
  }, [pedeVoz]) // eslint-disable-line react-hooks/exhaustive-deps

  // Gerenciamento do grid
  const [gerenciar, setGerenciar] = useState(false)
  // "+ Nova categoria" dentro do "adicionar": a mesma caixa de Lançamentos.
  const [novaCatAberta, setNovaCatAberta] = useState(false)
  const [pinLocal, setPinLocal]   = useState<Set<string>>(new Set())

  const valorRef = useRef<HTMLInputElement>(null)
  const conversaRef = useRef<HTMLDivElement>(null)

  const contasBanco = useMemo(() => contas.filter(ehContaDisponivel), [contas])
  const isCartao = forma?.tipo === 'cartao'

  // O saldo das contas é o MESMO do Radar e de Lançamentos (saldoConta).
  const depsSaldo: Deps = useMemo(() => ({
    extratoData: extratoData as Record<string, DadosMes>,
    faturaData: faturaData as Deps['faturaData'],
    contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao,
  }), [extratoData, faturaData, contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao])

  const saldoHoje = useMemo(() => saldoBancosEDinheiro(ano, mes, depsSaldo), [ano, mes, depsSaldo])
  const saldos = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of contasBanco) map[c.id] = saldoRealizadoConta(c.id, ano, mes, depsSaldo)
    map.dinheiro = saldoRealizadoConta('dinheiro', ano, mes, depsSaldo)
    return map
  }, [contasBanco, ano, mes, depsSaldo])

  // Previsto e realizado de cada categoria saem das linhas do Radar
  // (totaisDoMes), por (nome, variante) — cartão e dinheiro incluídos. Deste
  // mês e do próximo: o próximo já tem as parcelas lançadas.
  const mesAtual: MesRef = useMemo(() => ({ ano, mes }), [ano, mes])
  const linhasDoMes = (m: MesRef) => {
    const planoAno = planos[m.ano]
    const { saidasMap, entradasMap } = construirRealizadoMes({
      ano: m.ano, mes: m.mes, extratoData: extratoData as Record<string, DadosMes>,
      faturaData, contas, categorias, planoAno,
    })
    const t = totaisDoMes({ mes: m.mes, planoAno, categorias, cartaoNomes: nomesDeCartao(contas), entradasMap, saidasMap })
    const porChave = new Map<string, { prev: number; real: number }>()
    for (const l of t.saida.linhas) porChave.set(`saida|${catKey(l.nome, l.descricao)}`, { prev: l.prev, real: l.real })
    for (const l of t.entrada.linhas) porChave.set(`entrada|${catKey(l.nome, l.descricao)}`, { prev: l.prev, real: l.real })
    return porChave
  }
  // Este mês (débito) e o mês da fatura de cada cartão (crédito), que pode ser
  // o próximo ou o seguinte a ele.
  const cartoesHoje = useMemo(() => cartoesDoCredito(contas, hoje, 'saida', faturaData), [contas, dia, faturaData]) // eslint-disable-line react-hooks/exhaustive-deps
  const linhasPorMes = useMemo(() => {
    const map = new Map<number, Map<string, { prev: number; real: number }>>()
    for (const m of [mesAtual, ...cartoesHoje.map(c => c.mes)]) {
      const k = m.ano * 12 + m.mes
      if (!map.has(k)) map.set(k, linhasDoMes(m))
    }
    return map
  }, [planos, mesAtual, cartoesHoje, extratoData, faturaData, contas, categorias]) // eslint-disable-line react-hooks/exhaustive-deps

  const gastosHoje = useMemo(() => gastoDeHoje(contas, extratoData, faturaData, hoje), [contas, extratoData, faturaData, dia]) // eslint-disable-line react-hooks/exhaustive-deps

  // Categorias variáveis
  // Atalhos e lista de escolha em ordem alfabética de "Nome · Variante"
  // (pedido do Guilherme, 14/10/2026).
  const catsOrdenadas = useMemo(() => {
    const rot = (c: { nome: string; descricao?: string }) => c.descricao ? `${c.nome} · ${c.descricao}` : c.nome
    return [...categorias].sort((a, b) => rot(a).localeCompare(rot(b), 'pt-BR', { sensitivity: 'base' }))
  }, [categorias])
  const catsVariaveis = useMemo(() => catsOrdenadas.filter(c => !c.fixa), [catsOrdenadas])
  const hasAnyPin = useMemo(() => categorias.some(c => c.pinQuick === true), [categorias])
  // No máximo 9 atalhos, a grade 3 × 3 que cabe na tela (pedido do
  // Guilherme, 27/10/2026). Quem já tinha mais fica com os 9 primeiros
  // em ordem alfabética, e o Editar abre com esses 9 marcados.
  const catsGrid = useMemo(() => {
    const todas = hasAnyPin
      ? catsOrdenadas.filter(c => c.ativa && c.pinQuick === true)
      : catsOrdenadas.filter(c => c.ativa && !c.fixa)
    return todas.slice(0, MAX_ATALHOS)
  }, [catsOrdenadas, hasAnyPin])

  function abrirGerenciar() {
    setPinLocal(new Set(catsGrid.map(c => c.id)))
    setGerenciar(true)
  }
  function toggleLocal(catId: string) {
    setPinLocal(prev => {
      const n = new Set(prev)
      if (n.has(catId)) n.delete(catId)
      else if (n.size < MAX_ATALHOS) n.add(catId)
      return n
    })
  }
  function salvarPins() {
    setCategorias(prev => prev.map(c => ({ ...c, pinQuick: pinLocal.has(c.id) })))
    setGerenciar(false)
  }

  const catObj = catSel ? categorias.find(c => c.id === catSel) ?? null : null

  function linhaDaCategoria(c: { nome: string; descricao?: string; tipo: 'saida' | 'entrada' }, m: MesRef = mesAtual) {
    return linhasPorMes.get(m.ano * 12 + m.mes)?.get(`${c.tipo}|${catKey(c.nome, c.descricao)}`) ?? { prev: 0, real: 0 }
  }

  const bancos = useMemo(() => bancosDoDebito(contas), [contas])
  const cartoesCredito = useMemo(() => catObj?.tipo === 'saida' ? cartoesHoje : [], [catObj?.tipo, cartoesHoje])
  // Os meses das faturas, cada um com os cartões que vencem nele: com um
  // cartão fechado, são dois meses (pedido do Guilherme, 26/10/2026).
  const mesesDoCredito = useMemo(() => {
    const grupos: { m: MesRef; cartoes: Conta[] }[] = []
    for (const { cartao, mes: m } of cartoesCredito) {
      const g = grupos.find(x => x.m.ano === m.ano && x.m.mes === m.mes)
      if (g) g.cartoes.push(cartao); else grupos.push({ m, cartoes: [cartao] })
    }
    return grupos.sort((a, b) => (a.m.ano * 12 + a.m.mes) - (b.m.ano * 12 + b.m.mes))
  }, [cartoesCredito])
  const faturaDe = (c: Conta) => cartoesHoje.find(x => x.cartao.id === c.id)?.mes ?? mesAtual

  function abrirCat(c: typeof catsGrid[0]) {
    setCatSel(c.id); setTipoSel(c.tipo); setValor(''); setDesc(''); setParcelas(1); setQuando('hoje')
    setForma(null); setEtapa('modo'); setDitado(null)
  }
  function pararConversa() { calar(); escuta.parar() }
  function fecharInput() {
    pararConversa()
    setDitado(null); setCatSel(null); setValor(''); setDesc(''); setParcelas(1); setQuando('hoje'); setForma(null); setEtapa('modo')
  }
  function escolherForma(f: Forma) {
    pararConversa()
    setForma(f); setParcelas(f.tipo === 'cartao' ? ditado?.lido.parcelas ?? 1 : 1); setEtapa('valor')
    // Com o valor já ditado, o teclado não precisa subir por cima do botão.
    if (!ditado?.lido.valor) setTimeout(() => valorRef.current?.focus(), 80)
  }
  const respostaDe = (c: Categoria) => fraseDoDisponivel({
    nome: c.descricao ? `${c.nome}, ${c.descricao}` : c.nome, tipo: c.tipo, mes: nomeMes(mesAtual), ...linhaDaCategoria(c),
  })
  const contaDa = (f: Forma | null) => !f ? undefined : f.tipo === 'dinheiro' ? 'dinheiro' : f.conta?.id
  /** Mostra e fala a pergunta; depois volta a ouvir. */
  function perguntar(texto: string, comFala = falaLigada) {
    escuta.parar()
    setPergunta(texto)
    if (comFala) falar(texto, escuta.ouvir); else { calar(); escuta.ouvir() }
  }
  function trocarFala() {
    guardarRespostaFalada(!falaLigada); setFalaLigada(!falaLigada)
    perguntar(pergunta, !falaLigada)
  }
  /** Leva a folha ao passo que ainda falta e pergunta por ele. */
  function seguir(c: Categoria, f: Forma | null, v: number, modo: 'debito' | 'credito' | undefined, n: number, q: string, antes = '') {
    const entrada = c.tipo === 'entrada'
    const passo: PassoDaConversa = f ? (v > 0 ? 'confirmar' : 'valor')
      : modo === 'debito' ? 'banco' : modo === 'credito' && !entrada && cartoesHoje.length ? 'cartao' : 'modo'
    setEtapa(f ? 'valor' : passo === 'banco' ? 'forma' : passo === 'cartao' ? 'cartao' : 'modo')
    const nomesDosBancos = [...bancos.map(b => nomeDaConta(b, contas)), 'dinheiro']
    perguntar(antes + (passo === 'confirmar'
      ? perguntaDeConfirmar({ valor: v, categoria: c.descricao ? `${c.nome}, ${c.descricao}` : c.nome, conta: nomeDaForma(f!), cartao: f!.tipo === 'cartao', parcelas: n, quando: q })
      : perguntaDoPasso(passo, entrada, passo === 'cartao' ? cartoesHoje.map(x => nomeDaConta(x.cartao, contas)) : nomesDosBancos)))
  }
  const formaDita = (l: VozEntendida['lido'], c: Categoria): Forma | null => {
    const f = l.forma
    if (f?.tipo === 'dinheiro') return { tipo: 'dinheiro' }
    const conta = f && contas.find(x => x.id === f.contaId)
    return f && conta && !(f.tipo === 'cartao' && c.tipo === 'entrada') ? { tipo: f.tipo, conta } : null
  }
  const emMascara = (v: number) => paraMascara(v.toLocaleString('pt-BR', { minimumFractionDigits: 2 }))
  /** A primeira frase: abre a categoria no passo que ainda falta. */
  function preencherDaVoz(c: Categoria, v: VozEntendida) {
    const { valor: val, modo, parcelas: n, quando: q, descricao, consulta } = v.lido
    semEntender.current = 0
    setVozAberta(false)
    setCatSel(c.id); setTipoSel(c.tipo); setQuando(q); setDesc(descricao); setDitado(v)
    setValor(val ? emMascara(val) : '')
    // Pergunta: para no quadro do disponível, mesmo com a conta dita.
    if (consulta) { setForma(null); setParcelas(1); setEtapa('modo'); perguntar(respostaDe(c)); return }
    const f = formaDita(v.lido, c), vezes = f?.tipo === 'cartao' ? n : 1
    setForma(f); setParcelas(vezes)
    // Só a categoria: diz o disponível antes de perguntar.
    seguir(c, f, val ?? 0, modo, vezes, q, !f && !modo && !val ? `${respostaDe(c)} ` : '')
  }
  /** As frases seguintes, lidas contra o que já está na tela. */
  function responder(frase: string) {
    if (!catObj || !ditado) return
    const atual = parseBRL(valor)
    const passo: PassoDaConversa = forma ? (atual > 0 ? 'confirmar' : 'valor') : etapa === 'forma' ? 'banco' : etapa === 'cartao' ? 'cartao' : 'modo'
    const r = lerResposta(passo, frase, categorias, contas, { categoriaId: catObj.id, valor: atual, contaId: contaDa(forma) })
    if (r.tipo === 'cancelar') { fecharInput(); return }
    if (r.tipo === 'sim') { if (registrar()) { if (falaLigada) falar('Lançado.') } return }
    if (r.tipo === 'outra') { preencherDaVoz(categorias.find(c => c.id === r.lido.categoriaId)!, { frase, lido: r.lido }); return }
    setDitado({ frase, lido: r.tipo !== 'dados' ? ditado.lido
      : { ...ditado.lido, consulta: undefined, pix: r.lido.pix || (ditado.lido.pix && !r.lido.forma) } })
    if (r.tipo === 'nao') { perguntar('O que quer mudar?'); return }
    if (r.tipo !== 'dados') {
      // Duas tentativas; depois espera o toque, para não insistir no barulho.
      if (++semEntender.current > 2) { setPergunta('Não entendi. Toque no microfone ou escolha na tela.'); return }
      perguntar(pergunta.startsWith('Não entendi. ') ? pergunta : `Não entendi. ${ditado.lido.consulta ? perguntaDoPasso('modo', catObj.tipo === 'entrada') : pergunta}`)
      return
    }
    semEntender.current = 0
    const { lido } = r
    const f = formaDita(lido, catObj) ?? (lido.modo ? null : forma)
    const v = lido.valor ?? atual
    const n = f?.tipo !== 'cartao' ? 1 : lido.parcelas > 1 ? lido.parcelas : parcelas
    const q = lido.quando !== 'hoje' ? lido.quando : quando
    setForma(f); setParcelas(n); setQuando(q); setValor(v > 0 ? emMascara(v) : '')
    seguir(catObj, f, v, lido.modo ?? (passo === 'banco' ? 'debito' : passo === 'cartao' ? 'credito' : undefined), n, q)
  }
  function voltar() {
    if (etapa === 'valor') setEtapa(forma?.tipo === 'cartao' ? 'cartao' : 'forma')
    else setEtapa('modo')
  }

  function registrar(): boolean {
    const v = parseBRL(valor)
    if (!catObj || v <= 0 || !forma) return false
    const data = dataDoLancamento(quando)
    const [aL, mL, dL] = [data.getFullYear(), data.getMonth(), data.getDate()]
    const descricao = desc.trim() || catObj.nome
    const baseId = `v-${Date.now()}`
    // Antes da data do saldo da conta, já está no saldo (utils/saldoDesde).
    const trava = forma.tipo !== 'dinheiro' && lancamentoAntesDoSaldo(forma.conta, aL, mL, dL)
    if (trava) { pararConversa(); toast(trava, 'error'); return false }

    if (forma.tipo === 'cartao' && forma.conta) {
      // Mesmo formato da tela da fatura: fechamento, parcelas e compra como
      // `entrada` — ver lancarNaFatura. O valor digitado é o TOTAL da compra;
      // os centavos que sobram da divisão vão na 1ª parcela.
      const valores = dividirParcelas(v, parcelas)
      setFaturaData(prev => lancarNaFatura(prev, {
        cartao: comFechamentoDoMes(forma.conta!, prev, aL, mL), ano: aL, mes: mL, dia: dL,
        tipoDaCategoria: tipoSel, categoria: catObj.nome, subCategoria: catObj.descricao,
        descricao, valorParcela: valores[valores.length - 1], valores, parcelas, baseId,
      }))
    } else {
      const fp = forma.tipo === 'dinheiro' ? 'dinheiro'
        : ditado?.lido.pix ? 'pix'
        : catObj.formaPagamento === 'pix' || catObj.formaPagamento === 'transferencia' ? catObj.formaPagamento : 'debito'
      const conta = forma.tipo === 'dinheiro' ? 'dinheiro' : forma.conta!.id
      updateExtratoMes(mesKey(conta, aL, mL), prev => lancarNoExtrato(prev, {
        dia: dL, tipo: tipoSel, categoria: catObj.nome, subCategoria: catObj.descricao, descricao,
        valor: v, formaPagamento: fp, id: baseId,
      }))
    }

    setFeedback(`✓ Lançado · ${nomeDaForma(forma)}`)
    fecharInput()
    setTimeout(() => setFeedback(null), 2000)
    return true
  }

  const nomeDaForma = (f: Forma) => f.tipo === 'dinheiro' ? 'Dinheiro'
    : f.conta ? nomeDaConta(f.conta, contas) : f.tipo === 'cartao' ? 'Cartão' : 'Banco'

  const dataHoje = hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const hora = hoje.getHours()
  const saudacao = hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite'
  const nomeUser = perfil.apelido || perfil.nome.split(' ')[0] || user?.email?.split('@')[0] || 'Usuário'

  /** O disponível da categoria num mês, em letra grande (débito). */
  function DisponivelDoMes({ m }: { m: MesRef }) {
    if (!catObj) return null
    const { prev, real } = linhaDaCategoria(catObj, m)
    const receita = catObj.tipo === 'entrada'
    const disp = prev - real
    return prev > 0 ? (
      <>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>
          {receita ? (disp > 0 ? 'falta receber' : 'recebido') : disp >= 0 ? 'disponível' : 'passou'} em {nomeMes(m)}
        </span>
        <span style={{ fontSize: 22, fontWeight: 800, color: receita ? COR.texto : corDoDisponivel(disp), letterSpacing: '-.4px', overflowWrap: 'anywhere' }}>
          {fmt(Math.abs(disp))}
        </span>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>{receita ? 'recebeu' : 'gastou'} {fmt(real)} de {fmt(prev)}</span>
      </>
    ) : (
      <>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>sem plano em {nomeMes(m)}</span>
        <span style={{ fontSize: 22, fontWeight: 800, color: COR.texto, overflowWrap: 'anywhere' }}>{fmt(real)}</span>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>{receita ? 'recebido' : 'gasto'} no mês</span>
      </>
    )
  }

  const cartaoBranco: React.CSSProperties = {
    width: '100%', textAlign: 'left', background: '#fff', border: `1px solid ${BORDA_CLARA}`,
    borderRadius: 18, padding: '14px 14px', fontFamily: 'inherit', boxSizing: 'border-box',
    display: 'flex', flexDirection: 'column', gap: 4, boxShadow: M.sombra,
  }
  const CabecalhoModo = ({ icone, titulo, legenda }: { icone: string; titulo: string; legenda: string }) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
      <span aria-hidden style={{ width: 40, height: 40, borderRadius: 12, background: NOITE,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <i className={`ti ${icone}`} style={{ color: AMBAR, fontSize: 21 }} />
      </span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontFamily: FONTE_TITULO, fontSize: 21, fontWeight: 700, lineHeight: 1.1, color: TINTA }}>{titulo}</span>
        <span style={{ display: 'block', fontSize: 13, color: COR.textoSuave }}>{legenda}</span>
      </span>
    </span>
  )

  /** Débito: banco ou dinheiro, conta neste mês. */
  function QuadroDebito() {
    if (!catObj) return null
    const receita = catObj.tipo === 'entrada'
    return (
      <button onClick={() => setEtapa('forma')} style={{ ...cartaoBranco, cursor: 'pointer' }}
        aria-label={`${receita ? 'Banco ou dinheiro' : 'Débito'}: conta em ${nomeMes(mesAtual)}`}>
        <CabecalhoModo icone="ti-building-bank" titulo={receita ? 'Banco ou dinheiro' : 'Débito'}
          legenda={receita ? 'Entra no banco ou no dinheiro hoje' : 'Sai do banco ou do dinheiro hoje'} />
        <DisponivelDoMes m={mesAtual} />
        <span style={{ fontSize: 13, fontWeight: 700, color: TINTA, marginTop: 4 }}>Escolher a conta ›</span>
      </button>
    )
  }

  /** O disponível da categoria num mês, numa linha (crédito). */
  function DisponivelNaLinha({ m }: { m: MesRef }) {
    const { prev, real } = linhaDaCategoria(catObj!, m)
    const disp = prev - real
    return (
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '8px 0', borderTop: '1px solid #eef2f8' }}>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>
          {prev > 0 ? (disp >= 0 ? 'disponível' : 'passou') : 'sem plano'} em <b style={{ color: COR.texto }}>{nomeMes(m)}{m.ano !== ano ? ` de ${m.ano}` : ''}</b>
        </span>
        <span style={{ fontSize: 20, fontWeight: 800, color: prev > 0 ? corDoDisponivel(disp) : COR.texto, letterSpacing: '-.3px', overflowWrap: 'anywhere' }}>
          {fmt(prev > 0 ? Math.abs(disp) : real)}
        </span>
        <span style={{ fontSize: 13, color: COR.textoSuave }}>{prev > 0 ? `gastou ${fmt(real)} de ${fmt(prev)}` : 'gasto no mês'}</span>
      </span>
    )
  }

  /** Crédito: o disponível da categoria em cada mês de fatura. */
  function QuadroCredito() {
    if (!catObj) return null
    const sem = mesesDoCredito.length === 0
    return (
      <button onClick={() => !sem && setEtapa('cartao')} disabled={sem}
        aria-label={`Crédito: ${mesesDoCredito.map(g => nomeMes(g.m)).join(' e ')}`}
        style={{ ...cartaoBranco, cursor: sem ? 'default' : 'pointer' }}>
        <CabecalhoModo icone="ti-credit-card" titulo="Crédito"
          legenda={mesesDoCredito.length > 1 ? 'A compra cai na fatura de um destes meses' : 'A compra cai na fatura do cartão'} />
        {sem
          ? <span style={{ fontSize: 13, color: COR.textoSuave }}>Nenhum cartão cadastrado.</span>
          : mesesDoCredito.map(g => <DisponivelNaLinha key={g.m.ano * 12 + g.m.mes} m={g.m} />)}
        {!sem && <span style={{ fontSize: 13, fontWeight: 700, color: TINTA, marginTop: 4 }}>Escolher o cartão ›</span>}
      </button>
    )
  }

  function LinhaCartao({ cartao }: { cartao: Conta }) {
    return (
      <button onClick={() => escolherForma({ tipo: 'cartao', conta: cartao })}
        aria-label={nomeDaConta(cartao, contas)}
        style={{
          display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 56, padding: '10px 4px',
          background: 'none', border: 'none', borderTop: '1px solid #eef2f8', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        }}>
        <span aria-hidden style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, fontSize: 20, background: '#f5f3ff',
          display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <IconeCat icone={cartao.icone || '💳'} cor={corDoIcone(cartao.cor ?? COR.azul)} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: COR.texto, overflowWrap: 'anywhere' }}>{nomeDaConta(cartao, contas)}</span>
          {cartao.diaVencimento != null && (
            <span style={{ display: 'block', fontSize: 13, color: COR.textoSuave, marginTop: 2 }}>vence dia {cartao.diaVencimento}</span>
          )}
        </span>
        <span aria-hidden style={{ color: COR.textoSuave, fontSize: 20 }}>›</span>
      </button>
    )
  }

  /** Uma forma de pagar na lista: nome, e o saldo ou o mês da fatura. */
  function LinhaForma({ f }: { f: Forma }) {
    const cartao = f.tipo === 'cartao' && f.conta
    const legenda = f.tipo === 'dinheiro' ? `saldo ${fmt(saldos.dinheiro ?? 0)}`
      : cartao ? `fatura de ${nomeMes(faturaDe(f.conta!))}`
      : `${f.conta?.nome ?? ''} · saldo ${fmt(saldos[f.conta!.id] ?? 0)}`
    const icone = f.tipo === 'dinheiro' ? <i className="ti ti-cash" style={{ color: '#15803d' }} /> : <IconeCat icone={f.conta?.icone || (cartao ? '💳' : '🏦')} cor={corDoIcone(f.conta?.cor ?? COR.azul)} />
    return (
      <button onClick={() => escolherForma(f)} style={{
        display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 56, padding: '10px 4px',
        background: 'none', border: 'none', borderTop: '1px solid #eef2f8', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      }}>
        <span aria-hidden style={{
          width: 42, height: 42, borderRadius: '50%', flexShrink: 0, fontSize: 20,
          background: f.tipo === 'cartao' ? '#f5f3ff' : f.tipo === 'dinheiro' ? '#f0fdf4' : '#eff6ff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{icone}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: COR.texto }}>{nomeDaForma(f)}</span>
          <span style={{ display: 'block', fontSize: 13, color: COR.textoSuave, marginTop: 2 }}>{legenda}</span>
        </span>
        <span aria-hidden style={{ color: COR.textoSuave, fontSize: 20 }}>›</span>
      </button>
    )
  }

  const tituloGrupo: React.CSSProperties = {
    fontSize: 13, fontWeight: 700, color: COR.textoSuave, textTransform: 'uppercase', letterSpacing: '.4px', margin: '14px 4px 2px',
  }

  return (
    <div style={{
      // Fundo todo azul, como o Resumo (15/12/2026, pedido do Guilherme).
      minHeight: '100vh', background: 'var(--cx-azul)', backgroundAttachment: 'fixed',
      display: 'flex', flexDirection: 'column',
      fontFamily: FONTE_SITE,
      paddingBottom: 80,
    }}>
      <style>{`@keyframes vozPulso{0%{box-shadow:0 0 0 0 rgba(245,185,66,.55)}100%{box-shadow:0 0 0 16px rgba(245,185,66,0)}}@media (prefers-reduced-motion:reduce){.voz-pulso{animation:none!important}}@keyframes slideUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}`}</style>

      {/* Header: título e o gasto de hoje, somando bancos, dinheiro e cartões. */}
      {/* O topo escuro da página do Educador, com as duas ondas (19/11/2026). */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        padding: 'calc(16px + env(safe-area-inset-top)) 20px 8px', flexShrink: 0,
      }}>
        <div style={{ position: 'relative' }}>
          <RotuloTopo icone="ti-bolt">Lançamento rápido</RotuloTopo>
          <h1 style={{ margin: '6px 0 0', fontFamily: FONTE_TITULO, fontSize: 28, fontWeight: 700, lineHeight: 1.05, color: '#fff' }}>{saudacao}, {nomeUser} 👋</h1>
          <div style={{ color: 'rgba(255,255,255,.78)', fontSize: 15, marginTop: 6 }}>
            {gastosHoje > 0
              ? <>Hoje você já gastou <b style={{ color: '#fff' }}>{fmt(gastosHoje)}</b></>
              : <>{Maiusc(dataHoje)}</>}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div style={{ flex: 1, padding: '16px 16px 6px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <button type="button" onClick={() => setVozAberta(true)} style={{
            flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, padding: '0 14px',
            background: '#fff', border: `1px solid ${BORDA_CLARA}`, borderRadius: 22, boxSizing: 'border-box',
            cursor: 'pointer', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, color: TINTA,
          }}>
            <i aria-hidden className="ti ti-microphone" style={{ fontSize: 21 }} />Lançar por voz
          </button>
          <button type="button" onClick={() => setAjudaVoz(true)} aria-label="O que falar para lançar por voz" style={{
            width: 44, height: 44, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.6)', background: 'rgba(255,255,255,.14)',
            color: '#fff', fontSize: 18, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
          }}>?</button>
        </div>
        <div style={{
          marginBottom: 12, marginTop: 2,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10,
        }}>
          <span>
            <RotuloTopo icone="ti-apps">Seus atalhos</RotuloTopo>
            <span style={{ display: 'block', fontFamily: FONTE_TITULO, fontSize: 25, fontWeight: 700, lineHeight: 1.05, color: '#fff', marginTop: 4 }}>O que você gastou?</span>
          </span>
          <button
            onClick={abrirGerenciar}
            style={{
              border: '1.5px solid rgba(255,255,255,.6)', background: 'rgba(255,255,255,.14)', color: '#fff',
              fontSize: 14, fontWeight: 700, cursor: 'pointer',
              borderRadius: 20, padding: '7px 14px',
              fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4,
            }}
          >Editar</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 8 }}>
          {/* As categorias e UM "adicionar": seis quadros vazios empurravam as
              contas da semana para fora da tela. */}
          {Array.from({ length: Math.min(catsGrid.length + 1, MAX_ATALHOS) }, (_, i) => {
            const c = catsGrid[i]
            if (!c) {
              return (
                <button
                  key={`add-${i}`}
                  onClick={abrirGerenciar}
                  style={{
                    background: 'transparent',
                    border: '2px dashed rgba(255,255,255,.55)',
                    borderRadius: 18, padding: '14px 8px', minHeight: 112,
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', gap: 5,
                    cursor: 'pointer', transition: 'all .15s',
                  }}
                >
                  <span style={{ fontSize: 26, color: '#fff', fontWeight: 300, lineHeight: 1 }}>+</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>adicionar</span>
                </button>
              )
            }
            const active     = catSel === c.id
            return (
              <button
                key={c.id}
                onClick={() => catSel === c.id ? fecharInput() : abrirCat(c)}
                // Quadro azul como o topo (pedido do Guilherme, 10/10/2026), com
                // o círculo do ícone em cinza claro. No azul, a paleta escura:
                // #86efac 4,8 e #fdba74 5,2 no extremo #1e40af; rótulo a 75%.
                style={{
                  background: '#fff',
                  border: active ? `2px solid ${TINTA}` : `1px solid ${BORDA_CLARA}`, boxShadow: '0 8px 20px rgba(11,37,69,.08)',
                  borderRadius: 18, padding: '14px 6px', minHeight: 112, minWidth: 0,
                  fontFamily: 'inherit',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  cursor: 'pointer', transform: active ? 'scale(.95)' : undefined,
                  transition: 'all .15s',
                }}
              >
                <span aria-hidden style={{
                  width: 46, height: 46, borderRadius: '50%', fontSize: 24,
                  background: `${c.cor && c.cor.length === 7 ? c.cor : '#1a56db'}1f`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}><IconeCat icone={c.icone} cor={corDoIcone(c.cor)} /></span>
                {/* Nome inteiro, com a variante, e sem valor: o disponível
                    depende do mês em que se paga, que só se escolhe depois
                    (pedido do Guilherme, 14/10/2026). */}
                <span style={{ fontSize: 14, fontWeight: 600, color: TINTA, textAlign: 'center', lineHeight: 1.25,
                  maxWidth: '100%', overflowWrap: 'anywhere', hyphens: 'auto' }}>
                  {c.descricao ? `${c.nome} · ${c.descricao}` : c.nome}
                </span>
              </button>
            )
          })}
        </div>

        {/* Contas da semana, com "Pagar" — vieram da Bússola: pagar e lançar
            são o mesmo gesto do dia. */}
        <div id="contas-da-semana" style={{ scrollMarginTop: 16, marginTop: 16 }}>
          <ContasAPagarRapido deps={depsSaldo} saldoHoje={saldoHoje} vazio="Nada vence nesta semana" />
        </div>

      </div>

      {/* ── Lançar: mês → forma de pagar → valor ── */}
      {catSel && catObj && (
        <>
          <div onClick={fecharInput} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 110 }} />
          <div role="dialog" aria-label={`Lançar em ${catObj.nome}`} style={{
            position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 111,
            background: '#fff', borderRadius: '20px 20px 0 0', maxHeight: '88vh',
            display: 'flex', flexDirection: 'column', animation: 'slideUp .2s ease',
          }}>
            <ModalTopo raio={20} voltar={etapa !== 'modo' ? voltar : undefined} onFechar={fecharInput}
              icone={<IconeCat icone={catObj.icone || '💰'} cor="#fff" tamanho={22} />}
              rotulo={etapa === 'modo' && ditado?.lido.consulta ? 'Consulta' : etapa === 'modo' ? (catObj.tipo === 'entrada' ? 'Onde entrou?' : 'Débito ou crédito?')
                : etapa === 'forma' ? (catObj.tipo === 'entrada' ? 'Em qual conta?' : 'Débito · de qual conta?')
                : etapa === 'cartao' ? 'Crédito · qual cartão?'
                : isCartao && forma?.conta ? `${nomeDaForma(forma)} · fatura de ${nomeMes(faturaDe(forma.conta))}`
                : `${catObj.tipo === 'entrada' ? '' : 'Débito · '}${forma ? nomeDaForma(forma) : ''}`}
              titulo={catObj.descricao ? `${catObj.nome} · ${catObj.descricao}` : catObj.nome} />
            {/* Tocou nos passos ou nos campos: quem conduz agora é a mão. */}
            <div onClickCapture={e => { if (ditado && !conversaRef.current?.contains(e.target as Node)) pararConversa() }}
              style={{ overflowY: 'auto', padding: '14px 16px calc(16px + env(safe-area-inset-bottom))' }}>

            {ditado && (
              <div ref={conversaRef} style={{ background: '#f2f6fc', border: `1px solid ${BORDA_CLARA}`, borderRadius: 14, padding: '12px', marginBottom: 12 }}>
                <div style={{ fontSize: 14, color: COR.textoSuave, lineHeight: 1.35, overflowWrap: 'anywhere' }}>Você: “{ditado.frase}”</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                  <button type="button" onClick={() => { calar(); if (escuta.ouvindo) escuta.parar(); else { semEntender.current = 0; escuta.ouvir() } }}
                    aria-label={escuta.ouvindo ? 'Parar de ouvir' : 'Responder por voz'} className={escuta.ouvindo ? 'voz-pulso' : undefined}
                    style={{ width: 52, height: 52, borderRadius: '50%', border: 'none', background: NOITE, cursor: 'pointer', flexShrink: 0,
                      animation: escuta.ouvindo ? 'vozPulso 1.3s ease-out infinite' : undefined }}>
                    <i aria-hidden className="ti ti-microphone" style={{ color: AMBAR, fontSize: 26 }} />
                  </button>
                  <div aria-live="polite" style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 700, color: TINTA, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{pergunta}</div>
                    <div style={{ fontSize: 14, color: COR.textoSuave, marginTop: 3, overflowWrap: 'anywhere' }}>
                      {escuta.ouvindo ? escuta.parcial || 'Ouvindo…'
                        : /bloqueado|internet|navegador/.test(escuta.aviso) ? escuta.aviso : 'Toque no microfone para responder'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {podeFalar() && (
                    <button type="button" onClick={trocarFala} style={chip(false)}>
                      <i className={`ti ${falaLigada ? 'ti-volume-off' : 'ti-volume'}`} aria-hidden style={{ verticalAlign: -2, marginRight: 6 }} />
                      {falaLigada ? 'Desligar a fala' : 'Ligar a fala'}
                    </button>
                  )}
                  <button type="button" onClick={() => { fecharInput(); setVozAberta(true) }} style={chip(false)}>Começar de novo</button>
                </div>
              </div>
            )}

            {etapa === 'modo' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <QuadroDebito />
                {catObj.tipo === 'saida' && <QuadroCredito />}
              </div>
            )}

            {etapa === 'forma' && (
              <div>
                {bancos.length > 0 && <div style={tituloGrupo}><i className="ti ti-building-bank" aria-hidden style={{ verticalAlign: -2 }} /> Banco</div>}
                {bancos.map(c => <LinhaForma key={c.id} f={{ tipo: 'banco', conta: c }} />)}
                <div style={tituloGrupo}><i className="ti ti-cash" aria-hidden style={{ verticalAlign: -2 }} /> Dinheiro</div>
                <LinhaForma f={{ tipo: 'dinheiro' }} />
              </div>
            )}

            {etapa === 'cartao' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mesesDoCredito.map(g => (
                  <div key={g.m.ano * 12 + g.m.mes} style={{ ...cartaoBranco, gap: 0 }}>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 10 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: COR.texto }}>Fatura de {nomeMes(g.m)}{g.m.ano !== ano ? ` de ${g.m.ano}` : ''}</span>
                      <DisponivelDoMes m={g.m} />
                    </span>
                    {g.cartoes.map(c => <LinhaCartao key={c.id} cartao={c} />)}
                  </div>
                ))}
              </div>
            )}

            {etapa === 'valor' && (
              <>
                {/* Quando, parcelas e o último valor da categoria. */}
                <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap', alignItems: 'center', position: 'relative' }}>
                  {(['hoje', 'ontem'] as const).map(q => (
                    <button key={q} onClick={() => setQuando(q)} style={chip(quando === q)}>
                      {q === 'hoje' ? 'Hoje' : 'Ontem'}
                    </button>
                  ))}
                  {/* Outro dia: o calendário do mês, até hoje (27/10/2026, pedido dele). */}
                  <button type="button" onClick={() => setCalAberto(v => !v)} aria-label="Escolher outro dia"
                    style={{ ...chip(quando !== 'hoje' && quando !== 'ontem'), display: 'inline-flex', alignItems: 'center', height: 40, boxSizing: 'border-box' }}>
                    {quando !== 'hoje' && quando !== 'ontem'
                      ? dataDoLancamento(quando).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                      : <><i className="ti ti-calendar" aria-hidden style={{ marginRight: 4 }} />Outro dia</>}
                  </button>
                  {calAberto && (() => {
                    const sel = dataDoLancamento(quando)
                    return (
                      <CalendarioMes grande ate={{ dia, mes, ano }}
                        selecionada={{ dia: sel.getDate(), mes: sel.getMonth(), ano: sel.getFullYear() }}
                        onFechar={() => setCalAberto(false)}
                        onEscolher={d => setQuando(`${d.ano}-${String(d.mes + 1).padStart(2, '0')}-${String(d.dia).padStart(2, '0')}`)} />
                    )
                  })()}
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <input
                    ref={valorRef}
                    value={valor}
                    onChange={e => setValor(mascaraCentavos(e.target.value))}
                    onKeyDown={e => e.key === 'Enter' && registrar()}
                    placeholder={parcelas > 1 ? 'Valor total' : 'R$ 0,00'}
                    aria-label={parcelas > 1 ? 'Valor total da compra' : 'Valor'}
                    inputMode="decimal"
                    style={{
                      flex: 1, border: `2px solid ${TINTA}`, borderRadius: 12,
                      padding: '10px 12px', fontSize: 30, fontWeight: 700, minWidth: 0, fontFamily: FONTE_TITULO,
                      color: TINTA, background: '#f2f6fc',
                      outline: 'none', textAlign: 'center',
                    }}
                  />
                  {/* No crédito, as parcelas ficam ao lado do valor total. */}
                  {isCartao && (
                    <label style={{ position: 'relative', flex: '0 0 112px', display: 'flex' }}>
                      <select
                        value={parcelas}
                        onChange={e => setParcelas(Number(e.target.value))}
                        aria-label="Parcelas"
                        style={{
                          width: '100%', appearance: 'none', border: `2px solid ${TINTA}`, borderRadius: 12,
                          padding: '0 30px 0 12px', fontSize: 17, fontWeight: 800, color: TINTA,
                          background: '#f2f6fc', fontFamily: 'inherit', outline: 'none', cursor: 'pointer',
                        }}
                      >
                        {Array.from({ length: 24 }, (_, i) => i + 1).map(n => (
                          <option key={n} value={n}>{n === 1 ? 'À vista' : `${n}×`}</option>
                        ))}
                      </select>
                      <i className="ti ti-chevron-down" aria-hidden style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: TINTA, pointerEvents: 'none' }} />
                    </label>
                  )}
                </div>
                {parcelas > 1 && parseBRL(valor) > 0 && (() => {
                  const [primeira, demais] = dividirParcelas(parseBRL(valor), parcelas)
                  return (
                    <div style={{ fontSize: 14, color: COR.textoSuave, marginTop: -4, marginBottom: 8, textAlign: 'center' }}>
                      {primeira === demais
                        ? <>{parcelas}× de <b style={{ color: COR.texto }}>{fmt(demais)}</b></>
                        : <>1ª de <b style={{ color: COR.texto }}>{fmt(primeira)}</b> e {parcelas === 2 ? '2ª' : `mais ${parcelas - 1}×`} de <b style={{ color: COR.texto }}>{fmt(demais)}</b></>}
                      {' '}· total {fmt(parseBRL(valor))}
                    </div>
                  )
                })()}
                <input
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && registrar()}
                  placeholder="Descrição (opcional)"
                  style={{
                    width: '100%', boxSizing: 'border-box', border: `1.5px solid ${COR.borda}`, borderRadius: 12,
                    padding: '12px 12px', fontSize: 16, color: COR.texto, marginBottom: 10,
                    background: '#f8fafc', outline: 'none', fontFamily: 'inherit',
                  }}
                />


                <button
                  onClick={registrar}
                  style={{
                    width: '100%', padding: 14, border: 'none', borderRadius: 14,
                    background: NOITE,
                    color: '#fff', fontSize: 15, fontWeight: 700, minHeight: 48,
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >{isCartao ? <><i className="ti ti-credit-card" aria-hidden style={{ verticalAlign: -2 }} /> Lançar na fatura</> : '✓ Registrar lançamento'}</button>
              </>
            )}
            </div>
          </div>
        </>
      )}

      {vozAberta && (
        <LancarPorVoz categorias={categorias} contas={contas} jaLancadas={jaLancadas}
          onFechar={() => setVozAberta(false)} onEntendido={preencherDaVoz}
          onAjuda={() => { setVozAberta(false); setAjudaVoz(true) }}
          onContaFixa={() => {
            setVozAberta(false)
            document.getElementById('contas-da-semana')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }} />
      )}

      {ajudaVoz && (
        <AjudaDaVoz categoria={catsGrid.find(c => c.tipo === 'saida' && !c.fixa && !c.descricao)?.nome}
          cartao={cartoesHoje[0] && nomeDaConta(cartoesHoje[0].cartao, contas)}
          onFechar={() => setAjudaVoz(false)} onFalar={() => { setAjudaVoz(false); setVozAberta(true) }} />
      )}

      {/* Feedback toast */}
      {feedback && (
        <div role="status" style={{
          position: 'fixed', top: '45%', left: '50%',
          transform: 'translate(-50%,-50%)',
          background: COR.sucessoTexto, color: '#fff', borderRadius: 14,
          padding: '14px 24px', fontSize: 15, fontWeight: 600,
          zIndex: 200, boxShadow: '0 8px 30px rgba(22,163,74,.4)',
          whiteSpace: 'nowrap',
        }}>
          {feedback}
        </div>
      )}

      <NleNovaCategoria aberto={novaCatAberta} tipo="saida" isDinheiro={false}
        contaId={(contas.find(c => c.preferida && ehContaDisponivel(c)) ?? contas.find(ehContaDisponivel))?.id}
        categorias={categorias} onFechar={() => setNovaCatAberta(false)}
        onCriar={c => {
          // Com atalhos escolhidos, a nova entra neles; sem, a grade mostra todas as variáveis.
          const nova = hasAnyPin && catsGrid.length < MAX_ATALHOS ? { ...c, pinQuick: true } : c
          setCategorias(prev => [...prev, nova])
          setNovaCatAberta(false); setGerenciar(false)
          abrirCat(nova)
        }} />
      {/* ── Bottom sheet: gerenciar categorias do grid ── */}
      {gerenciar && (
        <>
          <div
            onClick={() => setGerenciar(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 110 }}
          />
          <div style={{
            position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 111,
            background: '#fff', borderRadius: '20px 20px 0 0',
            maxHeight: '82vh', display: 'flex', flexDirection: 'column',
            animation: 'slideUp .25s ease',
          }}>
            <ModalTopo raio={20} icone="ti-layout-grid" rotulo="Lançar" titulo="Categorias no Início"
              subtitulo="Escolha até 9 categorias para o lançamento rápido" onFechar={() => setGerenciar(false)} />

            {/* Fixo acima da lista, que rola sozinha (pedido do Guilherme, 18/10/2026). */}
            <div style={{ padding: '12px 20px', borderBottom: `1px solid ${COR.borda}`, flexShrink: 0 }}>
              <button type="button" onClick={() => setNovaCatAberta(true)} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', minHeight: 48,
                border: 'none', borderRadius: 14, background: NOITE, cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: '#fff',
              }}>
                <i className="ti ti-plus" aria-hidden style={{ fontSize: 20 }} /> Nova categoria
              </button>
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {catsVariaveis.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: COR.textoSuave, fontSize: 13 }}>
                  Nenhuma categoria variável cadastrada.
                </div>
              ) : (
                ['saida', 'entrada'].map(tipo => {
                  const cats = catsVariaveis.filter(c => c.tipo === tipo)
                  if (cats.length === 0) return null
                  return (
                    <div key={tipo}>
                      <div style={{
                        fontSize: 12, fontWeight: 700, color: COR.textoSuave, textTransform: 'uppercase',
                        letterSpacing: '.5px', padding: '12px 20px 6px', background: '#f8fafc',
                      }}>
                        <i className={`ti ${tipo === 'saida' ? 'ti-arrow-up-right' : 'ti-arrow-down-left'}`} aria-hidden style={{ verticalAlign: -2 }} /> {tipo === 'saida' ? 'Saídas' : 'Entradas'}
                      </div>
                      {cats.map(c => {
                        const ativo = pinLocal.has(c.id)
                        const travado = !ativo && pinLocal.size >= MAX_ATALHOS
                        return (
                          <div
                            key={c.id}
                            onClick={() => toggleLocal(c.id)}
                            aria-disabled={travado || undefined}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 12,
                              padding: '12px 20px', cursor: travado ? 'default' : 'pointer',
                              opacity: travado ? .5 : 1,
                              borderBottom: `1px solid ${COR.borda}`,
                              background: ativo ? '#f0f7ff' : '#fff',
                              transition: 'background .15s',
                            }}
                          >
                            <span style={{ fontSize: 24, opacity: c.ativa ? 1 : .4, flexShrink: 0 }}><IconeCat icone={c.icone} cor={corDoIcone(c.cor)} /></span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 14, fontWeight: 600, color: c.ativa ? COR.texto : '#94a3b8' }}>
                                {c.descricao ? `${c.nome} · ${c.descricao}` : c.nome}
                              </div>
                              {/* Grupo embaixo: com a variante, distingue "Seguro · Civic"
                                  de "Seguro · March" (pedido do Guilherme, 14/10/2026). */}
                              {(() => {
                                const sub = [grupoDaCategoria(c.nome, c.descricao, categorias), c.ativa ? undefined : 'inativa']
                                  .filter(Boolean).join(' · ')
                                return sub && <div style={{ fontSize: 12, color: c.ativa ? COR.textoSuave : '#94a3b8', marginTop: 1 }}>{sub}</div>
                              })()}
                            </div>
                            <div style={{
                              width: 44, height: 24, borderRadius: 12, flexShrink: 0,
                              background: ativo ? COR.azul : '#e2e8f0',
                              position: 'relative', transition: 'background .2s',
                            }}>
                              <div style={{
                                width: 20, height: 20, borderRadius: '50%', background: '#fff',
                                position: 'absolute', top: 2, left: ativo ? 22 : 2,
                                transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.2)',
                              }}/>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })
              )}
            </div>

            <div style={{ padding: '12px 20px 20px', borderTop: `1px solid ${COR.borda}` }}>
              <div style={{ fontSize: 13, color: pinLocal.size >= MAX_ATALHOS ? COR.texto : COR.textoSuave,
                fontWeight: pinLocal.size >= MAX_ATALHOS ? 600 : 400, textAlign: 'center', marginBottom: 10 }}>
                {pinLocal.size} de {MAX_ATALHOS} atalhos
                {pinLocal.size >= MAX_ATALHOS && <> · desmarque um para escolher outro</>}
              </div>
              <button
                onClick={salvarPins}
                style={{
                  width: '100%', padding: '13px', border: 'none', borderRadius: 14,
                  background: NOITE,
                  color: '#fff', fontSize: 15, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >Salvar</button>
            </div>
          </div>
        </>
      )}

      <BottomNav />
    </div>
  )
}
