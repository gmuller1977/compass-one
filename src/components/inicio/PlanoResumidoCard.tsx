import type { CSSProperties, ReactNode } from 'react'
import type { Categoria } from '../../context/AppContext'
import type { LinhaDoMes } from '../acompanhamento/evolucaoCalcs'
import { balancoDoPlano } from '../../utils/balancoDoPlano'
import { COR } from '../../utils/cores'
import { Cartao, Pilula, TituloCartao } from '../mobile/ui'
import { M, TINTA, TINTA2, BORDA_CLARA, mostrar } from '../mobile/estilo'

/**
 * "Plano do mês" do Resumo (15/12/2026, pedido do Guilherme: "planejado ×
 * disponível", rápido). Os números são os do Radar, a mesma régua das barras
 * do topo de lá (`totaisDoMes`: realizado é só o que saiu; o gasto sem plano
 * soma; a fixa "não vai ocorrer" sai do planejado). Despesa: Planejado ·
 * Realizado · Disponível ou "Passou do plano". Receita: Planejado · Recebido ·
 * A receber. Embaixo, quantos grupos passaram do plano (`balancoDoPlano`, a
 * frase do Radar) e a meta de economia, como o "Resumo do mês" media:
 * guardou = saldo de hoje − abertura + o que foi investido.
 */
export default function PlanoResumidoCard({
  despesas, receitas, linhas, categorias, meta, guardou, oculto, onRadar, onPlano,
}: {
  despesas: { prev: number; real: number }
  receitas: { prev: number; real: number }
  linhas: LinhaDoMes[]
  categorias: Categoria[]
  meta: number
  guardou: number
  oculto: boolean
  onRadar: () => void
  onPlano: () => void
}) {
  const v = (n: number) => mostrar(n, oculto)
  const balanco = balancoDoPlano(linhas, categorias)
  const passaram = balanco?.passaram.length ?? 0
  const dDif = despesas.prev - despesas.real
  const rDif = receitas.prev - receitas.real
  const pctMeta = meta > 0 ? Math.max(0, Math.min(1, guardou / meta)) : 0

  return (
    <Cartao>
      <TituloCartao icone="ti-target-arrow" rotulo="Planejado × realizado">Plano do mês</TituloCartao>

      <div style={{ display: 'grid', gap: 10 }}>
        <Linha3 nome="Despesas" icone="ti-arrow-down"
          cols={[
            ['Planejado', v(despesas.prev), TINTA],
            ['Realizado', v(despesas.real), TINTA],
            dDif >= 0 ? ['Disponível', v(dDif), COR.sucessoTexto] : ['Passou do plano', v(-dDif), COR.erroTexto],
          ]} />
        <Linha3 nome="Receitas" icone="ti-arrow-up"
          cols={[
            ['Planejado', v(receitas.prev), TINTA],
            ['Recebido', v(receitas.real), TINTA],
            rDif > 0.005 ? ['A receber', v(rDif), TINTA] : ['A receber', '✓ recebido', COR.sucessoTexto],
          ]} />
      </div>

      {passaram > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, fontSize: M.corpo, color: TINTA }}>
          <i aria-hidden className="ti ti-alert-triangle" style={{ color: COR.erroTexto, fontSize: 20 }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            {passaram === 1 ? '1 grupo passou do plano' : `${passaram} grupos passaram do plano`}
          </span>
          <Pilula onClick={onRadar}>Radar</Pilula>
        </div>
      )}

      <div style={{ borderTop: '1px solid #eef2f8', marginTop: 14, paddingTop: 14 }}>
        {meta > 0 ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 10px', flexWrap: 'wrap', fontSize: M.corpo, color: TINTA }}>
              <span>Meta de economia</span>
              <b style={num}>{v(meta)}</b>
            </div>
            <div style={{ height: 10, borderRadius: 5, background: '#e2e8f0', border: '1px solid #64748b', overflow: 'hidden', marginTop: 8 }}
              role="img" aria-label={`${Math.round(pctMeta * 100)}% da meta`}>
              <div style={{ height: '100%', width: `${pctMeta * 100}%`, background: pctMeta >= 1 ? COR.sucessoTexto : '#1d4ed8' }} />
            </div>
            <div style={{ fontSize: M.legenda, color: TINTA2, marginTop: 6 }}>
              {guardou > 0
                ? <>Você já guardou <b style={num}>{v(guardou)}</b> · {oculto ? '••' : Math.round(pctMeta * 100)}% da meta</>
                : 'Ainda nada guardado neste mês'}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: M.corpo, color: TINTA2 }}>
            <span style={{ flex: 1 }}>Sem meta de economia neste mês</span>
            <Pilula onClick={onPlano}>Definir meta</Pilula>
          </div>
        )}
      </div>
    </Cartao>
  )
}

const num: CSSProperties = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }

/** Um tipo (Despesas / Receitas) com três números lado a lado; a letra encolhe
 *  pela largura para caber R$ 999.999,99 em 360px. */
function Linha3({ nome, icone, cols }: { nome: string; icone: string; cols: [string, ReactNode, string][] }) {
  return (
    <div style={{ background: '#f3f8fe', border: `1px solid ${BORDA_CLARA}`, borderRadius: 14, padding: '10px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: M.legenda, fontWeight: 700, color: TINTA, marginBottom: 6 }}>
        <i aria-hidden className={`ti ${icone}`} />{nome}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {cols.map(([rot, val, cor]) => (
          <div key={rot} style={{ minWidth: 0, containerType: 'inline-size' }}>
            <div style={{ fontSize: 12, color: TINTA2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{rot}</div>
            <div style={{ ...num, fontSize: 'min(16px, calc(100cqi / 7.2))', fontWeight: 700, color: cor }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
