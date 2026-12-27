import { useEffect, useRef, useState } from 'react'
import type { Categoria, Conta } from '../../context/AppContext'
import { useEscuta } from './useEscuta'
import { interpretarLancamento, type JaLancado, type LancamentoInterpretado } from '../../utils/interpretarLancamento'
import { juntarCategoria } from '../../utils/conversaLancamento'
import { calar, falar, respostaFaladaLigada } from '../../utils/respostaFalada'
import { COR } from '../../utils/cores'
import { corDoIcone } from '../../utils/iconeDesenhado'
import { IconeCat } from '../IconeCat'
import ModalTopo from '../ModalTopo'
import { AMBAR, BORDA_CLARA, FONTE_TITULO, NOITE, TINTA } from '../mobile/estilo'

export type VozEntendida = { frase: string; lido: LancamentoInterpretado }

type Props = {
  categorias: Categoria[]
  contas: Conta[]
  jaLancadas: JaLancado[]
  onFechar: () => void
  onEntendido: (c: Categoria, v: VozEntendida) => void
  /** A frase falou de uma conta fixa: ela se paga em "Contas da semana". */
  onContaFixa: () => void
  onAjuda: () => void
}

const rotulo = (c: Categoria) => (c.descricao ? `${c.nome} · ${c.descricao}` : c.nome)

export default function LancarPorVoz({ categorias, contas, jaLancadas, onFechar: fecharFolha, onEntendido, onContaFixa, onAjuda }: Props) {
  const [texto, setTexto] = useState('')
  // Entendeu a frase, mas não (ou não só) a categoria.
  const [pendente, setPendente] = useState<VozEntendida | null>(null)
  const semEntender = useRef(0)
  const { ouvindo, parcial, aviso, ouvir, parar } = useEscuta(entender)

  // Na abertura, ainda dentro do toque no botão: o microfone já escuta.
  useEffect(() => { ouvir() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function entender(frase: string) {
    const lido = pendente ? juntarCategoria(pendente, frase, categorias, contas, jaLancadas)
      : interpretarLancamento(frase, categorias, contas, jaLancadas)
    if (lido === 'cancelar') { onFechar(); return }
    const c = categorias.find(x => x.id === lido.categoriaId)
    if (c) { onEntendido(c, { frase: pendente ? `${pendente.frase}, ${frase}` : frase, lido }); return }
    // Resposta sem categoria: fica o que já foi dito, e pergunta de novo.
    const perdida = pendente && !lido.fixaId && !lido.candidatas.length
    if (!perdida) { setPendente({ frase: pendente ? `${pendente.frase}, ${frase}` : frase, lido }); semEntender.current = 0 }
    if (lido.fixaId) return
    // Duas tentativas; depois espera o toque, para não insistir no barulho.
    if (perdida && ++semEntender.current > 2) return
    const texto = `${perdida ? 'Não entendi. ' : ''}Em qual categoria?`
    if (respostaFaladaLigada()) falar(texto, ouvir); else ouvir()
  }
  function onFechar() { calar(); fecharFolha() }
  function recomecar() { calar(); semEntender.current = 0; setPendente(null); setTexto(''); ouvir() }

  const fixa = pendente && categorias.find(c => c.id === pendente.lido.fixaId)
  const opcoes = !pendente ? [] : pendente.lido.candidatas.length
    ? categorias.filter(c => pendente.lido.candidatas.includes(c.id))
    : categorias.filter(c => c.ativa && !c.fixa).sort((a, b) =>
      (a.tipo === b.tipo ? 0 : a.tipo === 'saida' ? -1 : 1) || rotulo(a).localeCompare(rotulo(b), 'pt-BR', { sensitivity: 'base' }))

  const botao: React.CSSProperties = {
    width: '100%', minHeight: 48, border: 'none', borderRadius: 14, background: NOITE, color: '#fff',
    fontSize: 15, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer',
  }

  return (
    <>
      <div onClick={onFechar} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 110 }} />
      <div role="dialog" aria-label="Lançar por voz" style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 111, background: '#fff', borderRadius: '20px 20px 0 0',
        maxHeight: '88vh', display: 'flex', flexDirection: 'column', animation: 'slideUp .2s ease',
      }}>
        <style>{`@keyframes vozPulso{0%{box-shadow:0 0 0 0 rgba(245,185,66,.55)}100%{box-shadow:0 0 0 22px rgba(245,185,66,0)}}
          @media (prefers-reduced-motion: reduce){.voz-pulso{animation:none!important}}`}</style>
        <ModalTopo raio={20} icone="ti-microphone" rotulo="Lançar por voz" onFechar={onFechar}
          titulo={fixa ? 'Conta fixa' : pendente ? 'Em qual categoria?' : ouvindo ? 'Pode falar' : 'Fale ou escreva'} />
        <div style={{ overflowY: 'auto', padding: '16px 16px calc(16px + env(safe-area-inset-bottom))' }}>
          {pendente ? (
            <>
              <div style={{ background: '#f2f6fc', border: `1px solid ${BORDA_CLARA}`, borderRadius: 14, padding: '10px 12px', marginBottom: 12, fontSize: 15, color: COR.texto, overflowWrap: 'anywhere' }}>
                “{pendente.frase}”
              </div>
              {!fixa && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <button type="button" onClick={() => { calar(); if (ouvindo) parar(); else { semEntender.current = 0; ouvir() } }}
                    aria-label={ouvindo ? 'Parar de ouvir' : 'Responder por voz'} className={ouvindo ? 'voz-pulso' : undefined}
                    style={{ width: 48, height: 48, borderRadius: '50%', border: 'none', background: NOITE, cursor: 'pointer', flexShrink: 0,
                      animation: ouvindo ? 'vozPulso 1.3s ease-out infinite' : undefined }}>
                    <i aria-hidden className="ti ti-microphone" style={{ color: AMBAR, fontSize: 24 }} />
                  </button>
                  <span aria-live="polite" style={{ fontSize: 15, color: COR.texto, lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                    {ouvindo ? parcial || 'Ouvindo… diga a categoria' : 'Diga a categoria ou toque nela'}
                  </span>
                </div>
              )}
              {fixa ? (
                <>
                  <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.45, color: COR.texto }}>
                    <b>{rotulo(fixa)}</b> é uma conta fixa: ela não precisa ser lançada, só marcada como paga nas contas da semana.
                  </p>
                  <button type="button" onClick={() => { calar(); onContaFixa() }} style={botao}>Ver contas da semana</button>
                </>
              ) : opcoes.map(c => (
                <button key={c.id} type="button" onClick={() => onEntendido(c, pendente)} style={{
                  display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: '8px 4px', textAlign: 'left',
                  background: 'none', border: 'none', borderBottom: '1px solid #eef2f8', fontFamily: 'inherit', cursor: 'pointer',
                }}>
                  <span aria-hidden style={{ fontSize: 24, flexShrink: 0 }}><IconeCat icone={c.icone} cor={corDoIcone(c.cor)} /></span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: COR.texto, overflowWrap: 'anywhere' }}>{rotulo(c)}</span>
                  <span aria-hidden style={{ color: COR.textoSuave, fontSize: 20 }}>›</span>
                </button>
              ))}
              <button type="button" onClick={recomecar} style={{ ...botao, marginTop: 14, background: '#fff', color: TINTA, border: `1.5px solid ${TINTA}` }}>
                Falar de novo
              </button>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '10px 0 16px', textAlign: 'center' }}>
                <button type="button" onClick={ouvindo ? parar : ouvir} aria-label={ouvindo ? 'Parar de ouvir' : 'Falar'}
                  className={ouvindo ? 'voz-pulso' : undefined}
                  style={{ width: 84, height: 84, borderRadius: '50%', border: 'none', background: NOITE, cursor: 'pointer',
                    animation: ouvindo ? 'vozPulso 1.3s ease-out infinite' : undefined }}>
                  <i aria-hidden className="ti ti-microphone" style={{ color: AMBAR, fontSize: 40 }} />
                </button>
                <div aria-live="polite" style={{ minHeight: 52, maxWidth: '100%' }}>
                  {parcial && ouvindo ? (
                    <span style={{ fontFamily: FONTE_TITULO, fontSize: 21, fontWeight: 700, color: TINTA, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{parcial}</span>
                  ) : (
                    <>
                      <span style={{ display: 'block', fontSize: 16, fontWeight: 700, color: TINTA }}>
                        {ouvindo ? 'Ouvindo…' : aviso || 'Toque para falar'}
                      </span>
                      <span style={{ display: 'block', fontSize: 15, color: COR.textoSuave, marginTop: 4, lineHeight: 1.4 }}>
                        Para lançar: “lançar mercado”, e eu pergunto o resto<br />Para consultar: “quanto tenho no mercado?”
                      </span>
                    </>
                  )}
                </div>
              </div>
              <form onSubmit={e => { e.preventDefault(); if (texto.trim()) { parar(); entender(texto.trim()) } }} style={{ display: 'flex', gap: 8 }}>
                <input value={texto} onFocus={parar} onChange={e => setTexto(e.target.value)} placeholder="Ou escreva aqui" aria-label="Escrever o lançamento"
                  enterKeyHint="done" style={{
                    flex: 1, minWidth: 0, border: `1.5px solid ${COR.borda}`, borderRadius: 12, padding: '12px', fontSize: 16,
                    color: COR.texto, background: '#f8fafc', outline: 'none', fontFamily: 'inherit',
                  }} />
                <button type="submit" disabled={!texto.trim()} style={{ ...botao, width: 'auto', padding: '0 18px', opacity: texto.trim() ? 1 : .45 }}>Continuar</button>
              </form>
              <button type="button" onClick={onFechar} style={{ ...botao, marginTop: 12, background: '#fff', color: TINTA, border: `1.5px solid ${TINTA}` }}>
                Escolher nos atalhos
              </button>
              <button type="button" onClick={() => { parar(); onAjuda() }} style={{ ...botao, marginTop: 4, background: 'none', color: TINTA }}>
                <i aria-hidden className="ti ti-help-circle" style={{ fontSize: 18, verticalAlign: -3, marginRight: 6 }} />O que falar
              </button>
              <p style={{ margin: '12px 2px 0', fontSize: 13, lineHeight: 1.4, color: COR.textoSuave }}>
                Quem transforma a voz em texto é o seu navegador (Google ou Apple). O Compass não recebe nem guarda o áudio.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
