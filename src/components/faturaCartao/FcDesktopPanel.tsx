import { fmt as fmtSempre } from '../mobile/estilo'
import React from 'react'
import { segurarTabSeVazio } from '../../utils/campoObrigatorio'
import type { Categoria } from '../../context/AppContext'
import {
  COR, NOMES_MESES, parseBRL, parseDateFatura, diaSemana, dataCompraPadrao, placeholderDataCompra,
  realcarFoco, removerRealce,
  type TipoLanc, type DadosMes,
  parseValor,
  REALCE_ERRO,
} from './FcShared'
import { CalendarioMes } from '../CalendarioMes'

type Props = {
  editandoId: string | null
  /** Editando uma parcela que não é a última: o valor novo segue para as seguintes. */
  avisoParcelas?: string

  // Fechamento/Vencimento inline editors
  editandoFechamento: boolean
  setEditandoFechamento: React.Dispatch<React.SetStateAction<boolean>>
  editandoVencimento: boolean
  setEditandoVencimento: React.Dispatch<React.SetStateAction<boolean>>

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

  // Card/month data
  diaFechamento: number
  diaVencimento: number
  diaFechamentoBase: number
  diaVencimentoBase: number
  mesDados: DadosMes
  purchaseMes: number
  purchaseAno: number
  diaSel: number
  setDiaSel: React.Dispatch<React.SetStateAction<number>>
  mesVenc: number
  anoVenc: number

  // Categories
  categoriasCartao: Categoria[]

  // Refs
  dataCompraRef: React.RefObject<HTMLInputElement | null>
  categoriaSelectRef: React.RefObject<HTMLSelectElement | null>
  onNovaCategoria: () => void
  valorInputRef: React.RefObject<HTMLInputElement | null>
  parcelasBtnRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>

  /** Dentro de uma janela (edição aberta pelo Radar): sem cabeçalho nem datas da fatura. */
  janela?: boolean

  // Handlers
  resetarParaNovo: (dia: number) => void
  excluirAtual: () => void
  lancar: () => void
  updateMes: (fn: (prev: DadosMes) => DadosMes) => void
}

export default function FcDesktopPanel({
  janela,
  editandoId, avisoParcelas,
  editandoFechamento, setEditandoFechamento,
  editandoVencimento, setEditandoVencimento,
  fTipo, setFTipo, fCat, setFCat, fDesc, setFDesc, fVariante, setFVariante,
  fValor, setFValor, fParcelas, setFParcelas,
  fDataCompra, setFDataCompra,
  diaFechamento, diaVencimento, diaFechamentoBase, diaVencimentoBase,
  mesDados, purchaseMes, purchaseAno, diaSel, setDiaSel, mesVenc, anoVenc,
  categoriasCartao,
  dataCompraRef, categoriaSelectRef, valorInputRef, parcelasBtnRefs, onNovaCategoria,
  resetarParaNovo, excluirAtual, lancar, updateMes,
}: Props) {
  // Texto que nao e um valor: parseValor devolve null. O salvamento ja
  // bloqueava (valor <= 0), mas em silencio — o botao simplesmente nao fazia
  // nada. O realce diz ao usuario por que.
  const valorRuim = parseValor(fValor) === null
  const [calAberto, setCalAberto] = React.useState(false)

  return (
    <div style={{width:janela?'100%':340,boxSizing:'border-box',flexShrink:janela?1:0,minHeight:0,background:COR.branco,
      borderLeft:janela?undefined:`1px solid ${COR.borda}`,padding:20,overflowY:'auto'}}>
      {!janela && <><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
        <h3 style={{fontSize:14,fontWeight:700,color:COR.texto,margin:0}}>
          {editandoId ? 'Editar lançamento' : 'Novo lançamento'}
        </h3>
        {editandoId && (
          <button onClick={() => resetarParaNovo(diaSel)} title="Cancelar edição" style={{
            border:'none',background:'transparent',cursor:'pointer',fontSize:18,color:COR.textoSuave}}>✕</button>
        )}
      </div>

      {/* Datas e saldo atual */}
      <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:12}}>
        {/* Fechamento */}
        {editandoFechamento ? (
          <div style={{display:'flex',alignItems:'center',gap:6,background:'#eff6ff',
            border:`1px solid ${COR.azul}44`,borderRadius:8,padding:'6px 12px'}}>
            <span style={{fontSize:11,fontWeight:600,color:COR.azul,flex:1}}>Fecha dia</span>
            <input inputMode="numeric" type="number" min={1} max={31} autoFocus
              defaultValue={diaFechamento}
              onBlur={e => {
                const v = Math.min(Math.max(parseInt(e.target.value)||diaFechamentoBase,1),31)
                if (v !== diaFechamentoBase) updateMes(prev=>({...prev,fechamentoOverride:v}))
                else updateMes(prev=>({...prev,fechamentoOverride:undefined}))
                setEditandoFechamento(false)
              }}
              onKeyDown={e => { if(e.key==='Enter'||e.key==='Escape') e.currentTarget.blur() }}
              style={{width:40,border:`1px solid ${COR.azul}66`,borderRadius:6,padding:'2px 6px',
                fontSize:13,fontWeight:700,outline:'none',fontFamily:'inherit',textAlign:'center',
                background:'transparent',color:COR.azul}}/>
            <span style={{fontSize:11,color:COR.azul}}>de {NOMES_MESES[purchaseMes]}</span>
          </div>
        ) : (
          <div onClick={() => setEditandoFechamento(true)} title="Clique para editar"
            style={{display:'flex',alignItems:'center',gap:6,cursor:'pointer',background:'#eff6ff',
              border:`1px solid ${COR.azul}44`,borderRadius:8,padding:'6px 12px'}}>
            <span style={{fontSize:11,fontWeight:600,color:COR.azul,flex:1}}>
              Fecha dia {diaFechamento} de {NOMES_MESES[purchaseMes]}
              {mesDados.fechamentoOverride && <sup style={{fontSize:9,color:'#94a3b8',marginLeft:2}}>*</sup>}
            </span>
            <span style={{fontSize:11,color:COR.azul}}>✎</span>
          </div>
        )}
        {/* Vencimento */}
        {editandoVencimento ? (
          <div style={{display:'flex',alignItems:'center',gap:6,background:'#fff5f5',
            border:`1px solid ${COR.vermelho}44`,borderRadius:8,padding:'6px 12px'}}>
            <span style={{fontSize:11,fontWeight:600,color:COR.vermelho,flex:1}}>Vence dia</span>
            <input inputMode="numeric" type="number" min={1} max={31} autoFocus
              defaultValue={diaVencimento}
              onBlur={e => {
                const v = Math.min(Math.max(parseInt(e.target.value)||diaVencimentoBase,1),31)
                if (v !== diaVencimentoBase) updateMes(prev=>({...prev,vencimentoOverride:v}))
                else updateMes(prev=>({...prev,vencimentoOverride:undefined}))
                setEditandoVencimento(false)
              }}
              onKeyDown={e => { if(e.key==='Enter'||e.key==='Escape') e.currentTarget.blur() }}
              style={{width:40,border:`1px solid ${COR.vermelho}66`,borderRadius:6,padding:'2px 6px',
                fontSize:13,fontWeight:700,outline:'none',fontFamily:'inherit',textAlign:'center',
                background:'transparent',color:COR.vermelho}}/>
            <span style={{fontSize:11,color:COR.vermelho}}>de {NOMES_MESES[mesVenc]} {anoVenc}</span>
          </div>
        ) : (
          <div onClick={() => setEditandoVencimento(true)} title="Clique para editar"
            style={{display:'flex',alignItems:'center',gap:6,cursor:'pointer',background:'#fff5f5',
              border:`1px solid ${COR.vermelho}44`,borderRadius:8,padding:'6px 12px'}}>
            <span style={{fontSize:11,fontWeight:600,color:COR.vermelho,flex:1}}>
              Vence {diaVencimento} de {NOMES_MESES[mesVenc]} {anoVenc}
              {mesDados.vencimentoOverride && <sup style={{fontSize:9,color:'#94a3b8',marginLeft:2}}>*</sup>}
            </span>
            <span style={{fontSize:11,color:COR.vermelho}}>✎</span>
          </div>
        )}
      </div>

      </>}

      {/* Compra / Estorno */}
      <div style={{display:'flex',background:'#f1f5f9',borderRadius:10,
        padding:3,gap:3,marginBottom:14,width:'100%'}}>
        {(['entrada','saida'] as const).map(t => (
          <button key={t} tabIndex={-1} onClick={() => setFTipo(t)} style={{
            flex:1,padding:'8px',border:'none',borderRadius:8,
            cursor:'pointer',fontSize:12,fontWeight:700,
            fontFamily:'inherit',transition:'all .15s',
            background:fTipo===t?COR.branco:'transparent',
            color:fTipo===t?(t==='entrada'?COR.azul:COR.vermelho):'#0369a1',
            boxShadow:fTipo===t?'0 1px 2px rgba(0,0,0,.08)':'none'}}>
            {t==='saida'?'↑ Estorno':'↓ Compra'}
          </button>
        ))}
      </div>

      <div style={{display:'flex',flexDirection:'column',gap:14,marginBottom:10}}>
        {/* Data da compra — campo livre */}
        {(() => {
          const parsed = parseDateFatura(fDataCompra, purchaseMes, purchaseAno)
          // Vazio: hoje, a mesma data que a compra grava (dataCompraPadrao).
          const disp = parsed ?? (editandoId ? { dia: diaSel, mes: purchaseMes, ano: purchaseAno } : dataCompraPadrao())
          const dispDia = disp.dia
          const dispMes = disp.mes
          const dispAno = disp.ano
          const label = `${String(dispDia).padStart(2,'0')} de ${NOMES_MESES[dispMes]}${dispAno !== purchaseAno ? ' '+dispAno : ''} · ${diaSemana(dispDia,dispMes,dispAno)}`
          return (
            <div>
              <div style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
                letterSpacing:.5,marginBottom:5}}>Data da compra</div>
              <div style={{display:'flex',gap:6,position:'relative'}}>
              <input
                ref={dataCompraRef}
                autoFocus
                type="text"
                value={fDataCompra}
                onChange={e => setFDataCompra(e.target.value)}
                onBlur={() => {
                  const p = parseDateFatura(fDataCompra, purchaseMes, purchaseAno)
                  if (p) {
                    setDiaSel(p.dia)
                    // Formata para DD/MM ou DD/MM/AAAA ao sair do campo
                    const acStr = p.ano !== purchaseAno ? `/${p.ano}` : ''
                    setFDataCompra(`${String(p.dia).padStart(2,'0')}/${String(p.mes+1).padStart(2,'0')}${acStr}`)
                  }
                }}
                onFocus={realcarFoco}
                placeholder={placeholderDataCompra(purchaseAno)}
                style={{border:'1.5px solid #e2e8f0',borderRadius:10,padding:'9px 12px',
                  fontSize:13,outline:'none',background:'#fff',
                  fontFamily:'inherit',color:COR.texto,flex:1,minWidth:0}}
                onKeyDown={e => { if (e.key==='Enter') { (e.target as HTMLInputElement).blur() } }}
              />
              <button type="button" onClick={() => setCalAberto(v => !v)} aria-label="Escolher no calendário"
                title="Escolher no calendário" style={{flex:'0 0 40px',border:'1.5px solid #e2e8f0',borderRadius:10,
                  background: calAberto ? '#eff6ff' : '#fff',color:COR.azul,cursor:'pointer',fontSize:16}}>
                <i className="ti ti-calendar" aria-hidden />
              </button>
              {calAberto && (
                <CalendarioMes selecionada={disp} onFechar={() => setCalAberto(false)}
                  onEscolher={d => {
                    setDiaSel(d.dia)
                    setFDataCompra(`${String(d.dia).padStart(2,'0')}/${String(d.mes+1).padStart(2,'0')}${d.ano !== purchaseAno ? '/'+d.ano : ''}`)
                  }} />
              )}
              </div>
              <div style={{fontSize:10,color:'#94a3b8',marginTop:4}}>{label}</div>
            </div>
          )
        })()}
        <div>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:5}}>
            <span style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
              letterSpacing:.5}}>Categoria</span>
            <button type="button" onClick={onNovaCategoria} style={{border:'1px solid #bfdbfe',background:'#eff6ff',borderRadius:6,padding:'2px 7px',cursor:'pointer',fontFamily:'inherit',fontSize:10,fontWeight:800,color:'#1a56db',whiteSpace:'nowrap'}}>+ Nova</button>
          </div>
          {(() => {
            const _seen = new Set<string>()
            const catsSemDup = categoriasCartao.filter(c => {
              const k = c.nome.trim().toLowerCase()
              if (_seen.has(k)) return false
              _seen.add(k)
              return true
            })
            const fCatNorm = fCat.trim().toLowerCase()
            const subDescs = fCat ? categoriasCartao.filter(c => c.nome.trim().toLowerCase() === fCatNorm && c.descricao?.trim()).map(c => c.descricao!.trim()) : []
            const grupos = new Map<string, typeof catsSemDup>()
            for (const c of catsSemDup) {
              const g = c.grupo ?? ''
              if (!grupos.has(g)) grupos.set(g, [])
              grupos.get(g)!.push(c)
            }
            const gruposOrdenados = Array.from(grupos.entries())
              .sort(([a],[b]) => { if(a===''&&b!=='')return 1; if(a!==''&&b==='')return -1; return a.localeCompare(b,'pt-BR') })
            return (
              <>
                <select ref={categoriaSelectRef} value={fCat}
                  onChange={e => { setFCat(e.target.value); setFDesc(''); setFVariante('') }}
                  onKeyDown={e => segurarTabSeVazio(e, fCat)}
                  onFocus={realcarFoco} onBlur={removerRealce}
                  style={{border:`1.5px solid #e2e8f0`,borderRadius:10,padding:'9px 12px',
                    fontSize:13,outline:'none',background:'#fff',
                    fontFamily:'inherit',color:COR.texto,width:'100%'}}>
                  <option value="">Selecione...</option>
                  {gruposOrdenados.map(([grupo, cats]) =>
                    grupo ? (
                      <optgroup key={grupo} label={grupo}>
                        {cats.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                      </optgroup>
                    ) : cats.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)
                  )}
                </select>
                {subDescs.length > 0 && (
                  <div style={{marginTop:8}}>
                    <div style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
                      letterSpacing:.5,marginBottom:5}}>Variante</div>
                    <select value={fVariante} onChange={e => setFVariante(e.target.value)}
                      onFocus={realcarFoco} onBlur={removerRealce}
                      style={{border:`1.5px solid #e2e8f0`,borderRadius:10,padding:'9px 12px',
                        fontSize:13,outline:'none',background:'#fff',
                        fontFamily:'inherit',color:COR.texto,width:'100%'}}>
                      <option value="">Selecione a variante...</option>
                      {subDescs.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                )}
              </>
            )
          })()}
        </div>
        <div>
          <div style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
            letterSpacing:.5,marginBottom:5}}>Valor da parcela *</div>
          <input inputMode="decimal" ref={valorInputRef} value={fValor} onChange={e=>setFValor(e.target.value)}
            placeholder="R$ 0,00"
            onFocus={realcarFoco} onBlur={removerRealce}
            style={{width:'100%',border:'2px solid #1a56db',borderRadius:10,padding:'10px 14px',
              fontSize:20,fontWeight:800,color:'#1a56db',background:'#eff6ff',outline:'none',
              fontFamily:'inherit',textAlign:'center',letterSpacing:'-.4px',...(valorRuim?REALCE_ERRO:{})}}
            onKeyDown={e=>e.key==='Enter'&&lancar()}/>
          {avisoParcelas && (
            <div style={{fontSize:12,color:'#475569',marginTop:6}}>{avisoParcelas}</div>
          )}
        </div>
        <div>
          <div style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
            letterSpacing:.5,marginBottom:5}}>Parcelas</div>
          <div style={{display:'flex',gap:5,flexWrap:'wrap'}}>
            {[1,2,3,4,5,6,7,8,9,10,11,12].map((n, i) => {
              const parcelasAtual = Math.max(1, parseInt(fParcelas) || 1)
              const ativo = parcelasAtual === n
              return (
                <button key={n}
                  ref={el => { parcelasBtnRefs.current[i] = el }}
                  tabIndex={ativo ? 0 : -1}
                  onClick={() => setFParcelas(String(n))}
                  onKeyDown={e => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault()
                      if (n < 12) { setFParcelas(String(n+1)); parcelasBtnRefs.current[i+1]?.focus() }
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault()
                      if (n > 1) { setFParcelas(String(n-1)); parcelasBtnRefs.current[i-1]?.focus() }
                    } else if (e.key === 'Enter') {
                      e.preventDefault(); lancar()
                    }
                  }}
                  style={{
                    padding:'6px 12px',border:`1.5px solid ${ativo?COR.azul:'#e2e8f0'}`,
                    borderRadius:8,cursor:'pointer',fontSize:11,fontWeight:600,
                    background:ativo?'#eff6ff':'#fff',
                    color:ativo?COR.azul:'#0369a1',fontFamily:'inherit',transition:'all .15s'}}>
                  {n}x
                </button>
              )
            })}
            <input inputMode="numeric"
              type="number" min={13} placeholder="+12x"
              tabIndex={parseInt(fParcelas) > 12 ? 0 : -1}
              value={parseInt(fParcelas)>12 ? fParcelas : ''}
              onChange={e => { if(e.target.value) setFParcelas(e.target.value) }}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); lancar() } }}
              onFocus={e => { e.currentTarget.style.border=`1.5px solid ${COR.azul}`; e.currentTarget.style.boxShadow='0 0 0 3px rgba(26,86,219,0.15)' }}
              onBlur={e => { e.currentTarget.style.border='1.5px solid #bae6fd'; e.currentTarget.style.boxShadow='none'; if(!e.target.value) setFParcelas('1') }}
              style={{width:56,border:`1.5px solid ${parseInt(fParcelas)>12?COR.azul:'#e2e8f0'}`,
                borderRadius:8,padding:'6px 8px',fontSize:11,outline:'none',
                background:parseInt(fParcelas)>12?'#eff6ff':'#fff',
                color:parseInt(fParcelas)>12?COR.azul:'#94a3b8',fontFamily:'inherit',textAlign:'center'}}/>
          </div>
          {parseInt(fParcelas) > 1 && parseBRL(fValor) > 0 && (
            <div style={{fontSize:11,color:COR.textoSuave,marginTop:6}}>
              Total: {fmtSempre(parseBRL(fValor) * parseInt(fParcelas))} &nbsp;({fParcelas}x de {fmtSempre(parseBRL(fValor))})
            </div>
          )}
        </div>
        <div>
          <div style={{fontSize:10,fontWeight:700,color:'#1a56db',textTransform:'uppercase',
            letterSpacing:.5,marginBottom:5}}>
            Descrição{' '}
            <span style={{fontWeight:400,color:'#94a3b8',textTransform:'none',fontSize:9}}>(opcional)</span>
          </div>
          <input value={fDesc} onChange={e=>setFDesc(e.target.value)}
            placeholder="Ex: Mercado Extra, Farmácia..."
            onFocus={realcarFoco} onBlur={removerRealce}
            style={{border:`1.5px solid #e2e8f0`,borderRadius:10,padding:'9px 12px',
              fontSize:13,outline:'none',background:'#fff',
              fontFamily:'inherit',color:COR.texto,width:'100%'}}
            onKeyDown={e=>e.key==='Enter'&&lancar()}/>
        </div>
      </div>

      <div style={{fontSize:10,color:'#94a3b8',marginBottom:14}}>
        Enter no valor ou na descrição para salvar
      </div>

      <div style={{display:'flex',gap:8}}>
        {editandoId && (
          <button onClick={excluirAtual} style={{
            flex:1,padding:13,border:`1.5px solid ${COR.borda}`,
            borderRadius:10,cursor:'pointer',fontSize:13,fontWeight:500,
            background:COR.branco,color:COR.vermelho,fontFamily:'inherit'}}>
            Excluir
          </button>
        )}
        <button onClick={lancar} style={{
          flex:2,padding:13,border:'none',borderRadius:10,
          background:`linear-gradient(135deg,${COR.azul},${COR.azulMedio})`,
          color:'#fff',fontSize:14,fontWeight:800,
          cursor:'pointer',fontFamily:'inherit',boxShadow:'0 4px 12px rgba(26,86,219,.3)'}}>
          {editandoId ? 'Salvar alterações' : 'Lançar'}
        </button>
      </div>
    </div>
  )
}
