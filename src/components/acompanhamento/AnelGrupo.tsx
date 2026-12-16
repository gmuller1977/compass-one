/** Anel do grupo (opção A): arco até 100%, o texto diz o % real; fixa paga é ✓. */
export function AnelGrupo({ pct, pago, cor, trilho, corTexto, alerta = false, tamanho = 72, rotuloAlerta = 'Atenção: passou do plano' }: {
  pct: number | null; pago: boolean; cor: string; trilho: string; corTexto: string
  /** Passou de 100%: o marcador de atenção no canto do anel. */
  alerta?: boolean
  /** Lado em px (o desenho escala; o Planejamento usa um anel menor). */
  tamanho?: number
  rotuloAlerta?: string
}) {
  const r = 28, c = 2 * Math.PI * r
  const cheio = pago ? 1 : pct === null ? 0 : Math.max(0, Math.min(1, pct))
  const texto = pago ? '✓' : pct === null ? '' : `${Math.round(pct * 100)}%`
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 72 72" aria-hidden style={{ flexShrink: 0, overflow: 'visible' }}>
      <circle cx="36" cy="36" r={r} stroke={trilho} strokeWidth="8" fill="none" />
      {cheio > 0 && (
        <circle cx="36" cy="36" r={r} stroke={cor} strokeWidth="8" fill="none" strokeLinecap="round"
          strokeDasharray={`${cheio * c} ${c}`} transform="rotate(-90 36 36)" />
      )}
      <text x="36" y={pago ? 43 : 41} textAnchor="middle" fill={corTexto}
        fontSize={pago ? 20 : texto.length > 4 ? 13 : 15} fontWeight="800">{texto}</text>
      {alerta && (
        <g role="img" aria-label={rotuloAlerta}>
          <circle cx="62" cy="10" r="11" fill="#fde047" stroke="#fff" strokeWidth="2.5" />
          <text x="62" y="15" textAnchor="middle" fill="#713f12" fontSize="15" fontWeight="900">!</text>
        </g>
      )}
    </svg>
  )
}
