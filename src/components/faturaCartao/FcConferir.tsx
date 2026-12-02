import React, { useState } from 'react'
import { COR } from './FcShared'

/**
 * A bolinha de "conferida com o banco" na linha da compra (utils/conferirFatura).
 * Vazia: borda #64748b (4,8 no branco, passa os 3:1 de gráfico). Marcada:
 * verde #15803d com ✓ branco, o verde do app no branco.
 */
export function BolinhaConferido({ marcado, onToggle, tamanho = 26, rotulo }: {
  marcado: boolean
  onToggle: () => void
  tamanho?: number
  /** Nome para leitor de tela e dica, quando a bolinha não é a da fatura. */
  rotulo?: string
}) {
  return (
    <button type="button"
      aria-pressed={marcado}
      aria-label={rotulo ?? (marcado ? 'Conferida com o banco. Tocar desmarca.' : 'Marcar como conferida com o banco')}
      title={rotulo ?? (marcado ? 'Conferida com o banco' : 'Marcar como conferida com o banco')}
      onClick={e => { e.stopPropagation(); onToggle() }}
      style={{
        // A área de toque é maior que o desenho.
        width: tamanho + 14, height: tamanho + 14, margin: -7, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: 'none', background: 'transparent', cursor: 'pointer', padding: 0,
      }}>
      <span aria-hidden style={{
        width: tamanho, height: tamanho, borderRadius: '50%', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: marcado ? 'none' : '2px solid #64748b',
        background: marcado ? '#15803d' : COR.branco,
        color: '#fff', fontSize: Math.round(tamanho * 0.55), fontWeight: 800, lineHeight: 1,
      }}>{marcado ? '✓' : ''}</span>
    </button>
  )
}

/**
 * "Desmarcar todas" as bolinhas da fatura (02/12/2026, Guilherme: "caso o
 * usuário queira conferir do zero"). Fica no topo da lista, só com alguma
 * compra conferida; pede confirmação e, feito, oferece Desfazer.
 */
export function DesmarcarConferidas({ conferidas, onDesmarcar, onDesfazer }: {
  conferidas: number
  onDesmarcar: () => void
  /** Presente logo depois de desmarcar. */
  onDesfazer: (() => void) | null
}) {
  const [confirmando, setConfirmando] = useState(false)
  const tinta = '#0b2545'
  const pilula = (cheia: boolean): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 36,
    padding: '6px 14px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit',
    fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap',
    border: `1px solid ${tinta}`, background: cheia ? tinta : COR.branco, color: cheia ? '#fff' : tinta,
  })
  if (onDesfazer) {
    return (
      <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0fdf4',
        border: '1px solid #86efac', borderRadius: 14, padding: '8px 10px 8px 14px', fontSize: 14, color: '#14532d' }}>
        <i aria-hidden className="ti ti-circle-check" style={{ fontSize: 18 }} />
        <span style={{ flex: 1 }}>Bolinhas desmarcadas. Pode conferir do zero.</span>
        <button type="button" onClick={onDesfazer} style={pilula(false)}>
          <i aria-hidden className="ti ti-arrow-back-up" style={{ fontSize: 16 }} /> Desfazer
        </button>
      </div>
    )
  }
  if (conferidas === 0) return null
  if (confirmando) {
    const n = conferidas === 1 ? 'a compra conferida' : `as ${conferidas} compras conferidas`
    return (
      <div role="alertdialog" aria-label="Desmarcar conferidas" style={{ background: COR.branco,
        border: `2px solid ${tinta}`, borderRadius: 14, padding: '12px 14px', fontSize: 14, color: tinta }}>
        <div style={{ fontWeight: 700 }}>Desmarcar {n} desta fatura?</div>
        <div style={{ color: '#475569', marginTop: 2 }}>Para conferir do zero. Nenhum valor muda.</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setConfirmando(false)} style={pilula(false)}>Cancelar</button>
          <button type="button" onClick={() => { setConfirmando(false); onDesmarcar() }} style={pilula(true)}>
            <i aria-hidden className="ti ti-circle-x" style={{ fontSize: 16 }} /> Desmarcar todas
          </button>
        </div>
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <button type="button" onClick={() => setConfirmando(true)} style={pilula(false)}
        title="Tirar todas as bolinhas de conferida desta fatura">
        <i aria-hidden className="ti ti-circle-x" style={{ fontSize: 16 }} />
        Desmarcar conferidas ({conferidas})
      </button>
    </div>
  )
}
