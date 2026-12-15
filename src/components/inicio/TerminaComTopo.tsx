import type { ReactNode } from 'react'
import { RotuloTopo } from '../mobile/ui'
import { FONTE_TITULO, ROTULO_TOPO } from '../mobile/estilo'

/**
 * "[Mês] termina com", a terceira parte do Resumo ("quanto pode ficar"),
 * logo abaixo das contas da semana, no topo (15/12/2026, pedido do
 * Guilherme; antes era uma barra presa no rodapé). Tocar abre o cálculo
 * (MemoriaSaldo, com os cenários) ali mesmo, como as linhas de cima.
 * Negativo: o número segue branco (regra do azul) e ganha a etiqueta
 * vermelha "no vermelho".
 */
export default function TerminaComTopo({ mesNome, valor, negativo, aberto, onAbrir, calculo, tamanho = 30 }: {
  mesNome: string; valor: ReactNode; negativo: boolean; aberto: boolean; onAbrir: () => void
  calculo: ReactNode; tamanho?: number
}) {
  return (
    <div style={{ marginTop: 26 }}>
      <div style={{ marginBottom: 6 }}><RotuloTopo icone="ti-flag">Quanto pode ficar</RotuloTopo></div>
      <div style={{ borderTop: '1px solid rgba(255,255,255,.18)' }}>
        <button type="button" onClick={onAbrir} aria-expanded={aberto} style={{
          display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 60, padding: '12px 0',
          background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        }}>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 15, color: ROTULO_TOPO }}>
            <span>{mesNome} termina com</span>
            {negativo && (
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff', background: '#b91c1c', borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>
                no vermelho
              </span>
            )}
          </span>
          <span style={{ fontFamily: FONTE_TITULO, fontSize: tamanho, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {valor}
          </span>
          <i aria-hidden className={`ti ${aberto ? 'ti-chevron-up' : 'ti-chevron-down'}`} style={{ fontSize: 18, color: '#fff', flexShrink: 0 }} />
        </button>
        {aberto && <div id="memoria-do-saldo" style={{ margin: '4px 0 8px', color: 'initial', scrollMarginTop: 12 }}>{calculo}</div>}
      </div>
    </div>
  )
}
