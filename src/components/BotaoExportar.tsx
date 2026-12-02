/**
 * "Excel": baixa a tela em planilha (02/12/2026, pedido do Guilherme). Fica no
 * topo escuro, ao lado do olho: no computador do tamanho dele (44px), no
 * celular menor, na linha do rótulo âmbar, porque ao lado das setas do mês
 * não cabe em 360px. Branco sobre o topo escuro: 15+:1.
 */
export default function BotaoExportar({ onClick, compacto }: { onClick: () => void; compacto?: boolean }) {
  const alto = compacto ? 30 : 44
  return (
    <button type="button" onClick={onClick} title="Baixar planilha do Excel" aria-label="Baixar planilha do Excel" style={{
      height: alto, padding: compacto ? '0 12px' : '0 16px', borderRadius: 999, flexShrink: 0, cursor: 'pointer',
      border: '1px solid rgba(255,255,255,.25)', background: 'rgba(255,255,255,.12)', color: '#fff',
      display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'inherit',
      fontSize: compacto ? 13 : 15, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      <i aria-hidden className="ti ti-file-spreadsheet" style={{ fontSize: compacto ? 16 : 19 }} />Excel
    </button>
  )
}
