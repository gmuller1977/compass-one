import { useValoresOcultos } from '../components/mobile/estilo'
import { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import AppHeader from '../components/AppHeader'
import { BotaoOlho } from '../components/mobile/ui'
import PageHeader from '../components/PageHeader'
import { ROTULO_TOPO, FONTE_SITE, FONTE_TITULO } from '../components/mobile/estilo'
import SeletorMesAno from '../components/SeletorMesAno'
import { construirRealizadoMes } from '../utils/realizadoMes'
import { saldoBancosEDinheiro, detalharMes, memoriaDoRadar } from '../utils/saldoConta'
import SaldosEmBotoes from '../components/acompanhamento/SaldosEmBotoes'
import EmptyState from '../components/EmptyState'
import { fmt, diasNoMes } from '../components/acompanhamento/AcShared'
import { NUMERO_NO_AZUL, totaisJulgados } from '../components/acompanhamento/radarCores'
import { nomesDeCartao, gruposDoRadar, totaisDoMes } from '../components/acompanhamento/evolucaoCalcs'
import AcMobileView from '../components/acompanhamento/AcMobileView'
import { velocimetrosDoMes, type ModoVelocimetro } from '../components/acompanhamento/velocimetrosDoMes'
import { GradePainel, ParDeVelocimetros, type CartaoDoRadar } from '../components/acompanhamento/RadarPainel'
import RadarDetalheContas from '../components/acompanhamento/RadarDetalheContas'
import { BotaoRevisarPlano } from '../components/acompanhamento/RevisaoPlanoFaixa'
import RevisaoPlanoDialog from '../components/acompanhamento/RevisaoPlanoDialog'
import { lancadoAcimaDoPlano } from '../utils/lancadoAcimaDoPlano'
import { resumoDoMes } from '../utils/resumoRadar'
import { ritmoDoMes } from '../utils/ritmoDoMes'
import { ForaDoMesContexto } from '../components/acompanhamento/foraDoMesContexto'
import { idsQueNaoOcorrem } from '../utils/fixasDoMes'
import { useLarguraMenorQue } from '../utils/larguraTela'
import { previstoDoAno } from '../components/planejamento/previstoDoAno'

function useIsMobile() {
  return useLarguraMenorQue(640)
}

export default function RadarFinanceiro() {
  // O olho da Início vale aqui: redesenha quando ele muda (valoresOcultos.ts).
  useValoresOcultos()
  const hoje    = new Date()
  const mesHoje = hoje.getMonth()
  const anoHoje = hoje.getFullYear()

  const isMobile = useIsMobile()
  const [mes, setMes]               = useState(mesHoje)
  const [ano, setAno]               = useState(anoHoje)
  const [detalhes, setDetalhes] = useState(false)

  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { contas, categorias, planos, setPlanos, extratoData, faturaData, user, saldoInicialDinheiro, cenarioPrevisao, setCenarioPrevisao } = useApp()



  const totalDias = diasNoMes(mes, ano)
  const dadosAno  = planos[ano]

  // ── Realizados ────────────────────────────────────────────────────────
  const { saidasMap, entradasMap } = useMemo(
    () => construirRealizadoMes({ ano, mes, extratoData: extratoData as Record<string, DadosMes>,
      faturaData, contas, categorias, planoAno: dadosAno }),
    [ano, mes, extratoData, faturaData, contas, categorias, dadosAno],
  )

  // ── Grupos ────────────────────────────────────────────────────────────
  const cartaoNomes = useMemo(() => nomesDeCartao(contas), [contas])

  const gruposSaida   = useMemo(() => gruposDoRadar('saida',   categorias, cartaoNomes), [categorias, cartaoNomes])
  const gruposEntrada = useMemo(() => gruposDoRadar('entrada', categorias, cartaoNomes), [categorias, cartaoNomes])

  // Os totais saem de totaisDoMes, a mesma função que a tela Início usa.
  // As barrinhas dos cartões julgam só as linhas COM plano (totaisJulgados):
  // o gasto sem plano conta no número, não no julgamento (C2, 19/10/2026).
  // Fixas marcadas "Não vai ocorrer neste mês" em Lançamentos: a linha diz
  // "não vai ocorrer" com o plano à vista (05/11/2026, foraDoMesContexto), e
  // saem do planejado do mês no topo, nas barras e na frase (28/11/2026).
  const foraDoMes = useMemo(
    () => idsQueNaoOcorrem(extratoData as Record<string, DadosMes>, contas, categorias, ano, mes),
    [extratoData, contas, categorias, ano, mes],
  )
  const { totalPrevS, totalRealS, totalPrevE, totalRealE, linhasSaida, julgE, julgS, naoOcorreS, naoOcorreE } = useMemo(() => {
    const t = totaisDoMes({ mes, planoAno: dadosAno, categorias, cartaoNomes, entradasMap, saidasMap, naoOcorre: foraDoMes })
    return { totalPrevE: t.entrada.prev, totalRealE: t.entrada.real, totalPrevS: t.saida.prev, totalRealS: t.saida.real,
      linhasSaida: t.saida.linhas, julgE: totaisJulgados(t.entrada.linhas), julgS: totaisJulgados(t.saida.linhas),
      naoOcorreS: t.saida.naoOcorre, naoOcorreE: t.entrada.naoOcorre }
  }, [dadosAno, mes, entradasMap, saidasMap, categorias, cartaoNomes, foraDoMes])

  // A resposta prática do mês, antes dos números: quanto ainda dá para gastar
  // na variável, por dia, e quais grupos passaram. Mesmo número do "Ritmo do
  // mês" da Início — ver resumoRadar.
  const resumo = useMemo(
    () => (dadosAno ? resumoDoMes(linhasSaida, categorias, ano, mes) : null),
    [dadosAno, linhasSaida, categorias, ano, mes],
  )

  // O número grande do topo: a MESMA sobra da frase (resumoDoMes chama
  // ritmoDoMes com as mesmas linhas). Só no mês corrente e dentro do plano —
  // quando passou, o resumo é null e o topo mostra o saldo de hoje.
  const ritmo = useMemo(
    () => (dadosAno && ano === anoHoje && mes === mesHoje && resumo ? ritmoDoMes(linhasSaida, categorias) : null),
    [dadosAno, ano, anoHoje, mes, mesHoje, resumo, linhasSaida, categorias],
  )

  // O Radar nao calcula saldo proprio: soma os saldos das contas de banco e
  // do dinheiro, os mesmos que Lancamentos mostra. Assim o saldo inicial de
  // um mes e, por construcao, o saldo final do anterior.
  //
  // Cartao fica de fora: nao tem saldo, tem fatura.
  const depsSaldo = useMemo(() => ({
    extratoData: extratoData as Record<string, DadosMes>,
    faturaData: faturaData as Record<string, { lancamentos?: Record<number, { tipo: string; valor: number }[]> }>,
    contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao,
  }), [extratoData, faturaData, contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao])

  // So realizado, em qualquer mes. O Radar e acompanhamento em tempo real: o
  // saldo atual e o que esta no banco hoje, e o mes seguinte abre com ele.
  // Projecao existe, mas e assunto do Planejamento — ver saldoContaNoFim.
  const saldoInicial = useMemo(() => {
    const mAnt = mes === 0 ? 11 : mes - 1
    const aAnt = mes === 0 ? ano - 1 : ano
    return saldoBancosEDinheiro(aAnt, mAnt, depsSaldo)
  }, [ano, mes, depsSaldo])

  const saldoAtual = useMemo(
    () => saldoBancosEDinheiro(ano, mes, depsSaldo),
    [ano, mes, depsSaldo],
  )

  // Com quanto o mes FECHA, e de onde isso vem: a memoria de calculo de
  // Lancamentos, consolidada em todas as contas. `fechamento` e o mesmo numero
  // que saldoTotalNoFim devolve, e as linhas fecham nele por construcao.
  //
  // Isto nao reabre a regra de que o Radar so mostra realizado: os cartoes do
  // topo seguem sendo o que aconteceu. O previsto mora na barra do pe, como em
  // Lancamentos, e so se abre quando pedido.
  // Já lançado acima do plano dos próximos meses — só olhando o mês corrente,
  // como o aviso da Início. Ver utils/lancadoAcimaDoPlano.
  const ehMesCorrente = ano === anoHoje && mes === mesHoje
  const mesFechado = ano < anoHoje || (ano === anoHoje && mes < mesHoje)
  // "Revisar agora": a tabela da revisão do plano (RevisaoPlanoDialog).
  const [revisando, setRevisando] = useState(false)
  const lancadoAcima = useMemo(
    () => (ehMesCorrente && dadosAno ? lancadoAcimaDoPlano(depsSaldo) : []),
    [ehMesCorrente, dadosAno, depsSaldo],
  )

  const memoria = useMemo(
    () => memoriaDoRadar(ano, mes, depsSaldo),
    [ano, mes, depsSaldo],
  )
  const saldoPrevisto = memoria.fechamento

  // O saldo do fim do mês PELO PLANO (21/11/2026, pedido do Guilherme: "falta
  // o saldo previsto com base no planejado e o saldo atual com base no
  // realizado"). É o MESMO número do cartão do mês no Planejamento ("termina
  // com"): a passagem dele, previstoDoAno — saldo com que o mês abriu +
  // receitas planejadas − despesas planejadas. Sem plano no ano, null: o Radar
  // não julga mês sem plano.
  const saldoPlanejado = useMemo(() => {
    if (!planos[ano]) return null
    const hoje = new Date()
    const p = previstoDoAno(ano, {
      anoCorrente: hoje.getFullYear(), mesAtual: hoje.getMonth(), categorias, contas, faturaData,
      planos: planos as Record<number, unknown>,
      saldoInicialFixo: contas.filter(c => c.tipo === 'corrente' && c.incluirNoSaldoInicial !== false)
        .reduce((t, c) => t + c.saldoInicial, 0),
      depsSaldo,
    })
    if (p.totalEntradas[mes] === 0 && p.totalSaidas[mes] === 0) return null
    // A fixa que não vai ocorrer sai do planejado do mês (28/11/2026).
    return p.saldoFinal[mes] + naoOcorreS - naoOcorreE
  }, [ano, mes, planos, categorias, contas, faturaData, depsSaldo, naoOcorreS, naoOcorreE])

  // Embaixo do realizado: no mês fechado, a distância até o planejado; nos
  // outros, a frase do resumo (a "Ainda dá para gastar" saiu em 24/10/2026).
  const subRealizado = saldoPlanejado !== null && mesFechado ? diferencaDoPlano(saldoAtual, saldoPlanejado)
    : !ritmo && resumo ? `${resumo.titulo}${resumo.detalhe ? ` · ${resumo.detalhe}` : ''}` : 'o que já aconteceu'

  const perc = (real: number, prev: number) => (prev > 0 ? real / prev : null)
  const percE = perc(julgE.real, julgE.prev)
  const percS = perc(julgS.real, julgS.prev)
  const deQuanto = (prev: number) => (prev > 0 ? `de ${fmt(prev)}` : 'sem plano')
  // As barrinhas dos cartões seguem a MESMA regra e as MESMAS cores das barras
  // de grupo: o cartão tem o mesmo fundo azul, e três tons de vermelho na mesma
  // tela (cartão, grupo, categoria) foram o motivo desta troca. Categoria fica
  // com o tom escuro porque o fundo dela é branco — ver radarCores.
  // Desde 24/10/2026 (Guilherme: "número branco nos card azul, e onde for
  // branco usamos o verde e laranja") todo número no azul é BRANCO, saldos
  // e rodapé inclusive. Receitas e Despesas levam verde e laranja pelo TIPO
  // só na BARRA. Quem diz se passou do plano são os grupos.

  // O detalhe sai da mesma funcao dos dois cartoes de saldo, entao a linha
  // Total bate com eles por construcao.
  const linhasContas = useMemo(
    () => detalharMes(ano, mes, depsSaldo),
    [ano, mes, depsSaldo],
  )



  // PRÉVIA (23/12/2026): ?v=fixas ou ?v=debito mostra o par do mês; ?g=... dentro do grupo. Sai quando o Guilherme escolher.
  const previa = new URLSearchParams(window.location.search)
  const modoMes = previa.get('v') as ModoVelocimetro | null
  const modoGrupo = previa.get('g') as ModoVelocimetro | null

  // O painel (ex-"Radar 3", o Radar desde 15/12/2026): receitas e depois despesas.
  const secoes = !dadosAno ? null : ([
    { titulo: 'Receitas', cartoes: (dadosAno.entradas ?? []).length === 0 ? [] : (gruposEntrada.includes('__sem_grupo__') ? gruposEntrada : [...gruposEntrada, '__sem_grupo__'])
      .map(grupo => ({ tipo: 'entrada', grupo, planCats: dadosAno.entradas ?? [], realMap: entradasMap }) as CartaoDoRadar) },
    { titulo: 'Despesas', cartoes: (dadosAno.saidas ?? []).length === 0 ? [] : gruposSaida
      .map(grupo => ({ tipo: 'saida', grupo, planCats: dadosAno.saidas ?? [], realMap: saidasMap }) as CartaoDoRadar) },
  ]).map(s => (
    <GradePainel key={`${s.titulo}-${ano}-${mes}`} titulo={s.titulo} cartoes={s.cartoes} categorias={categorias} cartaoNomes={cartaoNomes} mes={mes} modoNoGrupo={modoGrupo}
      topo={s.titulo === 'Despesas' && modoMes && linhasSaida.length > 0
        ? <ParDeVelocimetros itens={velocimetrosDoMes(modoMes, linhasSaida, categorias, saidasMap)} /> : undefined} />
  ))

  // ── Mobile: early return ───────────────────────────────────────────────
  // Fixas marcadas "Não vai ocorrer neste mês" em Lançamentos: a linha diz
  // "não gastou" com o plano à vista (05/11/2026, foraDoMesContexto).

  if (isMobile) {
    return (
      <ForaDoMesContexto.Provider value={foraDoMes}>
      <AcMobileView
        mes={mes}
        ano={ano}
        setMes={setMes}
        setAno={setAno}
        totalDias={totalDias}
        dadosAno={dadosAno}
        totalPrevE={totalPrevE}
        totalPrevS={totalPrevS}
        totalRealE={totalRealE}
        totalRealS={totalRealS}
        percJulgadoE={percE}
        percJulgadoS={percS}
        user={user}
        navigate={navigate}
        saldoAtual={saldoAtual}
        saldoPrevisto={saldoPrevisto}
        saldoPlanejado={saldoPlanejado}
        subRealizado={subRealizado}
        saldoInicial={saldoInicial}
        resumo={resumo}
        memoria={memoria}
        cenario={cenarioPrevisao}
        onCenario={setCenarioPrevisao}
        lancadoAcima={lancadoAcima}
        onRevisar={() => setRevisando(true)}
        secoes={secoes}
      />
      {revisando && (
        <RevisaoPlanoDialog acima={lancadoAcima} deps={depsSaldo} planos={planos} setPlanos={setPlanos}
          categorias={categorias} onFechar={() => setRevisando(false)} />
      )}
      </ForaDoMesContexto.Provider>
    )
  }

  return (
    <div style={{height:'100vh',display:'flex',flexDirection:'column',overflow:'hidden',
      // Fundo todo azul, como o Resumo e Lançamentos (16/12/2026, pedido do Guilherme).
      background:'var(--cx-azul)',backgroundAttachment:'fixed',fontFamily:FONTE_SITE}}>
      <AppHeader currentPath={pathname} />

      {/* CONTEÚDO */}
      {/* A página inteira rola, o topo junto: com a resposta no azul ele
          ficou alto, e preso em cima deixava pouco espaço para os cartões. */}
      <div style={{flex:1,overflowY:'auto',padding:'16px 24px 40px',
        display:'flex',flexDirection:'column',gap:16}}>
      {/* O topo é o do cardápio (12/10/2026): o mesmo azul do título traz a
          RESPOSTA do mês em letra grande e, ao lado, os quatro números de
          antes em miniatura. Clicar em qualquer um abre o detalhe por conta. */}
      <div style={{ flexShrink: 0, margin: '-16px -24px 0' }}>
        <PageHeader
          site
          semFundo
          icon="ti-radar-2"
          rotulo="Acompanhamento do mês"
          ajuda="radar"
          title="Radar"
          mb={0}
          rightContent={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SeletorMesAno
                mes={mes} ano={ano}
                onSelect={(m, a) => { setMes(m); setAno(a) }}
              />
              <BotaoOlho tamanho={44} />
            </div>
          }
        >
          {/* Topo enxuto (21/11/2026, Guilherme: "o que ele realmente precisa
              saber?"): três saldos — inicial, final planejado e realizado — e
              a frase do quanto está economizando no plano (a do "Plano do mês"
              da Início). Receitas, despesas, o "Mês termina com" com o
              cálculo e o saldo por conta ficam em "Ver detalhes". Cada número
              cabe −R$ 999.999,99 (a letra encolhe pela largura, cqi). */}
          <div style={{ marginTop: 16, maxWidth: 620 }}>
            <SaldosEmBotoes key={`${ano}-${mes}`} mes={mes} ano={ano} saldoInicial={saldoInicial} saldoPlanejado={saldoPlanejado}
              saldoAtual={saldoAtual} saldoPrevisto={saldoPrevisto} memoria={memoria}
              cenario={cenarioPrevisao} onCenario={setCenarioPrevisao} />
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setDetalhes(v => !v)} aria-expanded={detalhes}
              style={{ background: 'none', border: '1px solid rgba(255,255,255,.4)', borderRadius: 999, color: '#fff', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 14, fontWeight: 600, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 6 }}>
              Receitas e despesas
              <i className={`ti ${detalhes ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden />
            </button>
            {dadosAno && <BotaoRevisarPlano acima={lancadoAcima} onRevisar={() => setRevisando(true)} />}
          </div>
          {detalhes && (
            <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                {[
                  { rot: '↑ Receitas', v: totalRealE, prev: totalPrevE, p: percE, cor: '#0891b2', verbo: 'recebeu' },
                  { rot: '↓ Despesas', v: totalRealS, prev: totalPrevS, p: percS, cor: '#2563eb', verbo: 'gastou' },
                ].map(k => (
                  <div key={k.rot} style={{ background: 'rgba(255,255,255,.12)', borderRadius: 14, border: '1px solid rgba(255,255,255,.16)',
                    padding: '12px 16px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
                    {k.p !== null && <AnelTopo pct={k.p} cor={k.cor} />}
                    <div style={{ minWidth: 0, flex: 1, containerType: 'inline-size' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: ROTULO_TOPO }}>{k.rot}</div>
                      <div style={{ fontFamily: FONTE_TITULO, fontSize: 'min(26px, calc(100cqi / 9.2))', fontWeight: 700, color: NUMERO_NO_AZUL,
                        fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{fmt(k.v)}</div>
                      <div style={{ fontSize: 13, color: ROTULO_TOPO, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {k.verbo} · {deQuanto(k.prev)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PageHeader>
      </div>

      {detalhes && (
        <div style={{ flexShrink: 0 }}>
          <RadarDetalheContas linhas={linhasContas} />
        </div>
      )}

        {!dadosAno ? (
          <EmptyState
            icon="ti-radar-2"
            title="Veja se está no caminho certo"
            description={`Aqui você compara o que planejou com o que gastou em ${ano}. Para começar, monte seu plano.`}
            actionLabel="Criar plano →"
            onAction={() => navigate(`/planejamento?ano=${ano}`)}
          />
        ) : (
          <ForaDoMesContexto.Provider value={foraDoMes}>
            <div style={{ display: 'grid', gap: 20, flexShrink: 0 }}>{secoes}</div>
          </ForaDoMesContexto.Provider>
        )}
      </div>

      {revisando && (
        <RevisaoPlanoDialog acima={lancadoAcima} deps={depsSaldo} planos={planos} setPlanos={setPlanos}
          categorias={categorias} onFechar={() => setRevisando(false)} />
      )}

    </div>
  )
}

/** Mês fechado: a distância do fechamento real até o saldo planejado, em palavras. */
function diferencaDoPlano(real: number, plano: number) {
  const d = Math.round((real - plano) * 100) / 100
  if (d === 0) return 'igual ao planejado'
  return d > 0 ? `${fmt(d)} acima do planejado` : `${fmt(-d)} abaixo do planejado`
}

/** Anel pequeno dos cards do topo: trilho branco, azul neon até 100%; o texto é o % real. */
function AnelTopo({ pct, cor }: { pct: number; cor: string }) {
  const r = 18, c = 2 * Math.PI * r
  const cheio = Math.max(0, Math.min(1, pct))
  const t = `${Math.round(pct * 100)}%`
  return (
    <svg width="54" height="54" viewBox="0 0 46 46" aria-hidden style={{ flexShrink: 0, overflow: 'visible' }}>
      <circle cx="23" cy="23" r={r} stroke="#fff" strokeWidth="6" fill="none" />
      {cheio > 0 && (
        <circle cx="23" cy="23" r={r} stroke={cor} strokeWidth="6" fill="none" strokeLinecap="round"
          strokeDasharray={`${cheio * c} ${c}`} transform="rotate(-90 23 23)" />
      )}
      <text x="23" y="27" textAnchor="middle" fill="#fff" fontSize={t.length > 4 ? 10 : 11} fontWeight="800">{t}</text>
    </svg>
  )
}
