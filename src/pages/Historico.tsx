import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import PageHeader from '../components/PageHeader'
import { BotaoOlho } from '../components/mobile/ui'
import { FONTE_SITE, TINTA, BORDA_CLARA, useValoresOcultos } from '../components/mobile/estilo'
import { useIsMobile } from '../components/configuracoes/CfgShared'
import GraficoDoHistorico, { type SerieDoHistorico } from '../components/historico/GraficoDoHistorico'
import { COR } from '../utils/cores'
import { useApp } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import { historicoPorCategoria, mediaDe, mesesFechados, somaDe, type GrupoDoHistorico, type MesRef } from '../utils/historicoPorCategoria'

/**
 * Histórico (09/12/2026, pedido do Guilherme): o passado por categoria. O
 * Planejamento mostra o futuro e o Radar o presente; aqui ficam os meses que
 * já fecharam, lado a lado, com o planejado embaixo do que saiu. Só mostra:
 * nenhuma frase de julgamento, nada a editar. Tocar numa categoria (ou no
 * gráfico do grupo) abre o gráfico dela. Os números são os do Radar
 * (utils/historicoPorCategoria), os mesmos da planilha de Exportar dados.
 *
 * Celular e computador mostram a mesma tabela: o nome fica preso à esquerda
 * e os meses rolam para o lado.
 */

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const JANELA = 6
/** A seta redonda do topo escuro, como a do mês no Radar. */
const SETA_TOPO = {
  width: 44, height: 44, padding: 0, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0, fontFamily: 'inherit',
} as const
/** Na tabela sem o "R$" (o cabeçalho diz "em R$"): com ele, Média e Total não cabiam ao lado dos seis meses. */
const valorTabela = (v: number, oculto: boolean) =>
  oculto ? '••••' : v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const rotuloMes = (m: MesRef) => `${MESES_CURTOS[m.mes]}/${m.ano}`

type Lado = 'saida' | 'entrada'

export default function Historico() {
  const { pathname } = useLocation()
  const isMobile = useIsMobile()
  const [oculto] = useValoresOcultos()
  const { contas, categorias, planos, extratoData, faturaData } = useApp()
  const todos = useMemo(() => mesesFechados(extratoData as Record<string, DadosMes>), [extratoData])
  // `fim` é o índice (exclusivo) do último mês da janela em `todos`; começa no mês passado.
  const [fim, setFim] = useState<number | null>(null)
  const ate = fim ?? todos.length
  const meses = todos.slice(Math.max(0, ate - JANELA), ate)
  const [lado, setLado] = useState<Lado>('saida')
  const [aberto, setAberto] = useState<string | null>(null)
  const [grafico, setGrafico] = useState<SerieDoHistorico | null>(null)

  const h = useMemo(() => historicoPorCategoria({
    extratoData: extratoData as Record<string, DadosMes>, faturaData: faturaData as Record<string, unknown>,
    contas, categorias, planos,
  }, meses), [extratoData, faturaData, contas, categorias, planos, meses.map(rotuloMes).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const grupos = h[lado]
  const total = useMemo(() => {
    const prev = meses.map((_, i) => somaDe(grupos.map(g => g.prev[i])))
    const real = meses.map((_, i) => somaDe(grupos.map(g => g.real[i])))
    return { prev, real }
  }, [grupos, meses.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const verbo = lado === 'saida' ? 'gastou' : 'recebeu'
  const periodo = meses.length ? (meses.length === 1 ? rotuloMes(meses[0]) : `${rotuloMes(meses[0])} a ${rotuloMes(meses[meses.length - 1])}`) : ''
  const podeVoltar = ate - JANELA > 0
  const podeAvancar = ate < todos.length

  const larguraNome = isMobile ? 146 : 190
  const larguraNum = isMobile ? 96 : 92
  const fonteNum = isMobile ? 14 : 14

  const celula = (real: number, prev: number, forte = false) => (
    <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
      <div style={{ fontSize: fonteNum, fontWeight: forte ? 800 : 700, color: TINTA, fontVariantNumeric: 'tabular-nums' }}>{valorTabela(real, oculto)}</div>
      <div style={{ fontSize: 12, color: COR.textoSuave, marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
        {Math.abs(prev) < 0.005 ? 'sem plano' : valorTabela(prev, oculto)}
      </div>
    </div>
  )

  const linkGrafico = {
    display: 'inline-flex', alignItems: 'center', gap: 3, border: 'none', background: 'none', padding: '2px 0', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 12, fontWeight: 700, color: COR.azul,
  } as const
  const fixa = { position: 'sticky', left: 0, zIndex: 1 } as const
  const th = { padding: '10px 10px', fontSize: 13, fontWeight: 700, color: TINTA, textAlign: 'right', whiteSpace: 'nowrap',
    borderBottom: `1px solid ${BORDA_CLARA}`, background: '#eef2f8' } as const
  const td = { padding: '10px 10px', borderBottom: `1px solid ${COR.bordaSuave}`, verticalAlign: 'top' } as const
  const thMes = { ...th, verticalAlign: 'bottom' } as const

  const linhaDeValores = (prev: number[], real: number[], forte = false, fundo = COR.branco) => (<>
    {meses.map((m, i) => <td key={rotuloMes(m)} style={{ ...td, background: fundo, minWidth: larguraNum }}>{celula(real[i], prev[i], forte)}</td>)}
    <td style={{ ...td, background: fundo, minWidth: larguraNum, borderLeft: `1px solid ${BORDA_CLARA}` }}>{celula(mediaDe(real), mediaDe(prev), forte)}</td>
    <td style={{ ...td, background: fundo, minWidth: larguraNum }}>{celula(somaDe(real), somaDe(prev), true)}</td>
  </>)

  const abrirGrafico = (titulo: string, rotulo: string, prev: number[], real: number[]) =>
    setGrafico({ titulo, rotulo, lado, meses: meses.map(rotuloMes), prev, real })

  const blocoDoGrupo = (g: GrupoDoHistorico) => {
    const estaAberto = aberto === g.grupo
    return (
      <tbody key={g.grupo}>
        <tr>
          <th scope="row" style={{ ...td, ...fixa, background: estaAberto ? '#eaf1fd' : COR.branco, textAlign: 'left', minWidth: larguraNome, maxWidth: larguraNome }}>
            <button type="button" onClick={() => setAberto(estaAberto ? null : g.grupo)} aria-expanded={estaAberto}
              style={{ width: '100%', display: 'flex', alignItems: 'flex-start', gap: 6, border: 'none', background: 'none', padding: 0,
                cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: TINTA, fontSize: 15, fontWeight: 800, lineHeight: 1.25 }}>
              <i aria-hidden className={`ti ti-chevron-${estaAberto ? 'down' : 'right'}`} style={{ fontSize: 17, marginTop: 1, flexShrink: 0 }} />
              <span style={{ overflowWrap: 'break-word', minWidth: 0 }}>{g.nome}</span>
            </button>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 2, fontSize: 12, color: COR.textoSuave, marginTop: 3, marginLeft: 23 }}>
              <span>{g.linhas.length} {g.linhas.length === 1 ? 'categoria' : 'categorias'}</span>
              <button type="button" onClick={() => abrirGrafico(g.nome, 'Grupo', g.prev, g.real)} aria-label={`Ver o gráfico de ${g.nome}`}
                style={linkGrafico}>
                <i aria-hidden className="ti ti-chart-bar" style={{ fontSize: 14 }} />gráfico
              </button>
            </div>
          </th>
          {linhaDeValores(g.prev, g.real, true, estaAberto ? '#eaf1fd' : COR.branco)}
        </tr>
        {estaAberto && g.linhas.map(l => {
          const nome = l.descricao ? `${l.nome} · ${l.descricao}` : l.nome
          return (
            <tr key={nome}>
              <th scope="row" style={{ ...td, ...fixa, background: '#f7f9fd', textAlign: 'left', minWidth: larguraNome, maxWidth: larguraNome }}>
                <div style={{ paddingLeft: 23, color: TINTA, fontSize: 14, fontWeight: 600, lineHeight: 1.25, overflowWrap: 'break-word' }}>{nome}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 2, fontSize: 12, color: COR.textoSuave, marginTop: 3, paddingLeft: 23 }}>
                  {l.fixa !== null && <span>{l.fixa ? 'Fixa' : 'Variável'}</span>}
                  <button type="button" onClick={() => abrirGrafico(nome, g.nome, l.prev, l.real)} aria-label={`Ver o gráfico de ${nome}`}
                    style={linkGrafico}>
                    <i aria-hidden className="ti ti-chart-bar" style={{ fontSize: 14 }} />gráfico
                  </button>
                </div>
              </th>
              {linhaDeValores(l.prev, l.real, false, '#f7f9fd')}
            </tr>
          )
        })}
      </tbody>
    )
  }

  const pilula = (ativa: boolean) => ({
    flex: isMobile ? 1 : undefined, minWidth: isMobile ? undefined : 140, minHeight: 44, borderRadius: 10, fontSize: 15, fontWeight: 700,
    cursor: 'pointer', fontFamily: 'inherit', border: `1.5px solid ${TINTA}`, background: ativa ? TINTA : COR.branco, color: ativa ? COR.branco : TINTA,
  } as const)

  return (
    <div style={{ minHeight: '100vh', background: COR.fundo, fontFamily: FONTE_SITE }}>
      <AppHeader currentPath={pathname} />
      <PageHeader site fundo={COR.fundo} mb={4} icon="ti-history" rotulo="Os meses que passaram" title="Histórico"
        subtitle={periodo ? `Quanto ${lado === 'saida' ? 'saiu' : 'entrou'} em cada categoria, de ${periodo}` : 'Os meses que já fecharam, por categoria'}
        rightContent={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" aria-label="Meses anteriores" disabled={!podeVoltar} onClick={() => setFim(ate - 1)}
              style={{ ...SETA_TOPO, opacity: podeVoltar ? 1 : 0.35, cursor: podeVoltar ? 'pointer' : 'default' }}>
              <i aria-hidden className="ti ti-chevron-left" />
            </button>
            <button type="button" aria-label="Meses seguintes" disabled={!podeAvancar} onClick={() => setFim(ate + 1 >= todos.length ? null : ate + 1)}
              style={{ ...SETA_TOPO, opacity: podeAvancar ? 1 : 0.35, cursor: podeAvancar ? 'pointer' : 'default' }}>
              <i aria-hidden className="ti ti-chevron-right" />
            </button>
            <BotaoOlho tamanho={44} />
          </div>
        } />

      <div style={{ maxWidth: 1240, margin: '0 auto', padding: isMobile ? '4px 14px 96px' : '8px 28px 40px', display: 'grid', gap: 14 }}>
        <div role="radiogroup" aria-label="Despesas ou receitas" style={{ display: 'flex', gap: 8 }}>
          <button role="radio" aria-checked={lado === 'saida'} onClick={() => { setLado('saida'); setAberto(null) }} style={pilula(lado === 'saida')}>Despesas</button>
          <button role="radio" aria-checked={lado === 'entrada'} onClick={() => { setLado('entrada'); setAberto(null) }} style={pilula(lado === 'entrada')}>Receitas</button>
        </div>

        {meses.length === 0 ? (
          <div style={{ background: COR.branco, border: `1px solid ${BORDA_CLARA}`, borderRadius: 20, padding: 24, color: TINTA, fontSize: 15, lineHeight: 1.5 }}>
            O Histórico começa quando o primeiro mês fechar. O mês de hoje está no Radar.
          </div>
        ) : (
          <div style={{ background: COR.branco, border: `1px solid ${BORDA_CLARA}`, borderRadius: 20, boxShadow: '0 10px 28px rgba(11,37,69,.08)', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'separate', borderSpacing: 0, width: '100%' }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ ...th, ...fixa, zIndex: 2, textAlign: 'left', minWidth: larguraNome, maxWidth: larguraNome }}>
                      {lado === 'saida' ? 'Despesas' : 'Receitas'}
                      <div style={{ fontSize: 12, fontWeight: 500, color: COR.textoSuave, marginTop: 2, whiteSpace: 'normal' }}>
                        em R$ · em cima {verbo}, embaixo o planejado
                      </div>
                    </th>
                    {meses.map(m => <th key={rotuloMes(m)} scope="col" style={thMes}>{rotuloMes(m)}</th>)}
                    <th scope="col" style={{ ...thMes, borderLeft: `1px solid ${BORDA_CLARA}` }}>Média</th>
                    <th scope="col" style={thMes}>Total</th>
                  </tr>
                </thead>
                {grupos.map(blocoDoGrupo)}
                <tfoot>
                  <tr>
                    <th scope="row" style={{ ...td, ...fixa, background: '#eef2f8', textAlign: 'left', fontSize: 15, fontWeight: 800, color: TINTA, borderBottom: 'none' }}>
                      Total {lado === 'saida' ? 'das despesas' : 'das receitas'}
                    </th>
                    {linhaDeValores(total.prev, total.real, true, '#eef2f8')}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        <p style={{ margin: 0, fontSize: 13, color: COR.textoSuave, lineHeight: 1.5 }}>
          Em cada mês, em cima o que {lado === 'saida' ? 'saiu' : 'entrou'} e embaixo o planejado. São os números do Radar: só o que
          já {verbo === 'gastou' ? 'saiu' : 'entrou'}, com as compras no cartão no mês da fatura. A média conta os {meses.length} meses da tabela.
          O mês de hoje está no Radar.
        </p>
      </div>

      {grafico && <GraficoDoHistorico serie={grafico} oculto={oculto} onFechar={() => setGrafico(null)} />}
    </div>
  )
}
