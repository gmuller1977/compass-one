import { VALOR_OCULTO, valoresOcultos } from '../../utils/valoresOcultos'
import React, { useState } from 'react'
import EmptyState from '../EmptyState'
import BottomNav from '../BottomNav'
import { MESES_FULL } from './AcShared'
import type { PlanCat } from './evolucaoCalcs'
import { BotaoRevisarPlano } from './RevisaoPlanoFaixa'
import type { ResumoRadar } from '../../utils/resumoRadar'
import type { LancadoAcima } from '../../utils/lancadoAcimaDoPlano'
import { RADAR_AMARELO } from './radarCores'
import SaldosEmBotoes from './SaldosEmBotoes'
import type { Memoria } from '../novoLancamentoExtrato/NleShared'
import type { CenarioPrevisao } from '../../utils/saldoConta'
import { BotaoOlho, RotuloTopo } from '../mobile/ui'
import { FONTE_SITE, FONTE_TITULO } from '../mobile/estilo'

interface AcMobileViewProps {
  mes: number
  ano: number
  setMes: React.Dispatch<React.SetStateAction<number>>
  setAno: React.Dispatch<React.SetStateAction<number>>
  totalDias: number
  dadosAno: { entradas?: PlanCat[]; saidas?: PlanCat[] } | undefined
  totalPrevE: number
  totalPrevS: number
  totalRealE: number
  totalRealS: number
  /** Real ÷ plano só das linhas com plano (totaisJulgados); null sem plano. */
  percJulgadoE: number | null
  percJulgadoS: number | null
  user: unknown
  navigate: (to: string) => void
  /** Os mesmos números do Radar no computador — ver RadarFinanceiro. */
  saldoAtual: number
  saldoPrevisto: number
  /** Com quanto o mês termina pelo plano (o do Planejamento); null sem plano. */
  saldoPlanejado: number | null
  /** Com quanto o mês abriu (o Saldo inicial do computador). */
  saldoInicial: number
  /** A frase embaixo do realizado, a mesma do computador. */
  subRealizado: string
  resumo: ResumoRadar | null
  /** A memória de cálculo do saldo final previsto — a mesma do rodapé do Radar. */
  memoria: Memoria
  cenario: CenarioPrevisao
  onCenario: (c: CenarioPrevisao) => void
  /** Já lançado acima do plano dos próximos meses, e o botão da revisão. */
  lancadoAcima: LancadoAcima[]
  onRevisar: () => void
  /** Os grupos no painel (GradePainel), receitas e depois despesas. */
  secoes: React.ReactNode
}

export default function AcMobileView({
  mes, ano, setMes, setAno,
  dadosAno,
  totalPrevE, totalPrevS, totalRealE, totalRealS, percJulgadoE, percJulgadoS,
  navigate,
  saldoAtual, saldoPrevisto, saldoPlanejado, saldoInicial,
  memoria, cenario, onCenario, lancadoAcima, onRevisar, secoes,
}: AcMobileViewProps) {
  const [detalhes, setDetalhes] = useState(false)
  // "Quanto tenho" é o saldo das contas (bancos + dinheiro) e o previsto é o
  // fechamento da memória de cálculo — os números do Radar no computador.
  // Antes eram receitas − despesas do mês, realizadas e planejadas, que não
  // levavam em conta o saldo com que o mês abriu.
  const saldoReal = saldoAtual
  const saldoPrev = saldoPrevisto
  // A barra julga só as linhas com plano; sem plano fica vazia (C2).
  const percE     = Math.min(percJulgadoE ?? 0, 1)
  const percS     = Math.min(percJulgadoS ?? 0, 1)
  const fmtK = (v: number) => valoresOcultos() ? VALOR_OCULTO : 'R$ ' + Math.round(v).toLocaleString('pt-BR')


  return (
    // A PÁGINA rola, como na Bússola. Antes era uma caixa de 100vh com o
    // conteúdo num filho flex:1 rolável — sem minHeight:0 o filho crescia do
    // tamanho do conteúdo, a caixa cortava e nada rolava (relatado pelo
    // Guilherme em 10/10/2026).
    <div style={{ minHeight:'100vh', background:'var(--cx-azul)', backgroundAttachment:'fixed', fontFamily:FONTE_SITE }}>

      {/* Topo azul, no desenho da Bússola (redesenho de 10/10/2026): o mês
          com setas, o saldo de hoje grande, e as duas barras do mês com
          letra legível. A faixa branca "Quanto tenho" e a marca saíram. */}
      <div style={{ position:'relative',
        padding:'calc(16px + env(safe-area-inset-top)) 20px 8px', flexShrink:0 }}>
        <div style={{ position:'relative' }}>
        {/* Título e o mês com setas ao lado, como Lançamentos e o ano no
            Planejamento (pedido do Guilherme em 13/10/2026). */}
        {/* O rótulo numa linha só, e o mês com as setas na linha do título
            (16/12/2026, pedido do Guilherme). */}
        <RotuloTopo icone="ti-radar-2">Acompanhamento do mês</RotuloTopo>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginTop:6 }}>
          <div style={{ minWidth:0 }}>
            <h1 style={{ margin:0, fontFamily:FONTE_TITULO, fontSize:28, fontWeight:700, lineHeight:1, color:'#fff' }}>Radar</h1>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:4, flexShrink:0 }}>
            <button aria-label="Mês anterior" onClick={() => { if(mes===0){setMes(11);setAno(a=>a-1)}else setMes(m=>m-1) }} style={SETA_OLHO}>‹</button>
            <span style={{ minWidth:46, textAlign:'center', color:'#fff', lineHeight:1.15 }}>
              <span style={{ display:'block', fontSize:17, fontWeight:800 }}>{MESES_FULL[mes].slice(0,3)}</span>
              <span style={{ display:'block', fontSize:12, fontWeight:600, color:'rgba(255,255,255,.75)' }}>{ano}</span>
            </span>
            <button aria-label="Próximo mês" onClick={() => { if(mes===11){setMes(0);setAno(a=>a+1)}else setMes(m=>m+1) }} style={SETA_OLHO}>›</button>
            <BotaoOlho tamanho={36} />
          </div>
        </div>

        {/* "Mês termina com" logo abaixo do saldo de hoje, sempre à vista
            (06/11/2026, Guilherme: "não é sempre que o usuário rola até o
            fim"). Antes ficava numa caixa no pé da tela, e o mês fora do
            corrente mostrava "Saldo do mês" no topo. Cabe −R$ 999.999,99 em
            375px. */}
        {/* Topo enxuto, como no computador (21/11/2026, pedido do Guilherme):
            os três saldos numa caixa, a frase do quanto está economizando no
            plano, e "Ver detalhes" com o "Mês termina com" e receitas e
            despesas. Cabe −R$ 999.999,99 em 375px (a letra encolhe, cqi). */}
        <div style={{ marginTop:16 }}>
          <SaldosEmBotoes key={`${ano}-${mes}`} mes={mes} ano={ano} saldoInicial={saldoInicial} saldoPlanejado={saldoPlanejado}
            saldoAtual={saldoReal} saldoPrevisto={saldoPrev} memoria={memoria} cenario={cenario} onCenario={onCenario} tamanho={34} />
        </div>
        <div style={{ display:'flex', gap:8, marginTop:12 }}>
        <button type="button" onClick={() => setDetalhes(v => !v)} aria-expanded={detalhes}
          style={{ background:'none', border:'1px solid rgba(255,255,255,.4)', borderRadius:999, color:'#fff', cursor:'pointer', flex:'1 1 auto',
            fontFamily:'inherit', fontSize:13, fontWeight:600, padding:'8px 10px', display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6, minHeight:40, whiteSpace:'nowrap' }}>
          Receitas e despesas
          <i className={`ti ${detalhes ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden />
        </button>
        {dadosAno && <BotaoRevisarPlano acima={lancadoAcima} onRevisar={onRevisar} compacto />}
        </div>
        {detalhes && (<>
        <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:18 }}>
          {([
            // Receitas e Despesas, nas cores do "Resumo do mês" da Início: verde
            // e laranja pelo TIPO (pedido do Guilherme, 23/10/2026). Quem diz se
            // passou do plano são os grupos logo abaixo.
            // Texto no azul é branco (24/10/2026); a cor fica na barra.
            ['Receitas', '#fff', '#86efac', percE, totalRealE, totalPrevE],
            ['Despesas', '#fff', RADAR_AMARELO, percS, totalRealS, totalPrevS],
          ] as [string,string,string,number,number,number][]).map(([rot, corRot, , p, real, prev]) => (
            <div key={rot}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', gap:8, marginBottom:6 }}>
                <span style={{ fontSize:14, fontWeight:700, color:corRot }}>{rot}</span>
                <span style={{ fontSize:14, color:'rgba(255,255,255,.75)', fontVariantNumeric:'tabular-nums' }}>
                  <b style={{ color:'#fff' }}>{fmtK(real)}</b>{prev > 0 ? ` de ${fmtK(prev)}` : ''}
                </span>
              </div>
              <div style={{ height:8, background:'var(--cx-trilho)', boxShadow:'var(--cx-trilho-brilho)', borderRadius:4, overflow:'hidden' }}>
                <div style={{ width:`${Math.min(p,1)*100}%`, height:'100%', borderRadius:4, background:'var(--cx-barra)' }}/>
              </div>
            </div>
          ))}
        </div>
        </>)}
        </div>
      </div>

      {/* CONTENT */}
      {/* Grade, não flex em coluna: na coluna os cartões (overflow hidden)
          encolhiam até caber na altura da tela e cortavam as linhas. */}
      {/* minmax(0,1fr): sem ele a coluna cresce até o texto mais comprido que
          não quebra (a descrição de um lançamento, com reticências), e a tela
          ganhava rolagem para o lado (30/10/2026, relatado pelo Guilherme). */}
      <div style={{ padding:'16px 16px 110px', display:'grid', gridTemplateColumns:'minmax(0,1fr)', alignContent:'start', gap:16 }}>
        {!dadosAno ? (
          <EmptyState
            icon="ti-radar-2"
            title="Veja se está no caminho certo"
            description={`Aqui você compara o que planejou com o que gastou em ${ano}. Para começar, monte seu plano.`}
            actionLabel="Criar plano →"
            onAction={() => navigate(`/planejamento?ano=${ano}`)}
          />
        ) : (<>
          {/* A frase "Ainda dá para gastar" saiu (06/11/2026, pedido do Guilherme), como no computador. */}
          {secoes}

        </>)}
      </div>

      <BottomNav />
    </div>
  )
}

/** Como o BTN_ANO do Planejamento do celular. */
const SETA = { width:40, height:40, borderRadius:'50%', border:'none', background:'rgba(255,255,255,.15)',
  color:'#fff', fontSize:22, fontWeight:700, cursor:'pointer', fontFamily:'inherit', lineHeight:1 } as const
// Com o olho ao lado (21/11/2026), setas de 36 para caber em 360px.
const SETA_OLHO = { ...SETA, width:36, height:36 }
