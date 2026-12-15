import { AMBAR, FONTE_TITULO, ROTULO_TOPO } from '../mobile/estilo'
import { SIDEBAR_W } from '../Sidebar'
import type { ReactNode } from 'react'

/**
 * "[Mês] termina com" numa barra presa no pé do Resumo (15/12/2026, pedido
 * do Guilherme: "Saldo final previsto vamos trazer para uma barra fixa no
 * rodapé"). No celular fica logo acima da barra de baixo; no computador, ao
 * lado do menu. Tocar abre o cálculo (MemoriaSaldo, com os cenários).
 * Negativo: o fundo vermelho do Radar (#7f1d1d → #991b1b), número branco.
 */
export const ALTURA_BARRA_FIM = 60

export default function BarraTerminaCom({ mesNome, valor, negativo, aberto, onAbrir, celular, largura }: {
  mesNome: string; valor: ReactNode; negativo: boolean; aberto: boolean; onAbrir: () => void
  celular: boolean; largura: number
}) {
  return (
    <div style={{
      position: 'fixed', left: celular ? 0 : SIDEBAR_W, right: 0, zIndex: 90,
      bottom: celular ? 'calc(76px + env(safe-area-inset-bottom))' : 0,
      background: negativo ? 'linear-gradient(180deg, #7f1d1d, #991b1b)' : 'linear-gradient(180deg, #111c3f, #1b2f7a)',
      borderTop: '1px solid rgba(255,255,255,.18)', boxShadow: '0 -6px 20px rgba(11,19,34,.25)',
    }}>
      {/* No celular o "+" da barra de baixo sobe 30 px: a faixa de baixo fica
          livre para ele, e o texto vai na parte de cima. */}
      <button type="button" onClick={onAbrir} aria-expanded={aberto} style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%',
        maxWidth: largura, margin: '0 auto', minHeight: celular ? 78 : ALTURA_BARRA_FIM, padding: celular ? '8px 16px 30px' : '8px 32px',
        background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', boxSizing: 'border-box',
      }}>
        {/* A terceira parte do Resumo: quanto pode ficar no fim do mês. */}
        <span style={{ display: 'grid', gap: 2, textAlign: 'left' }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: AMBAR }}>Quanto pode ficar</span>
          <span style={{ fontSize: celular ? 14 : 15, color: ROTULO_TOPO }}>{mesNome} termina com</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{ fontFamily: FONTE_TITULO, fontSize: celular ? 22 : 26, fontWeight: 700, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{valor}</span>
          {!celular && <span style={{ fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3, whiteSpace: 'nowrap' }}>{aberto ? 'fechar o cálculo' : 'ver o cálculo'}</span>}
          <i aria-hidden className={`ti ${aberto ? 'ti-chevron-down' : 'ti-chevron-up'}`} style={{ fontSize: 20 }} />
        </span>
      </button>
    </div>
  )
}
