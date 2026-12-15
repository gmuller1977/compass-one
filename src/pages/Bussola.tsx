import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMesDaInicio } from '../components/inicio/useMesDaInicio'
import { useMesQueFechou } from '../components/inicio/useMesQueFechou'
import { STATUS_HERO, statusDoMes } from '../components/inicio/statusHero'
import { mensagemDaChegada, COR_CHEGADA, COR_MENSAGEM, estadoDoMes, mensagemDoMes, mensagemComComprasDeAntes } from '../utils/mensagemDoMes'
import { comprasDeAntesNoMes } from '../utils/primeiroPlano'
import RevisaoPlanoDialog from '../components/acompanhamento/RevisaoPlanoDialog'
import { MemoriaSaldo } from '../components/novoLancamentoExtrato/NleExtrato'
import BottomNav from '../components/BottomNav'
import LembreteDiarioCard from '../components/LembreteDiario'
import ConviteInstalar from '../components/ConviteInstalar'
import ConferirSaldosCard from '../components/inicio/ConferirSaldosCard'
import DebitosAutomaticosCard from '../components/inicio/DebitosAutomaticosCard'
import CartoesCard from '../components/inicio/CartoesCard'
import PlanoResumidoCard from '../components/inicio/PlanoResumidoCard'
import ContasAVencerCard from '../components/ContasAVencerCard'
import { Cartao, Linha, OlhoIcone, OndasTopo, Pilula, RotuloTopo, SeletorCenario, TituloCartao } from '../components/mobile/ui'
import { FONTE_SITE, FONTE_TITULO, M, numeroQueCabe, mostrar, pilulaTopo, useValoresOcultos } from '../components/mobile/estilo'
import { bussolaDoMes } from '../utils/bussolaDoMes'
import type { Aviso } from '../utils/avisosDoMes'
import { COR } from '../utils/cores'
import { aplicadoNoMes, isoDe } from '../utils/investimentos'
import { useMensagensNaoLidas } from '../components/mensagens/useMensagensNaoLidas'
import { textoDoSelo } from '../utils/mensagens'

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

// Sobre o azul do topo (#0f2878 → #1e40af, medido no extremo claro): branco
// 8,7; rótulo a 75% 5,1; #fdba74 5,2; #86efac 4,8.
const ROTULO = 'rgba(255,255,255,.75)'

/**
 * A Início do celular, no desenho dos apps de banco (redesenho de 10/10/2026,
 * pedido do Guilherme: "frio, letras pequenas, muito texto").
 *
 *   - Topo azul com o resumo do mês (pedido do Guilherme, 10/10/2026): o
 *     saldo atual de bancos e dinheiro, e o saldo final previsto com os três
 *     cenários ali mesmo. Logo abaixo, previsto × realizado com o resultado
 *     e a folga da variável (`ritmoDoMes`). O olho esconde os valores.
 *   - Sem atalhos redondos (19/10/2026, pedido do Guilherme, como no
 *     computador): Lançar, Radar e Plano estão na barra de baixo.
 *   - Cartões curtos: uma lista com ícone colorido da categoria e o valor à
 *     direita. Explicação só quando tocada ("como cheguei").
 *
 * As quatro perguntas e os números são os mesmos da Fase 3: tudo vem de
 * utils/bussolaDoMes, que chama as funções da Início do computador (prova60).
 * Só o desenho mudou.
 */
export default function Bussola() {
  const navigate = useNavigate()
  const naoLidas = useMensagensNaoLidas()
  const { categorias, perfil, user, planos, setPlanos, cenarioPrevisao, setCenarioPrevisao, contas, extratoData } = useApp()
  const hoje = new Date()
  const ano = hoje.getFullYear(), mes = hoje.getMonth()
  const mesNome = MESES[mes]

  const { totalEntradas, totalSaidas, totalPrevS, totalPrevE, linhasSaida, deps, temPlano, usaPlanoNoMes, chegada } = useMesDaInicio(ano, mes)
  const b = useMemo(
    () => bussolaDoMes({ deps, linhasSaida, categorias, usaPlanoNoMes }),
    [deps, linhasSaida, categorias, usaPlanoNoMes],
  )
  const fechou = useMesQueFechou(deps)
  const status = STATUS_HERO[statusDoMes({ totalEntradas, totalSaidas, totalPrevS, temPlano })]
  // Primeiro mês do plano apertado pelas faturas de antes de chegar: a mesma
  // explicação da Início do computador (análise da chegada v3, C7).
  const estadoMes = estadoDoMes(b.memoria.abertura, b.memoria.fechamento)
  const fraseDeAntes = mensagemComComprasDeAntes(estadoMes, 'corrente', b.memoria.abertura, b.memoria.fechamento,
    comprasDeAntesNoMes(planos, ano, mes))
  const deAntes = fraseDeAntes !== mensagemDoMes(estadoMes, 'corrente') ? fraseDeAntes : null

  const [memoriaAberta, setMemoriaAberta] = useState(false)
  const [revisando, setRevisando] = useState(false)
  const [oculto, alternarOculto] = useValoresOcultos()
  const v = (n: number) => mostrar(n, oculto)

  const nome = perfil.apelido || perfil.nome.split(' ')[0] || user?.email?.split('@')[0] || ''
  const metaDoMes = planos[ano]?.objetivos?.[mes] ?? 0
  const investido = aplicadoNoMes(contas, extratoData, ano, mes, isoDe(ano, mes, hoje.getDate()))
  // As contas da semana têm quadro próprio no Resumo: o aviso delas não se repete.
  const avisos = b.avisos.filter(a => a.id !== 'contas')

  // As contas da semana moram no Lançar, embaixo das categorias (pedido do
  // Guilherme em 10/10/2026): pagar e lançar são o mesmo gesto do dia.
  const irParaContas = () => navigate('/lancar#contas')

  const acaoDoAviso: Record<Aviso['id'], { rotulo: string; onClick: () => void }> = {
    parcelas: { rotulo: 'Revisar', onClick: () => setRevisando(true) },
    negativo: { rotulo: 'Ver plano', onClick: () => navigate('/planejamento') },
    contas:   { rotulo: 'Pagar', onClick: irParaContas },
    passou:   { rotulo: 'Radar', onClick: () => navigate('/radar') },
  }

  return (
    <div style={{ minHeight: '100vh', background: M.fundo, fontFamily: FONTE_SITE }}>
      {/* ── Topo azul: a resposta do dia ─────────────────────────────── */}
      {/* Topo no estilo da página do Educador (19/11/2026): rótulo âmbar, saldo
          em Barlow Condensed e as duas ondas no pé. */}
      <header style={{
        position: 'relative', overflow: 'hidden', background: 'var(--cx-azul)', color: '#fff',
        padding: 'calc(18px + env(safe-area-inset-top)) 20px 84px',
      }}>
        <OndasTopo />
        <div style={{ maxWidth: 560, margin: '0 auto', position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <RotuloTopo icone="ti-layout-dashboard">Resumo · {mesNome}</RotuloTopo>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {nome ? `Olá, ${nome}` : 'Olá'} <span aria-hidden>👋</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: ROTULO, marginTop: 4 }}>
                <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: chegada ? COR_CHEGADA : deAntes ? COR_MENSAGEM[estadoMes] : status.cor, flexShrink: 0 }} />
                {chegada ? mensagemDaChegada(MESES[chegada.mes].toLowerCase(), 'corrente') : deAntes ?? status.frase(mesNome, false)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            {/* Mensagens (18/11/2026, pedido do Guilherme): o envelope com o
                selo de não lidas, ao lado do olho. Ciano #22d3ee com
                #0b1460: 11,0:1. */}
            <button onClick={() => navigate('/mensagens')}
              aria-label={naoLidas ? `Mensagens, ${naoLidas} não lidas` : 'Mensagens'}
              style={{
                width: 44, height: 44, borderRadius: '50%', border: 'none', flexShrink: 0, cursor: 'pointer', position: 'relative',
                background: 'rgba(255,255,255,.14)', color: '#fff', fontSize: 22,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              <i aria-hidden className="ti ti-mail" />
              {naoLidas > 0 && (
                <span aria-hidden style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, padding: '0 4px',
                  boxSizing: 'border-box', borderRadius: 999, background: '#22d3ee', color: '#0b1460', fontSize: 11, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px #1b2d6e' }}>
                  {textoDoSelo(naoLidas)}
                </span>
              )}
            </button>
            <button onClick={alternarOculto} aria-label={oculto ? 'Mostrar valores' : 'Esconder valores'} aria-pressed={oculto}
              style={{
                width: 44, height: 44, borderRadius: '50%', border: 'none', flexShrink: 0, cursor: 'pointer',
                background: 'rgba(255,255,255,.14)', color: '#fff', fontSize: 20,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              <OlhoIcone fechado={oculto} />
            </button>
            </div>
          </div>

          {/* ── O resumo do mês (pedido do Guilherme em 10/10/2026): primeiro
              o que tenho hoje, depois com quanto o mês termina, com o
              cenário ali mesmo. O "passou do plano em" do topo saiu. ── */}
          <div style={{ marginTop: 24, containerType: 'inline-size' }}>
            <div style={{ fontSize: 15, color: ROTULO }}>Saldo atual · bancos e dinheiro</div>
            <div style={{ fontFamily: FONTE_TITULO, fontSize: numeroQueCabe(52), fontWeight: 700, marginTop: 2, lineHeight: 1,
              color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{v(b.saldoHoje)}</div>
          </div>

          <div style={{ ...pilulaTopo, alignItems: 'stretch', cursor: 'default', marginTop: 18, gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px 10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, color: ROTULO }}>{mesNome} termina com</span>
              <span style={{ fontFamily: FONTE_TITULO, fontSize: 28, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {v(b.fechamento)}
              </span>
            </div>
            <SeletorCenario valor={cenarioPrevisao} onEscolher={setCenarioPrevisao} />
            <button onClick={() => {
              const abrir = !memoriaAberta
              setMemoriaAberta(abrir)
              if (abrir) setTimeout(() => document.getElementById('memoria-do-saldo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
            }} aria-expanded={memoriaAberta} style={{
              background: 'none', border: 'none', padding: 0, color: '#fff', fontSize: 14, fontFamily: 'inherit',
              textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer',
            }}>{memoriaAberta ? 'fechar o cálculo' : 'como cheguei nesse número'}</button>
          </div>
        </div>
      </header>

      <div style={{ padding: '0 16px 110px', maxWidth: 560, margin: '-60px auto 0', position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
        {/* O cálculo abre logo abaixo do número, e a tela rola até ele: lá
            embaixo dos atalhos ele abria fora da vista e parecia que o link
            não fazia nada (relatado pelo Guilherme em 10/10/2026). */}
        {memoriaAberta && (
          <div id="memoria-do-saldo" style={{ scrollMarginTop: 12 }}>
            <MemoriaSaldo m={b.memoria} positivo={b.fechamento >= 0}
              cenario={cenarioPrevisao} onCenario={setCenarioPrevisao} />
          </div>
        )}

        {/* O Resumo (15/12/2026, pedido do Guilherme: o celular abre no Lançar,
            e a Início virou um resumo rápido do mês). Os mesmos quadros do
            computador, em uma coluna: saldos, o que conferir, cartões, o
            plano, as contas da semana e os avisos. */}
        <ConferirSaldosCard deps={deps} oculto={oculto} />
        <DebitosAutomaticosCard deps={deps} oculto={oculto} />
        <CartoesCard oculto={oculto} onAbrir={() => navigate('/novo-lancamento')} />

        {usaPlanoNoMes ? (
          <PlanoResumidoCard oculto={oculto} linhas={linhasSaida} categorias={categorias}
            despesas={{ prev: totalPrevS, real: totalSaidas }} receitas={{ prev: totalPrevE, real: totalEntradas }}
            meta={metaDoMes} guardou={b.saldoHoje - b.memoria.abertura + investido}
            onRadar={() => navigate('/radar')} onPlano={() => navigate('/planejamento')} />
        ) : (
          <Cartao>
            <TituloCartao icone="ti-target-arrow" rotulo="Planejado × realizado">Plano do mês</TituloCartao>
            <div style={{ fontSize: M.corpo, color: COR.textoSuave, lineHeight: 1.45 }}>
              Com um plano, o Resumo mostra o planejado e o disponível do mês.
            </div>
            <div style={{ marginTop: 14 }}><Pilula forte onClick={() => navigate('/planejamento')}>Montar meu plano</Pilula></div>
          </Cartao>
        )}

        <ContasAVencerCard contas={b.contas} categorias={categorias} oculto={oculto} titulo="Contas da semana"
          saldoHoje={b.saldoHoje} podePagar onAbrir={() => navigate('/novo-lancamento')} />

        {/* ── O que pede atenção, uma linha cada ─────────────────────── */}
        {(avisos.length > 0 || fechou.texto) && (
          <Cartao>
            <TituloCartao icone="ti-alert-triangle" rotulo="Avisos">Pede sua atenção</TituloCartao>
            {fechou.texto && (
              <Linha primeira icone={<i className="ti ti-calendar-check" style={{ color: COR.azul }} />} cor={COR.azul}
                titulo={<span style={{ whiteSpace: 'normal' }}>{fechou.texto.titulo}</span>}
                legenda={fechou.texto.detalhe}
                direita={<Pilula onClick={fechou.abrir}>Revisar</Pilula>} />
            )}
            {avisos.map((a, i) => (
              <Linha key={a.id} primeira={i === 0 && !fechou.texto} icone={<i className="ti ti-alert-triangle" style={{ color: a.tom === 'vermelho' ? COR.erroTexto : COR.amarelo }} />} cor={a.tom === 'vermelho' ? COR.erroTexto : COR.amarelo}
                titulo={<span style={{ whiteSpace: 'normal' }}>{a.titulo}</span>}
                legenda={a.detalhe}
                direita={<Pilula onClick={acaoDoAviso[a.id].onClick}>{acaoDoAviso[a.id].rotulo}</Pilula>} />
            ))}
          </Cartao>
        )}

        <ConviteInstalar />
        <LembreteDiarioCard />
      </div>

      {fechou.dialog}
      {revisando && (
        <RevisaoPlanoDialog acima={b.lancadoAcima} deps={deps} planos={planos} setPlanos={setPlanos}
          categorias={categorias} onFechar={() => setRevisando(false)} />
      )}
      <BottomNav />
    </div>
  )
}







