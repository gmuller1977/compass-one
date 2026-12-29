import { COR } from '../../utils/cores'
import ModalTopo from '../ModalTopo'
import { AMBAR, BORDA_CLARA, NOITE, TINTA } from '../mobile/estilo'
import { comandosDaVoz } from '../../utils/comandosDaVoz'

/**
 * O passo a passo do Lançar por voz (27/12/2026, pedido do Guilherme): as
 * palavras e a ordem. Só abre pelo "?". Os exemplos moram em `comandosDaVoz`,
 * e a prova149 confere que a voz entende cada um.
 */
export default function AjudaDaVoz({ categoria, cartao, onFechar, onFalar }: {
  categoria?: string; cartao?: string; onFechar: () => void; onFalar: () => void
}) {
  const { passos, deUmaVez, consulta } = comandosDaVoz(categoria, cartao)
  const caixa: React.CSSProperties = { background: '#f2f6fc', border: `1px solid ${BORDA_CLARA}`, borderRadius: 14, padding: '10px 12px', marginTop: 10 }
  const rotulo: React.CSSProperties = { fontSize: 14, color: COR.textoSuave, lineHeight: 1.35 }
  const fala: React.CSSProperties = { fontSize: 16, fontWeight: 700, color: TINTA, lineHeight: 1.35, overflowWrap: 'anywhere' }
  return (
    <>
      <div onClick={onFechar} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 112 }} />
      <div role="dialog" aria-label="Como lançar por voz" style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 113, background: '#fff', borderRadius: '20px 20px 0 0',
        maxHeight: '92vh', display: 'flex', flexDirection: 'column', animation: 'slideUp .2s ease',
      }}>
        <ModalTopo raio={20} icone="ti-help-circle" rotulo="Lançar por voz" titulo="O que falar" onFechar={onFechar} />
        <div style={{ overflowY: 'auto', padding: '14px 16px calc(16px + env(safe-area-inset-bottom))' }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {passos.map((p, i) => (
              <li key={p.titulo} style={{ display: 'flex', gap: 12 }}>
                <span aria-hidden style={{ width: 30, height: 30, borderRadius: 10, background: NOITE, color: AMBAR, flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700 }}>{i + 1}</span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ ...fala, display: 'block' }}>{p.titulo}: “{p.exemplo}”</span>
                  <span style={{ ...rotulo, display: 'block', marginTop: 2 }}>{p.outras}</span>
                </span>
              </li>
            ))}
          </ol>
          <div style={{ ...caixa, marginTop: 16 }}>
            <div style={rotulo}>Ou tudo de uma vez</div>
            <div style={fala}>“{deUmaVez}”</div>
          </div>
          <div style={caixa}>
            <div style={rotulo}>Para consultar o disponível</div>
            <div style={fala}>“{consulta}”</div>
          </div>
          <button type="button" onClick={onFalar} style={{
            width: '100%', minHeight: 48, marginTop: 14, border: 'none', borderRadius: 14, background: NOITE, color: '#fff',
            fontSize: 15, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
          }}><i aria-hidden className="ti ti-microphone" style={{ color: AMBAR, fontSize: 18, verticalAlign: -3, marginRight: 8 }} />Falar agora</button>
        </div>
      </div>
    </>
  )
}
