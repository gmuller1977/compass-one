import { useMemo, useState, type ReactNode } from 'react'
import { FONTE_TITULO, ROTULO_TOPO, numeroQueCabe } from '../mobile/estilo'
import { RotuloTopo } from '../mobile/ui'
import { saldosDosBancos } from '../../utils/conferirSaldos'
import type { Deps } from '../../utils/saldoConta'
import ConferirSaldosCard from './ConferirSaldosCard'

/**
 * O saldo atual do topo do Resumo abre as contas (15/12/2026, pedido do
 * Guilherme: "Vamos retirar confira seu saldo. Irá aparecer ao clicar no
 * saldo atual"). Fechado: o número de sempre, uma seta e, quando alguma
 * conta pede conferência, a etiqueta "N para conferir". Aberto: o mesmo
 * "Confira seus saldos" (ConferirSaldosCard embutido), logo abaixo do saldo.
 */
export default function SaldoAtualTopo({ deps, oculto, valor, tamanho, rodape }: {
  deps: Deps; oculto: boolean; valor: ReactNode; tamanho: number; rodape?: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  const pendentes = useMemo(() => saldosDosBancos(deps).filter(b => b.pendente || b.aviso).length, [deps])

  // O Resumo em três partes (15/12/2026, Guilherme: "o que tem, o que vai
  // acontecer, e quanto pode ficar"): esta é a primeira.
  return (
    <div>
      <div style={{ marginBottom: 10 }}><RotuloTopo icone="ti-wallet">O que você tem</RotuloTopo></div>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} style={{
        display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: 0,
        color: '#fff', cursor: 'pointer', fontFamily: 'inherit', containerType: 'inline-size',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 15, color: ROTULO_TOPO }}>
          Saldo atual · bancos e dinheiro
          <i aria-hidden className={`ti ${aberto ? 'ti-chevron-up' : 'ti-chevron-down'}`} style={{ fontSize: 18, color: '#fff' }} />
          {pendentes > 0 && (
            // Amarelo #fde047 com a tinta #0b2545: 13,6:1.
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0b2545', background: '#fde047', borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>
              {pendentes === 1 ? '1 para conferir' : `${pendentes} para conferir`}
            </span>
          )}
        </span>
        <span style={{ display: 'block', fontFamily: FONTE_TITULO, fontSize: numeroQueCabe(tamanho), fontWeight: 700, marginTop: 4, lineHeight: 1,
          color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{valor}</span>
      </button>
      {rodape}
      {aberto && (
        <div style={{ marginTop: 16, color: 'initial' }}>
          <ConferirSaldosCard deps={deps} oculto={oculto} embutido />
        </div>
      )}
    </div>
  )
}
