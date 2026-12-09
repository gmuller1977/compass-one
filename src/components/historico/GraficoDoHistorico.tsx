import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ModalTopo from '../ModalTopo'
import { useIsMobile } from '../configuracoes/CfgShared'
import { AMBAR_ESCURO, BORDA_CLARA, FONTE_SITE, TINTA, mostrar } from '../mobile/estilo'
import { COR } from '../../utils/cores'

/**
 * O gráfico de uma categoria (ou de um grupo) no Histórico: colunas com o que
 * saiu em cada mês, o planejado num traço e a média tracejada, e embaixo a
 * lista dos meses. Os mesmos números da tabela, só desenhados.
 * Cores no branco, gráfico ≥ 3:1: coluna #1d4ed8 (6,7), plano #0b2545,
 * média #9a5b00 (5,6).
 */
export type SerieDoHistorico = {
  titulo: string
  /** O grupo da categoria, ou "Grupo" quando é o próprio grupo. */
  rotulo: string
  lado: 'saida' | 'entrada'
  meses: string[]
  prev: number[]
  real: number[]
}

const COLUNA = '#1d4ed8'

const curto = (v: number) => {
  const a = Math.abs(v)
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(1).replace('.', ',')} mi` : a >= 1e3 ? `${Math.round(a / 1e3)} mil` : String(Math.round(a))
  return v < 0 ? `−${s}` : s
}

export default function GraficoDoHistorico({ serie, oculto, onFechar }: { serie: SerieDoHistorico; oculto: boolean; onFechar: () => void }) {
  const isMobile = useIsMobile()
  const n = serie.meses.length
  const media = n ? serie.real.reduce((s, x) => s + x, 0) / n : 0
  const dados = serie.meses.map((m, i) => ({ mes: m, real: serie.real[i], prev: serie.prev[i] }))
  const despesa = serie.lado === 'saida'
  const verbo = despesa ? 'Gastou' : 'Recebeu'
  const periodo = n > 1 ? `${serie.meses[0]} a ${serie.meses[n - 1]}` : serie.meses[0]

  const legenda = (cor: string, texto: string, tracejado = false, coluna = false) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: TINTA }}>
      {coluna
        ? <span aria-hidden style={{ width: 12, height: 12, borderRadius: 3, background: cor }} />
        : <span aria-hidden style={{ width: 18, borderTop: `3px ${tracejado ? 'dashed' : 'solid'} ${cor}` }} />}
      {texto}
    </span>
  )

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="hist-graf-titulo"
      onClick={e => { if (e.target === e.currentTarget) onFechar() }}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,.6)', display: 'flex',
        alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', padding: isMobile ? 0 : 16 }}>
      <div style={{ background: COR.branco, borderRadius: isMobile ? '20px 20px 0 0' : 18, width: '100%', maxWidth: 620,
        maxHeight: isMobile ? '92vh' : '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 60px rgba(0,0,0,.4)', fontFamily: FONTE_SITE }}>
        <ModalTopo icone="ti-chart-bar" rotulo={`Histórico · ${serie.rotulo}`} titulo={serie.titulo} id="hist-graf-titulo"
          subtitulo={periodo} onFechar={onFechar} raio={isMobile ? 20 : undefined} />
        <div style={{ overflowY: 'auto', padding: isMobile ? '16px 14px 24px' : '18px 22px 22px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginBottom: 10 }}>
            {legenda(COLUNA, verbo, false, true)}
            {legenda(TINTA, 'Planejado')}
            {legenda(AMBAR_ESCURO, 'Média', true)}
          </div>
          <div style={{ height: isMobile ? 220 : 260 }} aria-label={serie.meses.map((m, i) => `${m}: ${verbo.toLowerCase()} ${mostrar(serie.real[i], oculto)}, planejado ${mostrar(serie.prev[i], oculto)}`).join('; ')}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dados} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: COR.textoSuave }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: COR.textoSuave }} axisLine={false} tickLine={false} width={isMobile ? 48 : 56}
                  tickFormatter={v => (oculto ? '•••' : curto(Number(v)))} />
                {!oculto && <Tooltip formatter={(v, nome) => [mostrar(Number(v), oculto), nome === 'real' ? verbo : 'Planejado']}
                  labelStyle={{ color: TINTA, fontWeight: 700 }} />}
                <Bar dataKey="real" fill={COLUNA} radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
                <Line dataKey="prev" stroke={TINTA} strokeWidth={2.5} dot={{ r: 3.5, fill: TINTA }} isAnimationActive={false} />
                <ReferenceLine y={media} stroke={AMBAR_ESCURO} strokeWidth={2} strokeDasharray="6 4" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div style={{ marginTop: 14, fontSize: 14, color: TINTA }}>
            Média de {periodo}: <b style={{ fontVariantNumeric: 'tabular-nums' }}>{mostrar(media, oculto)}</b> por mês
          </div>

          <div style={{ marginTop: 14, border: `1px solid ${BORDA_CLARA}`, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '64px 1fr 1fr' : '90px 1fr 1fr 1.3fr', gap: 8, padding: '9px 12px',
              background: '#eef2f8', fontSize: 12, fontWeight: 700, color: TINTA }}>
              <span>Mês</span><span style={{ textAlign: 'right' }}>Planejado</span><span style={{ textAlign: 'right' }}>{verbo}</span>
              {!isMobile && <span style={{ textAlign: 'right' }}>{despesa ? 'Diferença' : ''}</span>}
            </div>
            {serie.meses.map((m, i) => {
              const dif = serie.prev[i] - serie.real[i]
              const temPlano = Math.abs(serie.prev[i]) >= 0.005
              const difTexto = !despesa ? '' : !temPlano ? 'sem plano'
                : Math.abs(dif) < 0.005 ? 'igual ao plano'
                : dif > 0 ? `Saldo do plano ${mostrar(dif, oculto)}` : `Passou do plano ${mostrar(-dif, oculto)}`
              return (
                <div key={m} style={{ padding: '10px 12px', borderTop: `1px solid ${COR.bordaSuave}`, fontSize: 14, color: TINTA }}>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '64px 1fr 1fr' : '90px 1fr 1fr 1.3fr', gap: 8, alignItems: 'baseline' }}>
                    <span style={{ fontWeight: 700 }}>{m}</span>
                    <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{temPlano ? mostrar(serie.prev[i], oculto) : '—'}</span>
                    <span style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{mostrar(serie.real[i], oculto)}</span>
                    {!isMobile && <span style={{ textAlign: 'right', fontSize: 13, color: COR.textoSuave }}>{difTexto}</span>}
                  </div>
                  {isMobile && difTexto && <div style={{ textAlign: 'right', fontSize: 13, color: COR.textoSuave, marginTop: 3 }}>{difTexto}</div>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
