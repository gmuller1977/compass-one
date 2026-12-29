import { fmt as fmtSempre } from '../mobile/estilo'
import { VALOR_OCULTO, valoresOcultos } from '../../utils/valoresOcultos'
import { mascaraCentavos, paraMascara } from '../../utils/moeda'
import React from 'react'
import type { Conta, Categoria } from '../../context/AppContext'
import { iconeCategoria, buscarCategoria } from '../../utils/categoriaIcone'
import {
  COR, NOMES_MESES, fmt, parseBRL, parseDateFatura, diaSemana, dataCompraPadrao, placeholderDataCompra,
  compararNaFatura, diaSemanaLongo,
  type TipoLanc, type Lancamento, type DadosMes,
  parseValor,
  REALCE_ERRO,
} from './FcShared'
import { CalendarioMes } from '../CalendarioMes'
import { lancLabelComGrupo } from './fcRotulo'
import { IconeRedondo } from '../mobile/ui'
import { M, FONTE_TITULO, FONTE_SITE } from '../mobile/estilo'
import { IconeCat } from '../IconeCat'
import { BolinhaConferido, DesmarcarConferidas } from './FcConferir'
import { BotaoMais } from '../novoLancamentoExtrato/NleExtratoMobile'
import { mesDaFaturaDaCompra } from '../../utils/lancamentoRapido'
import { textoQtdCompras, estaConferido, type LadoCompass, type LadoBanco } from '../../utils/conferirFatura'
import { avisoFixaSemDia } from '../../utils/fixaNoCartao'
import { useToast } from '../Toast'
import { BlocoProgramadas, EtiquetaTipo } from './FcProgramadas'

/** As duas caixas lado a lado do topo da fatura: o translúcido da caixa do
 *  saldo final da Início. Branco 9,5 · rótulo a 75% 6,1 · #86efac 7,0 no
 *  #26408f (o extremo claro do --cx-azul). */
const CAIXA_LADO: React.CSSProperties = {
  containerType: 'inline-size', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2,
  minWidth: 0, padding: '10px 12px', borderRadius: 16, border: '1px solid rgba(255,255,255,.16)',
  background: 'rgba(255,255,255,.12)', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer',
}
const ROTULO_LADO: React.CSSProperties = { fontSize: 13, color: 'rgba(255,255,255,.75)', whiteSpace: 'nowrap',
  overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }
const VALOR_LADO: React.CSSProperties = { fontSize: 'min(22px, 12.5cqi)', fontWeight: 800, color: '#fff',
  letterSpacing: '-.02em', lineHeight: 1.2, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }
const LINHA_LADO: React.CSSProperties = { fontSize: 12, color: 'rgba(255,255,255,.75)', lineHeight: 1.3, marginTop: 2 }
/** "Manual" / "Conferido" em amarelo (18/11/2026, pedido do Guilherme):
 *  #fde047 dá 6,6 no azul. */
const SELO_LADO: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: '#fde047', lineHeight: 1.3, marginTop: 2 }
/** O que o toque faz, como a pílula do card do computador. */
const PILULA_LADO: React.CSSProperties = { marginTop: 6, whiteSpace: 'nowrap', color: '#fff',
  background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.45)',
  borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 700 }

const rotuloForm: React.CSSProperties = { fontSize:13, fontWeight:600, color:COR.textoSuave, marginBottom:6, display:'block' }

type Props = {
  // Card list
  contasCartao: Conta[]
  contaId: string
  setContaId: (id: string) => void

  // Month navigation
  mes: number
  setMes: React.Dispatch<React.SetStateAction<number>>
  ano: number
  setAno: React.Dispatch<React.SetStateAction<number>>
  anoHoje: number
  diaHoje: number

  // View toggle
  mobileView: 'extrato' | 'form'
  setMobileView: React.Dispatch<React.SetStateAction<'extrato' | 'form'>>

  // Fechamento/Vencimento inline editors
  editandoFechamento: boolean
  setEditandoFechamento: React.Dispatch<React.SetStateAction<boolean>>
  editandoVencimento: boolean
  setEditandoVencimento: React.Dispatch<React.SetStateAction<boolean>>
  editFechVal: number
  setEditFechVal: React.Dispatch<React.SetStateAction<number>>
  editVencVal: number
  setEditVencVal: React.Dispatch<React.SetStateAction<number>>

  // Form fields
  fTipo: TipoLanc
  setFTipo: React.Dispatch<React.SetStateAction<TipoLanc>>
  fCat: string
  setFCat: React.Dispatch<React.SetStateAction<string>>
  fDesc: string
  setFDesc: React.Dispatch<React.SetStateAction<string>>
  fVariante: string
  setFVariante: React.Dispatch<React.SetStateAction<string>>
  fValor: string
  setFValor: React.Dispatch<React.SetStateAction<string>>
  fParcelas: string
  setFParcelas: React.Dispatch<React.SetStateAction<string>>
  fDataCompra: string
  setFDataCompra: React.Dispatch<React.SetStateAction<string>>
  editandoId: string | null
  avisoParcelas?: string
  editandoDiaOriginal: number | null
  diaSel: number
  setDiaSel: React.Dispatch<React.SetStateAction<number>>

  // Computed card/month data
  diaFechamento: number
  diaVencimento: number
  diaFechamentoBase: number
  /** O fechamento que vale para uma compra de HOJE (ajuste do mês incluído). */
  fechamentoDeHoje?: number
  diaVencimentoBase: number
  mesDados: DadosMes
  totalDias: number
  /** Fixas programadas (data depois de hoje), fora da lista e do total. */
  programadas: { dia: number; l: Lancamento }[]
  purchaseMes: number
  purchaseAno: number
  faturaStatus: 'paga' | 'fechada' | 'aberta'
  totalPrevisto: number
  grandTotalFaturas: number
  totalFatura: number
  mesVenc: number
  anoVenc: number

  // Categories
  categorias: Categoria[]
  categoriasCartao: Categoria[]

  // Refs
  dataCompraRef: React.RefObject<HTMLInputElement | null>
  categoriaSelectRef: React.RefObject<HTMLSelectElement | null>
  onNovaCategoria: () => void
  valorInputRef: React.RefObject<HTMLInputElement | null>
  parcelasBtnRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>

  // Handlers
  resetarParaNovo: (dia: number) => void
  editarLancamento: (dia: number, l: Lancamento) => void
  excluir: (dia: number, id: string) => void
  updateMes: (fn: (prev: DadosMes) => DadosMes) => void
  /** Bolinha de conferida: vale para todas as parcelas da compra (utils/serieDeParcelas). */
  alternarConferida: (l: Lancamento) => void
  /** "Desmarcar todas" as bolinhas da fatura (FcConferir). */
  conferirDoZero: { conferidas: number; onDesmarcar: () => void; onDesfazer: (() => void) | null }
  lancar: () => void
  diaDefaultPara: (mes: number, ano: number) => number

  // Valor da fatura no app do banco × o lançado (o 5º card do computador)
  lado: { compass: LadoCompass; banco: LadoBanco }
  abrirFatura: () => void
  /** Só o formulário, sem a lista: a edição aberta pelo Radar (EditarLancamentoDialog). */
  soFormulario?: boolean
}

export default function FcMobileView({
  contasCartao, contaId, setContaId,
  mes, ano, anoHoje, diaHoje,
  mobileView, setMobileView,
  editandoFechamento, setEditandoFechamento,
  editandoVencimento, setEditandoVencimento,
  editFechVal, setEditFechVal,
  editVencVal, setEditVencVal,
  fTipo, setFTipo, fCat, setFCat, fDesc, setFDesc, fVariante, setFVariante,
  fValor, setFValor, fParcelas, setFParcelas,
  fDataCompra, setFDataCompra,
  editandoId, editandoDiaOriginal, avisoParcelas,
  diaSel, setDiaSel,
  diaFechamento, diaVencimento, diaFechamentoBase, diaVencimentoBase, fechamentoDeHoje,
  mesDados, totalDias, programadas, purchaseMes, purchaseAno,
  faturaStatus, totalPrevisto, grandTotalFaturas, totalFatura,
  mesVenc, anoVenc,
  categorias, categoriasCartao,
  dataCompraRef, categoriaSelectRef, valorInputRef, parcelasBtnRefs, onNovaCategoria,
  resetarParaNovo, editarLancamento, excluir, updateMes, alternarConferida, conferirDoZero, lancar, diaDefaultPara,
  lado, abrirFatura, soFormulario,
}: Props) {
  const { toast } = useToast()
  // Fixa lançada sozinha sem dia cadastrado: avisa ao conferir (utils/fixaNoCartao).
  const conferir = (l: Lancamento) => {
    const marcando = !estaConferido(mesDados, l.id)
    alternarConferida(l)
    const aviso = marcando ? avisoFixaSemDia(l, categorias) : null
    if (aviso) toast(aviso, 'info')
  }
  // Texto que nao e um valor: parseValor devolve null. O salvamento ja
  // bloqueava (valor <= 0), mas em silencio — o botao simplesmente nao fazia
  // nada. O realce diz ao usuario por que.
  const valorRuim = parseValor(fValor) === null
  const [calAberto, setCalAberto] = React.useState(false)

  const disponivel = totalPrevisto - grandTotalFaturas
  const contaAtual = contasCartao.find(c => c.id === contaId)

  const chipAzul = (ativo: boolean) => ({ display:'flex', alignItems:'center', gap:6, minHeight:38, padding:'0 14px',
    borderRadius:999, border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:14, fontWeight:700,
    whiteSpace:'nowrap' as const, flexShrink:0,
    background: ativo ? '#fff' : 'rgba(255,255,255,.14)', color: ativo ? '#1e3a8a' : '#fff' })

  const formulario = (
        <div style={{paddingBottom:soFormulario?0:120}}>
          {/* Back bar */}
          {!soFormulario && <div style={{background:COR.branco,margin:'12px 16px 0',padding:'8px 12px',borderRadius:M.raio,boxShadow:M.sombra,
            display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
            <button onClick={() => { resetarParaNovo(diaSel); setMobileView('extrato') }}
              style={{border:'none',background:'#eff6ff',color:COR.azul,minHeight:40,borderRadius:999,
                fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:'inherit',padding:'0 14px'}}>
              ‹ Voltar
            </button>
            <span style={{fontSize:17,fontWeight:800,color:COR.texto}}>
              {editandoId ? 'Editar compra' : 'Nova compra'}
            </span>
          </div>}

          <div style={{margin:soFormulario?0:'12px 16px 0',padding:soFormulario?'16px 16px calc(20px + env(safe-area-inset-bottom))':'18px 16px',background:COR.branco,borderRadius:M.raio,boxShadow:soFormulario?undefined:M.sombra,display:'flex',flexDirection:'column'}}>

            {/* Toggle Compra / Estorno */}
            <div style={{display:'flex',background:'#f1f5f9',borderRadius:999,
              padding:4,gap:4,marginBottom:16}}>
              {(['entrada','saida'] as const).map(t => {
                const ativo = fTipo === t
                const isCompra = t === 'entrada'
                return (
                  <button key={t} onClick={() => setFTipo(t)} style={{
                    flex:1,padding:10,minHeight:44,border:'none',borderRadius:999,cursor:'pointer',
                    fontSize:15,fontWeight:700,fontFamily:'inherit',
                    display:'flex',alignItems:'center',justifyContent:'center',gap:5,
                    background: ativo ? '#fff' : 'transparent',
                    color: ativo ? (isCompra ? '#b91c1c' : '#15803d') : '#475569',
                    boxShadow: ativo ? (isCompra ? '0 2px 8px rgba(220,38,38,.12)' : '0 2px 8px rgba(22,163,74,.12)') : 'none',
                  }}>
                    {isCompra ? '↓ Compra' : '↑ Estorno'}
                  </button>
                )
              })}
            </div>

            {/* Data da compra */}
            {(() => {
              const parsed = parseDateFatura(fDataCompra, purchaseMes, purchaseAno)
              // Vazio: hoje, a mesma data que a compra grava (dataCompraPadrao).
              const disp = parsed ?? (editandoId ? { dia: diaSel, mes: purchaseMes, ano: purchaseAno } : dataCompraPadrao())
              const dispDia = disp.dia
              const dispMes = disp.mes
              const dispAno = disp.ano
              const label = `${dispDia} de ${NOMES_MESES[dispMes]}${dispAno !== purchaseAno ? ' '+dispAno : ''} · ${diaSemana(dispDia,dispMes,dispAno)}`
              return (
                <div style={{marginBottom:14}}>
                  <label style={rotuloForm}>
                    Data da compra
                  </label>
                  <div style={{display:'flex',gap:8,position:'relative'}}>
                  <input ref={dataCompraRef} type="text" value={fDataCompra}
                    onChange={e => setFDataCompra(e.target.value)}
                    onBlur={() => {
                      const p = parseDateFatura(fDataCompra, purchaseMes, purchaseAno)
                      if (p) {
                        setDiaSel(p.dia)
                        const acStr = p.ano !== purchaseAno ? `/${p.ano}` : ''
                        setFDataCompra(`${String(p.dia).padStart(2,'0')}/${String(p.mes+1).padStart(2,'0')}${acStr}`)
                      }
                    }}
                    placeholder={placeholderDataCompra(purchaseAno)}
                    style={{flex:1,minWidth:0,border:`1.5px solid ${COR.borda}`,borderRadius:12,
                      padding:'12px 14px',fontSize:16,minHeight:48,outline:'none',background:'#fff',
                      fontFamily:'inherit',color:COR.texto,boxSizing:'border-box' as const}}
                    onKeyDown={e => { if (e.key==='Enter') (e.target as HTMLInputElement).blur() }}/>
                  <button type="button" onClick={() => setCalAberto(v => !v)} aria-label="Escolher no calendário"
                    style={{flex:'0 0 48px',minHeight:48,border:`1.5px solid ${COR.borda}`,borderRadius:12,
                      background: calAberto ? '#eff6ff' : '#fff',color:COR.azul,cursor:'pointer',fontSize:20}}>
                    <i className="ti ti-calendar" aria-hidden />
                  </button>
                  {calAberto && (
                    <CalendarioMes grande selecionada={disp} onFechar={() => setCalAberto(false)}
                      onEscolher={d => {
                        setDiaSel(d.dia)
                        setFDataCompra(`${String(d.dia).padStart(2,'0')}/${String(d.mes+1).padStart(2,'0')}${d.ano !== purchaseAno ? '/'+d.ano : ''}`)
                      }} />
                  )}
                  </div>
                  <div style={{fontSize:13,color:COR.azul,fontWeight:600,marginTop:6}}><i className="ti ti-calendar" aria-hidden style={{verticalAlign:-2}} /> {label}</div>
                </div>
              )
            })()}

            {/* Categoria */}
            <div style={{marginBottom:14}}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ ...rotuloForm, marginBottom: 0 }}>Categoria</label>
                <button type="button" onClick={onNovaCategoria} style={{
                  border: 'none', background: '#eff6ff', borderRadius: 999, padding: '6px 12px', cursor: 'pointer',
                  fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: COR.azul,
                }}>+ Nova</button>
              </div>
              <select ref={categoriaSelectRef} value={fCat} onChange={e => { setFCat(e.target.value); setFVariante('') }}
                style={{width:'100%',border:`1.5px solid ${COR.borda}`,borderRadius:12,
                  padding:'12px 14px',fontSize:16,minHeight:48,outline:'none',background:'#fff',
                  fontFamily:'inherit',color:COR.texto,
                  appearance:'none' as const,cursor:'pointer',
                  backgroundImage:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%2394a3b8' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E\")",
                  backgroundRepeat:'no-repeat',backgroundPosition:'calc(100% - 14px) center'}}>
                <option value="">Selecione...</option>
                {(() => {
                  // Uma linha por nome, agrupada, como no computador e no banco:
                  // a variante se escolhe no campo de baixo.
                  const vistos = new Set<string>()
                  const grupos = new Map<string, typeof categoriasCartao>()
                  for (const c of categoriasCartao) {
                    const k = c.nome.trim().toLowerCase()
                    if (vistos.has(k)) continue
                    vistos.add(k)
                    const g = c.grupo ?? ''
                    if (!grupos.has(g)) grupos.set(g, [])
                    grupos.get(g)!.push(c)
                  }
                  return Array.from(grupos.entries())
                    .sort(([a], [b]) => a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'pt-BR'))
                    .map(([grupo, cats]) => grupo
                      ? <optgroup key={grupo} label={grupo}>{cats.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}</optgroup>
                      : cats.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>))
                })()}
              </select>
            </div>

            {/* Variante */}
            {(() => {
              const norm = fCat.trim().toLowerCase()
              const subDescs = fCat ? categoriasCartao.filter(c => c.nome.trim().toLowerCase() === norm && c.descricao?.trim()).map(c => c.descricao!.trim()) : []
              return subDescs.length > 0 ? (
                <div style={{marginBottom:14}}>
                  <label style={rotuloForm}>Variante</label>
                  <select value={fVariante} onChange={e => setFVariante(e.target.value)}
                    style={{width:'100%',border:`1.5px solid ${COR.borda}`,borderRadius:12,
                      padding:'12px 14px',fontSize:16,minHeight:48,outline:'none',background:'#fff',
                      fontFamily:'inherit',color:COR.texto,
                      appearance:'none' as const,cursor:'pointer',
                      backgroundImage:"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%2394a3b8' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14 2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E\")",
                      backgroundRepeat:'no-repeat',backgroundPosition:'calc(100% - 14px) center'}}>
                    <option value="">Selecione a variante...</option>
                    {subDescs.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              ) : null
            })()}

            {/* Valor da parcela */}
            <div style={{marginBottom:14}}>
              <label style={rotuloForm}>Valor da parcela</label>
              <input inputMode="numeric" ref={valorInputRef} value={fValor}
                onChange={e => setFValor(mascaraCentavos(e.target.value))}
                onFocus={() => setFValor(v => paraMascara(v))}
                placeholder="R$ 0,00"
                style={{width:'100%',border:`2px solid ${COR.azul}`,borderRadius:12,
                  padding:'12px 14px',fontSize:22,fontWeight:800,color:COR.azul,
                  background:'#eff6ff',outline:'none',fontFamily:'inherit',
                  textAlign:'center' as const,letterSpacing:-.4,
                  boxSizing:'border-box' as const,...(valorRuim?REALCE_ERRO:{})}}
                onKeyDown={e => e.key==='Enter' && lancar()}/>
              {avisoParcelas && (
            <div style={{fontSize:13,color:'#475569',marginTop:6}}>{avisoParcelas}</div>
          )}
            </div>

            {/* Parcelas */}
            <div style={{marginBottom:14}}>
              <label style={rotuloForm}>Parcelas</label>
              <div style={{display:'flex',flexWrap:'wrap' as const,gap:7}}>
                {[1,2,3,4,5,6,7,8,9,10,11,12].map((n, i) => {
                  const parcelasAtual = Math.max(1, parseInt(fParcelas) || 1)
                  const ativo = parcelasAtual === n
                  return (
                    <button key={n} ref={el => { parcelasBtnRefs.current[i] = el }}
                      tabIndex={ativo ? 0 : -1} onClick={() => setFParcelas(String(n))}
                      onKeyDown={e => {
                        if (e.key==='ArrowRight'||e.key==='ArrowDown') { e.preventDefault(); if (n<12) { setFParcelas(String(n+1)); parcelasBtnRefs.current[i+1]?.focus() } }
                        else if (e.key==='ArrowLeft'||e.key==='ArrowUp') { e.preventDefault(); if (n>1) { setFParcelas(String(n-1)); parcelasBtnRefs.current[i-1]?.focus() } }
                        else if (e.key==='Enter') { e.preventDefault(); lancar() }
                      }}
                      style={{width:52,height:44,borderRadius:12,
                        border:`1.5px solid ${ativo ? COR.azul : COR.borda}`,
                        background: ativo ? '#eff6ff' : '#fff',
                        fontSize:14,fontWeight:700,
                        color: ativo ? COR.azul : COR.textoSuave,
                        cursor:'pointer',fontFamily:'inherit',
                        display:'flex',alignItems:'center',justifyContent:'center',
                        boxShadow: ativo ? '0 0 0 2px rgba(26,86,219,.15)' : 'none'}}>
                      {n}x
                    </button>
                  )
                })}
              </div>
              {parseInt(fParcelas) > 1 && parseBRL(fValor) > 0 && (
                <div style={{background:'#f0fdf4',border:'1px solid #bbf7d0',
                  borderRadius:10,padding:'10px 14px',marginTop:8,
                  display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <span style={{fontSize:13,color:COR.textoSuave}}>Total da compra</span>
                  <span style={{fontSize:14,fontWeight:800,color:'#16a34a'}}>
                    {fmtSempre(parseBRL(fValor) * Math.max(1, parseInt(fParcelas)||1))} · {fParcelas||'1'}x
                  </span>
                </div>
              )}
            </div>

            {/* Descrição */}
            <div style={{marginBottom:14}}>
              <label style={rotuloForm}>
                Descrição{' '}
                <span style={{fontWeight:400}}>
                  (opcional)
                </span>
              </label>
              <input value={fDesc} onChange={e => setFDesc(e.target.value)}
                placeholder="Ex: Mercado Extra, Farmácia..."
                style={{width:'100%',border:`1.5px solid ${COR.borda}`,borderRadius:12,
                  padding:'12px 14px',fontSize:16,minHeight:48,outline:'none',background:'#fff',
                  fontFamily:'inherit',color:COR.texto,boxSizing:'border-box' as const}}
                onKeyDown={e => e.key==='Enter' && lancar()}/>
            </div>

            {/* Botões */}
            <div style={{display:'flex',gap:8,marginTop:4}}>
              {editandoId && (
                <button onClick={() => {
                  if (!editandoId) return
                  const diaAlvo = editandoDiaOriginal ?? diaSel
                  excluir(diaAlvo, editandoId)
                }} style={{
                  flex:1,padding:'13px 0',border:`1.5px solid ${COR.borda}`,
                  borderRadius:999,cursor:'pointer',fontSize:15,fontWeight:700,
                  background:COR.branco,color:COR.vermelho,fontFamily:'inherit'}}>
                  Excluir
                </button>
              )}
              <button onClick={() => {
                const valid = !!fCat && parseBRL(fValor) > 0
                lancar()
                if (valid) setMobileView('extrato')
              }} style={{
                flex:2,padding:15,border:'none',borderRadius:999,
                background:`linear-gradient(135deg,${COR.azul},${COR.azulMedio})`,
                color:'#fff',fontSize:16,fontWeight:800,cursor:'pointer',fontFamily:'inherit',
                boxShadow:'0 4px 16px rgba(26,86,219,.3)'}}>
                {editandoId ? '✓ Salvar alterações' : '✓ Salvar lançamento'}
              </button>
            </div>
          </div>
        </div>
      )

  if (soFormulario) return formulario

  return (
    <div style={{flex:'none',display:'flex',flexDirection:'column'}}>

      {/* TOPO AZUL — continua o cabeçalho de Lançamentos: cartões em
          pílulas, o mês da fatura e o total dela em destaque. */}
      <div style={{position:'relative',fontFamily:FONTE_SITE,
        padding:'12px 16px 16px',flexShrink:0}}>
        {contasCartao.length > 1 && (
          <div style={{display:'flex',gap:8,overflowX:'auto',scrollbarWidth:'none' as const,marginBottom:12}}>
            {contasCartao.map(c => (
              <button key={c.id} onClick={() => { setContaId(c.id); resetarParaNovo(diaDefaultPara(mes,ano)) }}
                style={chipAzul(c.id === contaId)}>
                <IconeCat icone={c.icone} />{c.banco}{c.apelido ? ` ${c.apelido}` : ''}
              </button>
            ))}
          </div>
        )}
        {/* O mês da fatura anda pelas setas ao lado do título "Lançamentos".
            O status fica ao lado do mês da fatura; o vencimento já está no
            botão "Vence dia N" logo abaixo (31/10/2026, pedido do Guilherme).
            Sobre o azul: #fde047 6,6 · branco 9,5 · #86efac 7,0. */}
        <div style={{fontSize:15,color:'rgba(255,255,255,.75)'}}>
          Fatura de {NOMES_MESES[mes]}{ano !== anoHoje ? ` ${ano}` : ''} · <b style={{color:
            faturaStatus === 'paga' ? '#86efac' : faturaStatus === 'fechada' ? '#fff' : '#fde047'}}>
            {faturaStatus === 'paga' ? 'Paga' : faturaStatus === 'fechada' ? 'Fechada' : 'Aberta'}</b>
        </div>

        {/* O lançado no Compass e a fatura do banco LADO A LADO (31/10/2026,
            pedido do Guilherme), no desenho das caixas do saldo final da
            Início. Embaixo de cada um: o andamento das bolinhas e a diferença
            com o banco. Tocar no banco abre a janela do valor da fatura. As
            letras encolhem pela largura (cqi): cabe R$ 999.999,99 em 375px. */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
          <div style={{...CAIXA_LADO,cursor:'default'}}>
            <span style={ROTULO_LADO}>Lançado no Compass</span>
            <span style={VALOR_LADO}>{fmt(totalFatura)}</span>
            <span style={LINHA_LADO}>
              {lado.compass.estado === 'sem-compras' ? 'nenhuma compra'
                : lado.banco.estado === 'comparado' && lado.compass.estado === 'falta-conferir'
                  ? <>falta conferir<br /><b style={{color:'#fff',whiteSpace:'nowrap'}}>{fmt(lado.compass.falta)}</b></>
                : `total das compras no cartão ${contaAtual?.banco ?? ''}`}
            </span>
          </div>
          {/* Sem o valor do banco, a caixa da direita SOMA as compras com
              bolinha (02/11/2026, Guilherme: "os conferidos já iriam somar e
              mostrar se falta algo"). O valor do banco é pedido no fim. */}
          <button onClick={abrirFatura} aria-label={lado.banco.estado === 'nao-informada' ? 'Informar a fatura' : 'Alterar o valor da fatura'} style={CAIXA_LADO}>
            {lado.banco.estado === 'nao-informada' ? <>
              <span style={ROTULO_LADO}>Fatura no {contaAtual?.banco ?? 'banco'}</span>
              <span style={VALOR_LADO}>{fmt(lado.compass.estado === 'falta-conferir' ? lado.compass.conferido
                : lado.compass.estado === 'tudo-conferido' ? totalFatura : 0)}</span>
              <span style={SELO_LADO}>Conferido</span>
              <span style={LINHA_LADO}>
                {lado.compass.estado === 'tudo-conferido' ? <b style={{color:'#86efac'}}>✓ igual ao Compass</b>
                  : lado.compass.estado === 'falta-conferir' ? <>diferença de<br /><b style={{color:'#fff',whiteSpace:'nowrap'}}>{fmt(lado.compass.falta)}</b></>
                  : 'marque as bolinhas'}
              </span>
              <span style={PILULA_LADO}>✎ Informar fatura</span>
            </> : <>
              <span style={ROTULO_LADO}>Fatura no {contaAtual?.banco ?? 'banco'}</span>
              <span style={VALOR_LADO}>{valoresOcultos() ? VALOR_OCULTO : mesDados.faturaAtual}</span>
              <span style={SELO_LADO}>Manual</span>
              <span style={LINHA_LADO}>
                {lado.banco.estado === 'comparado' && lado.banco.igual ? <b style={{color:'#86efac'}}>✓ igual ao Compass</b>
                  : lado.banco.estado === 'comparado' ? <>diferença de<br /><b style={{color:'#fff',whiteSpace:'nowrap'}}>{fmt(Math.abs(lado.banco.diferenca))}</b></> : null}
              </span>
              <span style={PILULA_LADO}>✎ Alterar valor</span>
            </>}
          </button>
        </div>

        {/* Fechamento e vencimento do mês — tocar abre o ajuste, como antes. */}
        <div style={{display:'flex',gap:8,marginTop:14}}>
          <button onClick={() => {
              if (editandoFechamento) { setEditandoFechamento(false); return }
              setEditFechVal(diaFechamento)
              setEditandoFechamento(true); setEditandoVencimento(false)
            }} style={chipAzul(editandoFechamento)}>
            <i className="ti ti-scissors" aria-hidden style={{fontSize:16}} />Fecha dia {diaFechamento}{mesDados.fechamentoOverride ? ' *' : ''}
          </button>
          <button onClick={() => {
              if (editandoVencimento) { setEditandoVencimento(false); return }
              setEditVencVal(diaVencimento)
              setEditandoVencimento(true); setEditandoFechamento(false)
            }} style={chipAzul(editandoVencimento)}>
            <i className="ti ti-calendar-due" aria-hidden style={{fontSize:16}} />Vence dia {diaVencimento}{mesDados.vencimentoOverride ? ' *' : ''}
          </button>
        </div>
      </div>

      {(editandoFechamento || editandoVencimento) && (
      <div style={{margin:'12px 16px 0',borderRadius:M.raio,overflow:'hidden',boxShadow:M.sombra,background:COR.branco}}>
        {/* Painel expandido — Fechamento */}
        {editandoFechamento && (
          <div style={{padding:'12px 14px 14px',borderTop:`1px solid ${COR.azul}22`,
            background:'#f0f7ff'}}>
            <div style={{fontSize:13,color:'#64748b',marginBottom:10,
              display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:700,color:COR.azul}}>Dia de fechamento — {NOMES_MESES[purchaseMes]}</span>
              <span style={{fontSize:12,color:COR.textoSuave}}>padrão: dia {diaFechamentoBase}</span>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <button onClick={() => setEditFechVal(v => Math.max(1,v-1))}
                style={{width:44,height:44,borderRadius:12,border:`1.5px solid ${COR.azul}55`,
                  background:'#fff',fontSize:22,fontWeight:700,color:COR.azul,
                  cursor:'pointer',fontFamily:'inherit',display:'flex',
                  alignItems:'center',justifyContent:'center'}}>−</button>
              <input inputMode="numeric" type="number" min={1} max={31} value={editFechVal}
                onChange={e => setEditFechVal(Math.min(31,Math.max(1,parseInt(e.target.value)||1)))}
                style={{flex:1,textAlign:'center' as const,fontSize:28,fontWeight:800,
                  color:COR.azul,border:`2px solid ${COR.azul}`,borderRadius:12,
                  padding:'8px 0',background:'#fff',outline:'none',fontFamily:'inherit'}}/>
              <button onClick={() => setEditFechVal(v => Math.min(31,v+1))}
                style={{width:44,height:44,borderRadius:12,border:`1.5px solid ${COR.azul}55`,
                  background:'#fff',fontSize:22,fontWeight:700,color:COR.azul,
                  cursor:'pointer',fontFamily:'inherit',display:'flex',
                  alignItems:'center',justifyContent:'center'}}>+</button>
            </div>
            <div style={{display:'flex',gap:8,marginTop:10}}>
              <button onClick={() => setEditandoFechamento(false)}
                style={{flex:1,padding:'10px',border:`1.5px solid ${COR.borda}`,
                  borderRadius:10,background:COR.branco,color:COR.textoSuave,
                  fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                Cancelar
              </button>
              <button onClick={() => {
                  const v = Math.min(Math.max(editFechVal,1),31)
                  if (v !== diaFechamentoBase) updateMes(prev=>({...prev,fechamentoOverride:v}))
                  else updateMes(prev=>({...prev,fechamentoOverride:undefined}))
                  setEditandoFechamento(false)
                }}
                style={{flex:2,padding:'10px',border:'none',borderRadius:10,
                  background:`linear-gradient(135deg,${COR.azul},${COR.azulMedio})`,
                  color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                ✓ Confirmar dia {editFechVal}
              </button>
            </div>
          </div>
        )}

        {/* Painel expandido — Vencimento */}
        {editandoVencimento && (
          <div style={{padding:'12px 14px 14px',borderTop:`1px solid ${COR.vermelho}22`,
            background:'#fff5f5'}}>
            <div style={{fontSize:13,color:'#64748b',marginBottom:10,
              display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:700,color:COR.vermelho}}>Dia de vencimento — {NOMES_MESES[mesVenc]}{anoVenc !== anoHoje ? ` ${anoVenc}` : ''}</span>
              <span style={{fontSize:12,color:COR.textoSuave}}>padrão: dia {diaVencimentoBase}</span>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <button onClick={() => setEditVencVal(v => Math.max(1,v-1))}
                style={{width:44,height:44,borderRadius:12,border:`1.5px solid ${COR.vermelho}55`,
                  background:'#fff',fontSize:22,fontWeight:700,color:COR.vermelho,
                  cursor:'pointer',fontFamily:'inherit',display:'flex',
                  alignItems:'center',justifyContent:'center'}}>−</button>
              <input inputMode="numeric" type="number" min={1} max={31} value={editVencVal}
                onChange={e => setEditVencVal(Math.min(31,Math.max(1,parseInt(e.target.value)||1)))}
                style={{flex:1,textAlign:'center' as const,fontSize:28,fontWeight:800,
                  color:COR.vermelho,border:`2px solid ${COR.vermelho}`,borderRadius:12,
                  padding:'8px 0',background:'#fff',outline:'none',fontFamily:'inherit'}}/>
              <button onClick={() => setEditVencVal(v => Math.min(31,v+1))}
                style={{width:44,height:44,borderRadius:12,border:`1.5px solid ${COR.vermelho}55`,
                  background:'#fff',fontSize:22,fontWeight:700,color:COR.vermelho,
                  cursor:'pointer',fontFamily:'inherit',display:'flex',
                  alignItems:'center',justifyContent:'center'}}>+</button>
            </div>
            <div style={{display:'flex',gap:8,marginTop:10}}>
              <button onClick={() => setEditandoVencimento(false)}
                style={{flex:1,padding:'10px',border:`1.5px solid ${COR.borda}`,
                  borderRadius:10,background:COR.branco,color:COR.textoSuave,
                  fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                Cancelar
              </button>
              <button onClick={() => {
                  const v = Math.min(Math.max(editVencVal,1),31)
                  if (v !== diaVencimentoBase) updateMes(prev=>({...prev,vencimentoOverride:v}))
                  else updateMes(prev=>({...prev,vencimentoOverride:undefined}))
                  setEditandoVencimento(false)
                }}
                style={{flex:2,padding:'10px',border:'none',borderRadius:10,
                  background:`linear-gradient(135deg,#dc2626,#ef4444)`,
                  color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                ✓ Confirmar dia {editVencVal}
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* RESUMO — o que o plano reservou para o cartão, o que as faturas
          já somam e o que sobra. Um cartão branco, três números. */}
      {mobileView === 'extrato' && (
      <div style={{margin:'12px 16px 0',padding:'14px 8px',background:COR.branco,borderRadius:M.raio,
        boxShadow:M.sombra,display:'flex'}}>
        {([
          [`Planejado para ${NOMES_MESES[mes].toLowerCase()}`, totalPrevisto, COR.texto],
          ['Faturas', grandTotalFaturas, '#b91c1c'],
          ['Disponível', disponivel, disponivel >= 0 ? '#15803d' : '#b91c1c'],
        ] as [string, number, string][]).map(([rot, v, cor], i) => (
          <div key={rot} style={{flex:1,minWidth:0,containerType:'inline-size',textAlign:'center',borderLeft:i?`1px solid ${COR.borda}`:'none',padding:'0 4px'}}>
            <div style={{fontSize:13,color:COR.textoSuave}}>{rot}</div>
            <div style={{fontSize:'min(15px, calc(100cqi / 7.6))',fontWeight:800,color:cor,fontVariantNumeric:'tabular-nums',marginTop:2,
              whiteSpace:'nowrap'}}>{fmt(v)}</div>
          </div>
        ))}
      </div>
      )}

      {/* FORM VIEW */}
      {mobileView === 'form' && formulario}

      {/* EXTRATO VIEW: lista única, a compra mais recente no topo */}
      {mobileView === 'extrato' && (
        <div style={{padding:'16px 16px 140px',display:'flex',flexDirection:'column',gap:16}}>
          {(conferirDoZero.conferidas > 0 || conferirDoZero.onDesfazer) && <DesmarcarConferidas {...conferirDoZero} />}
          <BlocoProgramadas programadas={programadas} categorias={categorias}
            onAbrir={(dia, l) => { editarLancamento(dia, l); setMobileView('form') }} onConferir={conferir} />
          {/* O botão grande "Nova compra" saiu (29/10/2026, pedido do Guilherme:
              "para ganhar espaço"). Lança-se pelo "+" de cada dia, em destaque,
              e HOJE aparece sempre na fatura que recebe a compra de hoje, mesmo
              sem compra, como no Banco. */}
          {(() => {
            const allItems: Array<{dia:number;dc:number;mc:number;ac:number;l:Lancamento}> = []
            for (let d = 1; d <= totalDias; d++) {
              for (const l of (mesDados.lancamentos[d] ?? [])) {
                const dc = l.diaCompra ?? d
                const mc = l.mesCompra ?? purchaseMes
                const ac = l.anoCompra ?? purchaseAno
                allItems.push({dia:d, dc, mc, ac, l})
              }
            }
            const hojeData = new Date()
            const hojeD = hojeData.getDate(), hojeM = hojeData.getMonth(), hojeA = hojeData.getFullYear()
            const faturaDeHoje = mesDaFaturaDaCompra({ diaFechamento: fechamentoDeHoje ?? diaFechamento }, hojeA, hojeM, hojeD)
            const hojeAqui = faturaDeHoje.mes === purchaseMes && faturaDeHoje.ano === purchaseAno
            // O "+" do dia abre a compra já com a data dele; o de hoje, vazio (= hoje).
            const novaNoDia = (dc: number, mc: number, ac: number) => {
              resetarParaNovo(diaHoje)
              if (!(dc === hojeD && mc === hojeM && ac === hojeA))
                setFDataCompra(`${String(dc).padStart(2,'0')}/${String(mc+1).padStart(2,'0')}${ac !== purchaseAno ? `/${ac}` : ''}`)
              setMobileView('form')
            }
            if (allItems.length === 0 && !hojeAqui) {
              return (
                <div style={{background:COR.branco,borderRadius:M.raio,boxShadow:M.sombra,padding:'14px 16px',
                  display:'flex',alignItems:'center',gap:12,color:COR.textoSuave,fontSize:M.corpo}}>
                  <span style={{flex:1}}>Nenhuma compra nesta fatura.</span>
                  <BotaoMais rotulo="Lançar compra" onClick={() => { resetarParaNovo(diaHoje); setMobileView('form') }} />
                </div>
              )
            }
            allItems.sort(compararNaFatura)
            // Agrupadas por dia da compra, como os dias do Banco (24/10/2026, pedido do Guilherme).
            const grupos: Array<{dc:number;mc:number;ac:number;itens:typeof allItems}> = []
            for (const it of allItems) {
              const g = grupos[grupos.length - 1]
              if (g && g.dc === it.dc && g.mc === it.mc && g.ac === it.ac) g.itens.push(it)
              else grupos.push({dc:it.dc, mc:it.mc, ac:it.ac, itens:[it]})
            }
            if (hojeAqui && !grupos.some(g => g.dc === hojeD && g.mc === hojeM && g.ac === hojeA))
              grupos.unshift({dc:hojeD, mc:hojeM, ac:hojeA, itens:[]})
            return (<>
            {grupos.map(g => {
              const totalDia = g.itens.reduce((a, {l}) => a + (l.tipo === 'entrada' ? l.valor : -l.valor), 0)
              const ehHoje = g.dc === hojeD && g.mc === hojeM && g.ac === hojeA
              return (
              <section key={`${g.ac}-${g.mc}-${g.dc}`}>
                <div style={{display:'flex',alignItems:'center',gap:8,padding:'0 4px 8px'}}>
                  <span style={{fontFamily:FONTE_TITULO,fontSize:21,fontWeight:700,color:'#fff',fontVariantNumeric:'tabular-nums'}}>
                    {String(g.dc).padStart(2,'0')}/{String(g.mc+1).padStart(2,'0')}{g.ac !== purchaseAno ? `/${g.ac}` : ''}
                  </span>
                  {/* Quebra a linha em vez de cortar ("domingo · 6 c…"), 28/11/2026. */}
                  <span style={{fontSize:M.corpo,fontWeight:500,color:'rgba(255,255,255,.8)',flex:1,minWidth:0,lineHeight:1.25}}>
                    {diaSemanaLongo(g.dc, g.mc, g.ac)}{g.itens.length > 0 ? ` · ${textoQtdCompras(g.itens.length)}` : ''}
                  </span>
                  {ehHoje && (
                    <span style={{fontSize:12,fontWeight:800,padding:'2px 9px',borderRadius:999,background:'#fff',color:'#0b2545'}}>Hoje</span>
                  )}
                  {g.itens.length > 0 && (
                  <span style={{fontSize:M.legenda,color:'rgba(255,255,255,.8)',whiteSpace:'nowrap' as const,fontVariantNumeric:'tabular-nums'}}>
                    total <b style={{color:'#fff'}}>{fmt(totalDia)}</b>
                  </span>
                  )}
                  <BotaoMais rotulo={`Lançar compra em ${g.dc}/${g.mc+1}`} onClick={() => novaNoDia(g.dc, g.mc, g.ac)} />
                </div>
              <div style={{background:COR.branco,borderRadius:M.raio,boxShadow:M.sombra,padding:'4px 16px',
                border: ehHoje ? '2px solid #1d4ed8' : '1px solid var(--cx-borda)'}}>
                {g.itens.length === 0 && (
                  <div style={{padding:'14px 0',fontSize:M.corpo,color:COR.textoSuave}}>Nenhuma compra hoje ainda.</div>
                )}
                {g.itens.map(({dia, l}, idx) => {
                  const catVisual = iconeCategoria(categorias, l.categoria)
                  const hasDesc = !!(l.descricao && l.descricao !== l.categoria)
                  // Título é a categoria ("Grupo · Nome · Variante"), como no
                  // computador e no banco; a descrição vai na linha de baixo.
                  const nomePrimario = lancLabelComGrupo(l, categorias)
                  // A data está no título do dia.
                  const legenda = [
                    l.parcelas && l.parcelas > 1 ? `${l.parcelaAtual} de ${l.parcelas}` : undefined,
                    hasDesc ? l.descricao : undefined,
                    buscarCategoria(categorias, l.categoria)?.ativa === false ? 'inativa' : undefined,
                  ].filter(Boolean).join(' · ')
                  return (
                    <div key={l.id}
                      onClick={() => { editarLancamento(dia, l); setMobileView('form') }}
                      style={{display:'flex',alignItems:'center',gap:12,padding:'10px 0',minHeight:56,cursor:'pointer',
                        borderTop: idx === 0 ? 'none' : '1px solid #eef2f8'}}>
                      <BolinhaConferido marcado={estaConferido(mesDados, l.id)} tamanho={28}
                        onToggle={() => conferir(l)} />
                      <IconeRedondo icone={catVisual.icone} cor={catVisual.cor} tamanho={40} />
                      {/* Nome e legenda inteiros, quebrando a linha (28/11/2026,
                          pedido do Guilherme: "Vest…", "4 de 1…"); o selo
                          Fixa/Variável desceu para baixo do valor. */}
                      {/* Valor ao lado do nome; sem espaço (R$ 999.999,99 em 360px),
                          ele desce para baixo do texto em vez de espremer o nome. */}
                      <div style={{flex:1,minWidth:0,display:'flex',flexWrap:'wrap',alignItems:'center',columnGap:12,rowGap:4}}>
                      <div style={{flex:'1 1 110px',minWidth:0}}>
                        <div style={{fontSize:M.corpo,fontWeight:600,color:COR.texto,lineHeight:1.25,
                          overflowWrap:'break-word' as const}}>
                          {nomePrimario}
                        </div>
                        {legenda && (
                        <div style={{fontSize:M.legenda,color:COR.textoSuave,marginTop:2,lineHeight:1.3,
                          overflowWrap:'break-word' as const}}>
                          {legenda}
                        </div>
                        )}
                      </div>
                      <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4,flexShrink:0,marginLeft:'auto'}}>
                        {/* Na fatura, 'entrada' é COMPRA (dívida) e 'saida' é estorno. */}
                        <div style={{fontSize:M.corpo,fontWeight:700,whiteSpace:'nowrap' as const,
                          fontVariantNumeric:'tabular-nums',color:l.tipo==='entrada'?'#b91c1c':'#15803d'}}>
                          {l.tipo==='entrada'?'−':'+'}{fmt(l.valor)}
                        </div>
                        <EtiquetaTipo l={l} categorias={categorias} />
                      </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              </section>
              )
            })}
            </>)
          })()}
        </div>
      )}

    </div>
  )
}
