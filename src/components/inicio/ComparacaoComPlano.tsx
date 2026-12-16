import { useMemo } from 'react'
import type { Deps } from '../../utils/saldoConta'
import { comparacaoComPlano, type LadoDoMes } from '../../utils/comparacaoComPlano'
import { COR } from '../../utils/cores'
import { Cartao } from '../mobile/ui'
import { mostrar } from '../mobile/estilo'

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

/**
 * Resumo × Planejamento, mês a mês, de hoje até o mês escolhido (15/12/2026,
 * pedido do Guilherme para achar de onde vem a diferença). O mês em que a
 * diferença nasce ganha destaque, com receitas e despesas dos dois lados.
 */
export default function ComparacaoComPlano({ deps, ate, oculto }: { deps: Deps; ate: { ano: number; mes: number }; oculto: boolean }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const linhas = useMemo(() => comparacaoComPlano(deps, ate), [deps, ate.ano, ate.mes])
  const v = (n: number) => mostrar(n, oculto)
  const dif = (n: number) => (Math.abs(n) < 0.005 ? 'igual' : `${n > 0 ? '+' : '−'}${v(Math.abs(n))}`)
  const celula = (rot: string, l: LadoDoMes | null, campo: keyof LadoDoMes) => (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{rot} {l ? v(l[campo]) : '—'}</span>
  )

  return (
    <Cartao>
      <div style={{ fontSize: 16, fontWeight: 700, color: COR.texto }}>Resumo × Planejamento</div>
      <div style={{ fontSize: 13, color: COR.textoSuave, marginTop: 4, lineHeight: 1.4 }}>
        Diferença = Resumo − Planejamento. "Neste mês" é quanto a diferença mudou dentro do mês.
      </div>
      {linhas.map(l => {
        const nasce = Math.abs(l.nasceu) >= 0.005
        return (
          <div key={`${l.ano}-${l.mes}`} style={{ borderTop: `1px solid ${COR.borda}`, marginTop: 12, paddingTop: 12,
            background: nasce ? '#fef9c3' : undefined, borderRadius: nasce ? 10 : 0, padding: nasce ? 10 : '12px 0 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 15, fontWeight: 700, color: COR.texto }}>
              <span>{MESES[l.mes]} {l.ano}</span>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{l.plano ? dif(l.diferenca) : 'sem plano'}</span>
            </div>
            {l.plano && nasce && (
              <div style={{ fontSize: 13, color: '#854d0e', fontWeight: 700, marginTop: 2 }}>
                {/* Igual à diferença total, repetir o valor confundia (16/12/2026). */}
                {Math.abs(l.nasceu - l.diferenca) < 0.005 ? 'A diferença toda nasce neste mês' : `Neste mês: ${dif(l.nasceu)}`}
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '4px 10px', fontSize: 13, color: COR.textoSuave, marginTop: 8 }}>
              <span />
              <b style={{ color: COR.texto }}>Resumo</b>
              <b style={{ color: COR.texto }}>Planejamento</b>
              <span>Começa</span>{celula('', l.resumo, 'inicial')}{celula('', l.plano, 'inicial')}
              <span>Receitas</span>{celula('', l.resumo, 'receitas')}{celula('', l.plano, 'receitas')}
              <span>Despesas</span>{celula('', l.resumo, 'despesas')}{celula('', l.plano, 'despesas')}
              <span>Termina</span>{celula('', l.resumo, 'final')}{celula('', l.plano, 'final')}
            </div>
          </div>
        )
      })}
    </Cartao>
  )
}
