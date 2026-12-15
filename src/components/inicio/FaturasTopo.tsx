import { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { faturasDoResumo } from '../../utils/faturasDoResumo'
import { FONTE_TITULO, ROTULO_TOPO, mostrar, numeroQueCabe } from '../mobile/estilo'
import CartoesCard from './CartoesCard'

/**
 * O total das faturas no topo do Resumo (15/12/2026, pedido do Guilherme:
 * "Cartão a mesma coisa, mostra fatura total, e ao clicar abre os cartões").
 * Fica logo abaixo do saldo atual, no mesmo desenho e um degrau menor.
 * Fechado: "Faturas dos cartões", a seta e a soma das faturas que o quadro
 * Cartões lista (a aberta e, até vencer, a fechada). Aberto: o quadro
 * Cartões embutido. Sem cartão cadastrado, nada.
 */
export default function FaturasTopo({ oculto, tamanho, onAbrirFatura }: {
  oculto: boolean; tamanho: number; onAbrirFatura: () => void
}) {
  const { contas, faturaData, extratoData } = useApp()
  const [aberto, setAberto] = useState(false)
  const faturas = useMemo(() => faturasDoResumo(contas, faturaData, new Date(), extratoData), [contas, faturaData, extratoData])
  if (!contas.some(c => c.tipo === 'cartao')) return null
  const total = faturas.reduce((t, f) => t + f.total, 0)
  const fechadas = faturas.filter(f => f.situacao === 'fechada').length

  return (
    <div>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} style={{
        display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 0,
        color: '#fff', cursor: 'pointer', fontFamily: 'inherit', containerType: 'inline-size',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 15, color: ROTULO_TOPO }}>
          Faturas dos cartões
          <i aria-hidden className={`ti ${aberto ? 'ti-chevron-up' : 'ti-chevron-down'}`} style={{ fontSize: 18, color: '#fff' }} />
          {fechadas > 0 && (
            // Amarelo #fde047 com a tinta #0b2545: 13,6:1, a etiqueta do saldo.
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0b2545', background: '#fde047', borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>
              {fechadas === 1 ? '1 fechada a pagar' : `${fechadas} fechadas a pagar`}
            </span>
          )}
        </span>
        <span style={{ display: 'block', fontFamily: FONTE_TITULO, fontSize: numeroQueCabe(tamanho), fontWeight: 700, marginTop: 4, lineHeight: 1,
          color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{mostrar(total, oculto)}</span>
      </button>
      {aberto && (
        <div style={{ marginTop: 16, color: 'initial' }}>
          <CartoesCard oculto={oculto} onAbrir={onAbrirFatura} embutido />
        </div>
      )}
    </div>
  )
}
