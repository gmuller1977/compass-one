import { useEffect, type ReactNode } from 'react'
import ModalTopo from './ModalTopo'
import type { RefLancamento } from './acompanhamento/AcShared'

/** O lançamento que o Radar pediu para editar, e o que fazer quando terminar. */
export type SoEdicao = { alvo: RefLancamento; onFim: () => void }

/**
 * A moldura da edição aberta por cima do Radar: janela central no computador,
 * folha de baixo no celular (`folha`). O formulário é o da própria tela de
 * Lançamentos ou da fatura.
 */
export default function JanelaDeEdicao({ titulo, rotulo, subtitulo, folha, onFechar, children }: {
  titulo: string; rotulo?: string; subtitulo?: string; folha?: boolean; onFechar: () => void; children: ReactNode
}) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onFechar])
  return (
    <div onClick={onFechar} style={{ position: 'fixed', inset: 0, zIndex: 700, background: 'rgba(15,23,42,.45)', display: 'flex',
      alignItems: folha ? 'flex-end' : 'center', justifyContent: 'center', padding: folha ? 0 : 16 }}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={titulo} style={{
        width: '100%', maxWidth: folha ? undefined : 440, maxHeight: '92vh', background: '#fff', display: 'flex', flexDirection: 'column',
        borderRadius: folha ? '24px 24px 0 0' : 16, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,.22)' }}>
        <ModalTopo icone="ti-pencil" rotulo={rotulo} titulo={titulo} subtitulo={subtitulo} raio={folha ? 24 : undefined} onFechar={onFechar} />
        {folha ? <div style={{ overflowY: 'auto', minHeight: 0 }}>{children}</div> : children}
      </div>
    </div>
  )
}
