import type { Conta } from '../../context/AppContext'
import { NOMES_MESES } from './NleShared'
import AjudaTela from '../AjudaTela'
import SeletorMesAno from '../SeletorMesAno'
import { BotaoOlho, OndasTopo, RotuloTopo } from '../mobile/ui'
import { FONTE_TITULO } from '../mobile/estilo'
import BotaoExportar from '../BotaoExportar'

type TabPrincipal = 'extrato' | 'cartao' | 'dinheiro' | 'consolidado'

type Props = {
  isMobile: boolean
  tabPrincipal: TabPrincipal
  setTabPrincipal: (v: TabPrincipal) => void
  contasExtrato: Conta[]
  contaId: string
  setContaId: (id: string) => void
  setMobileDiaForm: (v: null) => void
  // Calendário (banco/dinheiro)
  mes: number
  ano: number
  onMesSelect: (mes: number, ano: number) => void
  // Calendário cartão
  cartaoMes: number
  cartaoAno: number
  onCartaoMesSelect: (mes: number, ano: number) => void
  /** Status da fatura do mês escolhido, ao lado do mês no Cartão do computador.
   *  No celular ele fica na linha "Fatura de [mês]" do topo da fatura. */
  statusFatura?: 'paga' | 'fechada' | 'aberta' | null
  /** Baixa o mês da tela em planilha (utils/exportarLancamentos). */
  onExportar?: () => void
}

/** Ao lado do mês da fatura (31/10/2026, pedido do Guilherme). Sobre o azul:
 *  #fde047 6,6 · branco 8,7 · #86efac 6,2 no extremo claro. */
const STATUS_FATURA = {
  aberta:  { rotulo: 'Aberta',  cor: '#fde047', simb: '●' },
  fechada: { rotulo: 'Fechada', cor: '#fff',    simb: '■' },
  paga:    { rotulo: 'Paga',    cor: '#86efac', simb: '✓' },
} as const

/** Como o BTN_ANO do Planejamento do celular. */
const SETA = { width:40, height:40, borderRadius:'50%', border:'none', background:'rgba(255,255,255,.15)',
  color:'#fff', fontSize:22, fontWeight:700, cursor:'pointer', fontFamily:'inherit', lineHeight:1 } as const
// Com o olho ao lado (21/11/2026), setas de 36 para caber em 360px.
const SETA_OLHO = { ...SETA, width:36, height:36 }

export default function NleHeader({
  isMobile,
  tabPrincipal, setTabPrincipal,
  contasExtrato, contaId, setContaId, setMobileDiaForm,
  mes, ano, onMesSelect,
  cartaoMes, cartaoAno, onCartaoMesSelect, statusFatura, onExportar,
}: Props) {
  const status = tabPrincipal === 'cartao' && statusFatura ? STATUS_FATURA[statusFatura] : null
  if (!isMobile) {
    const isDinheiro    = tabPrincipal === 'dinheiro'
    const isCartao      = tabPrincipal === 'cartao'
    const isConsolidado = tabPrincipal === 'consolidado'

    const contaSel = contasExtrato.find(c => c.id === contaId) ?? contasExtrato.find(c => c.preferida) ?? contasExtrato[0]
    const subtitle = isConsolidado
      ? `${NOMES_MESES[mes]} ${ano}`
      : (isDinheiro || isCartao)
        ? undefined
        : contaSel
          ? `${contaSel.banco}${contaSel.apelido ? ' · ' + contaSel.apelido : ''}`
          : undefined

    const icon  = isConsolidado ? 'ti-list-details' : isCartao ? 'ti-credit-card' : isDinheiro ? 'ti-cash' : 'ti-building-bank'
    const title = isConsolidado ? 'Resumo mensal' : isCartao ? 'Fatura do Cartão' : isDinheiro ? 'Movimentação de dinheiro' : 'Movimentação do banco'


    // Cartão month nav (own calendar popover)
    const cartaoNav = (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {status && (
          <span title="Status da fatura deste mês" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
            padding: '6px 14px', borderRadius: 999, fontSize: 14, fontWeight: 700,
            background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.16)', color: status.cor,
          }}>{status.simb} Fatura {status.rotulo.toLowerCase()}</span>
        )}
        <SeletorMesAno mes={cartaoMes} ano={cartaoAno} onSelect={onCartaoMesSelect} />
      </div>
    )

    // Banco/dinheiro month nav
    const bancoNav = (
      <SeletorMesAno mes={mes} ano={ano} onSelect={onMesSelect} />
    )

    // Topo no estilo da página do Educador (19/11/2026): faixa escura de
    // ponta a ponta, rótulo âmbar e título em Barlow Condensed. Continua no
    // banner dos números (NleBanner / FcBanner), que fecha com as ondas.
    // Sem banner (Resumo mensal), as ondas ficam aqui.
    const tipo = isConsolidado ? 'Resumo' : isCartao ? 'Cartão' : isDinheiro ? 'Dinheiro' : 'Banco'
    return (
      <div style={{ background: '#070c18', color: '#fff', padding: isConsolidado ? '16px 28px 66px' : '16px 28px 4px',
        flexShrink: 0, position: 'relative', overflow: isConsolidado ? 'hidden' : undefined }}>
        {isConsolidado && <OndasTopo />}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, position: 'relative' }}>
          <div style={{ minWidth: 0 }}>
            <RotuloTopo icone={icon}>Lançamentos · {tipo}</RotuloTopo>
            <h1 style={{ margin: '6px 0 0', fontFamily: FONTE_TITULO, fontSize: 36, fontWeight: 700, lineHeight: 1, color: '#fff' }}>{title}</h1>
            {subtitle && <div style={{ fontSize: 15, color: 'rgba(255,255,255,.75)', marginTop: 4 }}>{subtitle}</div>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {isCartao ? cartaoNav : bancoNav}
            {onExportar && !isConsolidado && <BotaoExportar onClick={onExportar} />}
            <BotaoOlho tamanho={44} />
            <AjudaTela tela="lancamentos" />
          </div>
        </div>
      </div>
    )
  }

  // Celular: o topo azul dos apps de banco, como a Bússola e o Radar. Ele
  // continua no subcabeçalho (ou no topo da fatura, no Cartão), que fecha o
  // bloco com os cantos arredondados. Sólido na cor de início do gradiente,
  // que o subcabeçalho continua (--cx-azul-continua, em index.css). Fica por
  // cima dele: o brilho do subcabeçalho também sobe e clareava a faixa das
  // abas, desenhando a emenda.
  return (
    <div style={{background:'var(--cx-azul-inicio)',position:'relative',zIndex:1,
      padding:'calc(14px + env(safe-area-inset-top)) 16px 4px',flexShrink:0}}>
      {/* Título e o mês com setas ao lado, como o ano no Planejamento (pedido
          do Guilherme em 13/10/2026: o mês ocupava uma linha inteira no meio
          do azul). No Cartão as setas andam a fatura; nos outros, o mês. */}
      {/* O rótulo e, à direita, o "Excel" (02/12/2026): ao lado das setas
          do mês ele não cabe em 360px. */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:4}}>
        <RotuloTopo icone={tabPrincipal === 'cartao' ? 'ti-credit-card' : tabPrincipal === 'dinheiro' ? 'ti-cash' : 'ti-building-bank'}>
          {tabPrincipal === 'cartao' ? 'Cartão' : tabPrincipal === 'dinheiro' ? 'Dinheiro' : 'Banco'}
        </RotuloTopo>
        {onExportar && <BotaoExportar compacto onClick={onExportar} />}
      </div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:14}}>
        <div style={{minWidth:0}}>
          <h1 style={{margin:0,fontFamily:FONTE_TITULO,fontSize:'min(32px, 8.4vw)',fontWeight:700,lineHeight:1,color:'#fff'}}>Lançamentos</h1>
        </div>
        {(() => {
          const m = tabPrincipal === 'cartao' ? cartaoMes : mes
          const a = tabPrincipal === 'cartao' ? cartaoAno : ano
          const ir = (d: number) => {
            const n = m + d
            const nm = (n + 12) % 12, na = a + (n < 0 ? -1 : n > 11 ? 1 : 0)
            if (tabPrincipal === 'cartao') onCartaoMesSelect(nm, na)
            else onMesSelect(nm, na)
          }
          return (
            <div style={{display:'flex',alignItems:'center',gap:4,flexShrink:0}}>
              <button onClick={() => ir(-1)} aria-label="Mês anterior" style={SETA_OLHO}>‹</button>
              <span style={{minWidth:46,textAlign:'center',color:'#fff',lineHeight:1.15}}>
                <span style={{display:'block',fontSize:17,fontWeight:800}}>{NOMES_MESES[m].slice(0,3)}</span>
                <span style={{display:'block',fontSize:12,fontWeight:600,color:'rgba(255,255,255,.75)',whiteSpace:'nowrap'}}>
                  {a}
                </span>
              </span>
              <button onClick={() => ir(1)} aria-label="Próximo mês" style={SETA_OLHO}>›</button>
              <BotaoOlho tamanho={36} />
            </div>
          )
        })()}
      </div>
      {/* Tipo: controle segmentado. Ativo é pílula branca com texto marinho;
          inativo, branco a 85% sobre o azul (6,7:1 no #1e40af). */}
      <div role="tablist" style={{display:'flex',gap:4,padding:4,borderRadius:999,background:'rgba(255,255,255,.12)'}}>
        {([
          {v:'extrato'     as const, icon:'ti-building-bank', label:'Banco'},
          {v:'cartao'      as const, icon:'ti-credit-card', label:'Cartão'},
          {v:'dinheiro'    as const, icon:'ti-cash', label:'Dinheiro'},
        ]).map(({v,icon,label}) => {
          const ativo = tabPrincipal === v
          return (
            <button key={v} role="tab" aria-selected={ativo} onClick={() => {
              setTabPrincipal(v)
              setMobileDiaForm(null)
              if (v==='extrato') {
                const p = contasExtrato.find(c => c.preferida)
                setContaId((p ?? contasExtrato[0])?.id ?? '')
              }
            }} style={{
              flex:1,minWidth:0,display:'flex',alignItems:'center',justifyContent:'center',gap:5,
              padding:'0 6px',minHeight:40,borderRadius:999,cursor:'pointer',whiteSpace:'nowrap',
              border:'none',fontFamily:'inherit',fontSize:14,fontWeight:700,
              background:ativo?'#fff':'transparent',color:ativo?'#1e3a8a':'rgba(255,255,255,.85)',
              boxShadow:ativo?'0 2px 8px rgba(15,23,42,.18)':'none',
            }}>
              <i className={`ti ${icon}`} aria-hidden style={{fontSize:16}} />{label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
