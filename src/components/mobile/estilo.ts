import { useEffect, useState, type CSSProperties } from 'react'
import { EVENTO_OCULTAR, definirOculto, valoresOcultos } from '../../utils/valoresOcultos'

/** Medidas do celular — ver o comentário em ./ui.tsx. */
export const M = {
  fundo: '#f2f5fc',
  raio: 20,
  sombra: '0 2px 14px rgba(15,40,120,.07)',
  corpo: 15,
  titulo: 17,
  legenda: 13,
} as const

export const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// ── Esconder valores (o "olho" dos apps de banco) ─────────────────────
// Toda abertura do app começa com os valores ESCONDIDOS (19/11/2026,
// Guilherme: "tem que aparecer o saldo oculto; para visualizar, clicar no
// olhinho"). Tocar no olho mostra até o app ser fechado ou a tela travar
// (`ocultarValores`, chamado ao destravar). Vale para as outras telas
// (`utils/valoresOcultos.ts`). Fica na memória, não no
// localStorage: guardar a escolha faria o app abrir com o saldo à vista.
/** Esconde de novo os valores (tela destravada, app reaberto). */
export function ocultarValores() {
  definirOculto(true)
}

export function useValoresOcultos(): [boolean, () => void] {
  const [oculto, setOculto] = useState(valoresOcultos())
  useEffect(() => {
    const h = () => setOculto(valoresOcultos())
    window.addEventListener(EVENTO_OCULTAR, h)
    return () => window.removeEventListener(EVENTO_OCULTAR, h)
  }, [])
  const alternar = () => definirOculto(!valoresOcultos())
  return [oculto, alternar]
}

/** O valor, ou "R$ ••••" com os valores escondidos. */
export const mostrar = (v: number, oculto: boolean) => (oculto ? 'R$ ••••' : fmt(v))

/** A caixa translúcida dentro do topo azul (saldo final previsto, cenários). */
export const pilulaTopo: CSSProperties = {
  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, textAlign: 'left',
  background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 16,
  padding: '12px 14px', color: '#fff', fontFamily: 'inherit', cursor: 'pointer', minWidth: 0,
}

/** O topo azul dos apps de banco. #1e40af no extremo claro: a regra do CLAUDE.md. */
export const TOPO_AZUL = 'var(--cx-azul)'

/** Rótulo sobre o topo azul: 75% de branco dá 5,1 no #1e40af. */
export const ROTULO_TOPO = 'rgba(255,255,255,.75)'

/** Fundo das bolinhas de atalho: branco sobre ele 10,4:1 no pior ponto. */
export const BOLINHA_AZUL = 'var(--cx-azul)'

/**
 * O estilo da página do Educador (19/11/2026, Guilherme: "o site parece mais
 * bonito que o app"). Letra Barlow, títulos em Barlow Condensed, rótulo
 * pequeno em âmbar e ícone em quadrado escuro. Começou pela Início.
 * Medido no branco: tinta #0b2545 15,6 · tinta2 #3d5170 8,4 · âmbar-escuro
 * #9a5b00 5,6. Âmbar claro (#f5b942) só no escuro: 10,5 no #070c18.
 */
// Desde 02/12/2026 a letra é a Atkinson Hyperlegible ('Compass Texto', em
// index.css), nos textos e nos títulos: a Barlow Condensed saiu do app.
export const FONTE_SITE = "'Compass Texto', -apple-system, 'Segoe UI', Roboto, sans-serif"
export const FONTE_TITULO = FONTE_SITE
/** Número grande que encolhe pela largura da caixa (a caixa leva
 *  `containerType: 'inline-size'`). A Atkinson em negrito ocupa ~0,5 da
 *  altura por caractere; com 0,53 cabe "−R$ 999.999,99" (14) com folga. */
export const numeroQueCabe = (max: number, chars = 14) => `min(${max}px, calc(100cqi / ${(chars * 0.53).toFixed(2)}))`
export const NOITE = '#070c18'
export const TINTA = '#0b2545'
export const TINTA2 = '#3d5170'
export const AMBAR = '#f5b942'
export const AMBAR_ESCURO = '#9a5b00'
export const BORDA_CLARA = '#c9dcf2'
