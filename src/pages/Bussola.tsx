import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMesDaInicio } from '../components/inicio/useMesDaInicio'
import { useMesQueFechou } from '../components/inicio/useMesQueFechou'
import RevisaoPlanoDialog from '../components/acompanhamento/RevisaoPlanoDialog'
import BottomNav from '../components/BottomNav'
import LembreteDiarioCard from '../components/LembreteDiario'
import ConviteInstalar from '../components/ConviteInstalar'
import ResumoTresPartes from '../components/inicio/ResumoTresPartes'
import { fimDoPlanejamento } from '../utils/simulacaoCompra'
import { OlhoIcone, RotuloTopo } from '../components/mobile/ui'
import { FONTE_SITE, FONTE_TITULO, useValoresOcultos } from '../components/mobile/estilo'
import { bussolaDoMes } from '../utils/bussolaDoMes'
import { useMensagensNaoLidas } from '../components/mensagens/useMensagensNaoLidas'
import { textoDoSelo } from '../utils/mensagens'

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']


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
  const { categorias, perfil, user, planos, setPlanos, cenarioPrevisao, setCenarioPrevisao } = useApp()
  const hoje = new Date()
  const ano = hoje.getFullYear(), mes = hoje.getMonth()
  // Seletor de mês (15/12/2026, pedido do Guilherme: "ver os próximos
  // meses"): do mês de hoje até o fim do plano.
  const [adiante, setAdiante] = useState(0)
  const fimPlano = useMemo(() => fimDoPlanejamento(planos), [planos])
  const maxAdiante = fimPlano ? Math.max(0, fimPlano.ano * 12 + fimPlano.mes - (ano * 12 + mes)) : 0
  const alvo = { ano: ano + Math.floor((mes + adiante) / 12), mes: (mes + adiante) % 12 }
  const mesNome = MESES[alvo.mes]

  const { linhasSaida, deps, usaPlanoNoMes } = useMesDaInicio(ano, mes)
  const b = useMemo(
    () => bussolaDoMes({ deps, linhasSaida, categorias, usaPlanoNoMes }),
    [deps, linhasSaida, categorias, usaPlanoNoMes],
  )
  const fechou = useMesQueFechou(deps)

  const [revisando, setRevisando] = useState(false)
  const [oculto, alternarOculto] = useValoresOcultos()

  const nome = perfil.apelido || perfil.nome.split(' ')[0] || user?.email?.split('@')[0] || ''
  return (
    // Fundo todo azul (15/12/2026, pedido do Guilherme: "Deixa o fundo todo
    // azul"): o degradê vale para a tela inteira, preso na janela, e as ondas
    // que separavam o topo da parte clara saíram.
    <div style={{ minHeight: '100vh', background: 'var(--cx-azul)', backgroundAttachment: 'fixed', fontFamily: FONTE_SITE }}>
      {/* ── Topo azul: a resposta do dia ─────────────────────────────── */}
      {/* Topo no estilo da página do Educador (19/11/2026): rótulo âmbar, saldo
          em Barlow Condensed e as duas ondas no pé. */}
      <header style={{
        position: 'relative', overflow: 'hidden', color: '#fff',
        padding: 'calc(18px + env(safe-area-inset-top)) 20px 24px',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto', position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <RotuloTopo icone="ti-layout-dashboard">Resumo</RotuloTopo>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {nome ? `Olá, ${nome}` : 'Olá'} <span aria-hidden>👋</span>
              </div>
              {/* A frase de status saiu do Resumo (15/12/2026, pedido do Guilherme). */}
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

          {/* O mês, com as setas (15/12/2026): só para a frente, até o fim do plano. */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
            <button type="button" aria-label="Mês anterior" disabled={adiante === 0} onClick={() => setAdiante(a => a - 1)} style={setaMes(adiante === 0)}>
              <i aria-hidden className="ti ti-chevron-left" />
            </button>
            <span style={{ minWidth: 150, textAlign: 'center', fontFamily: FONTE_TITULO, fontSize: 20, fontWeight: 700 }}>
              {mesNome} {alvo.ano}
            </span>
            <button type="button" aria-label="Próximo mês" disabled={adiante >= maxAdiante} onClick={() => setAdiante(a => a + 1)} style={setaMes(adiante >= maxAdiante)}>
              <i aria-hidden className="ti ti-chevron-right" />
            </button>
          </div>
          {adiante > 0 && (
            <div style={{ textAlign: 'center' }}>
              <button type="button" onClick={() => setAdiante(0)} style={{ background: 'none', border: 'none', color: '#fff',
                fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', fontFamily: 'inherit', minHeight: 36 }}>
                Voltar para hoje
              </button>
            </div>
          )}

          {/* ── O resumo do mês (pedido do Guilherme em 10/10/2026): primeiro
              o que tenho hoje, depois com quanto o mês termina, com o
              cenário ali mesmo. O "passou do plano em" do topo saiu. ── */}
          <div style={{ marginTop: 24 }}>
            <ResumoTresPartes deps={deps} oculto={oculto} categorias={categorias} mesNome={mesNome}
              futuro={adiante > 0 ? alvo : undefined} saldoHoje={b.saldoHoje} contas={b.contas} memoria={b.memoria}
              cenario={cenarioPrevisao} onCenario={setCenarioPrevisao} tamanhoSaldo={52} tamanhoTermina={26}
              onLancamentos={() => navigate('/novo-lancamento')} />
          </div>
        </div>
      </header>

      <div style={{ padding: '0 16px 120px', maxWidth: 560, margin: '0 auto', position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
        {/* O cálculo abre no topo, embaixo do "termina com". "Pede sua atenção"
            saiu do Resumo (15/12/2026, pedido do Guilherme). */}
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








function setaMes(desligado: boolean): CSSProperties {
  return {
    width: 40, height: 40, borderRadius: '50%', border: 'none', flexShrink: 0, fontSize: 20,
    background: 'rgba(255,255,255,.14)', color: '#fff', cursor: desligado ? 'default' : 'pointer', opacity: desligado ? 0.35 : 1,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }
}
