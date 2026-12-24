import { useEffect, useRef, useState } from 'react'
import type { Categoria, Conta } from '../../context/AppContext'
import { reconhecimentoDeVoz, type Reconhecimento } from '../../utils/voz'
import { interpretarLancamento, type JaLancado, type LancamentoInterpretado } from '../../utils/interpretarLancamento'
import { COR } from '../../utils/cores'
import { corDoIcone } from '../../utils/iconeDesenhado'
import { IconeCat } from '../IconeCat'
import ModalTopo from '../ModalTopo'
import { AMBAR, BORDA_CLARA, FONTE_TITULO, NOITE, TINTA } from '../mobile/estilo'

export type VozEntendida = { frase: string; lido: LancamentoInterpretado }

/** Sem resposta do microfone neste tempo, oferece escrever. */
const ESPERA_MS = 9000
/** Silêncio depois da última palavra: a frase acabou. */
const SILENCIO_MS = 1800

/**
 * Ouve UMA frase por vez. No iPhone o reconhecimento às vezes começa e nunca
 * responde, nem com erro (bugs.webkit.org 321436): por isso os dois relógios,
 * e o campo de texto sempre à mão (o microfone do teclado funciona lá).
 */
function useEscuta(aoOuvir: (frase: string) => void) {
  const [ouvindo, setOuvindo] = useState(false)
  const [parcial, setParcial] = useState('')
  const [aviso, setAviso] = useState('')
  const encerrar = useRef<(() => void) | null>(null)
  const entregar = useRef(aoOuvir)
  useEffect(() => { entregar.current = aoOuvir })
  useEffect(() => () => encerrar.current?.(), [])

  function ouvir() {
    const Voz = reconhecimentoDeVoz()
    encerrar.current?.()
    setParcial('')
    if (!Voz) { setAviso('A voz não está disponível neste navegador.'); return }
    const rec: Reconhecimento = new Voz()
    let frase = '', fim = false
    let relogio: ReturnType<typeof setTimeout> | undefined
    const terminar = (msg = 'Não deu para ouvir.') => {
      if (fim) return
      fim = true
      clearTimeout(relogio)
      encerrar.current = null
      setOuvindo(false)
      try { rec.abort() } catch { /* já parou */ }
      if (frase.trim()) entregar.current(frase.trim()); else setAviso(msg)
    }
    encerrar.current = () => { fim = true; clearTimeout(relogio); try { rec.abort() } catch { /* já parou */ } }
    rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1
    rec.onresult = e => {
      if (fim) return
      frase = Array.from(e.results, r => r[0]?.transcript ?? '').join(' ').replace(/\s+/g, ' ')
      setParcial(frase)
      clearTimeout(relogio)
      relogio = setTimeout(terminar, SILENCIO_MS)
    }
    rec.onerror = e => terminar(
      e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'O microfone está bloqueado. Libere nas permissões do navegador.'
        : e.error === 'network' ? 'A voz precisa de internet.' : undefined)
    rec.onend = () => terminar()
    relogio = setTimeout(terminar, ESPERA_MS)
    setAviso(''); setOuvindo(true)
    try { rec.start() } catch { terminar() }
  }
  function parar() { encerrar.current?.(); encerrar.current = null; setOuvindo(false) }
  return { ouvindo, parcial, aviso, ouvir, parar }
}

type Props = {
  categorias: Categoria[]
  contas: Conta[]
  jaLancadas: JaLancado[]
  /** A categoria que ela acabou de consultar: "50 no débito" vale para ela. */
  consultada?: Categoria
  onFechar: () => void
  onEntendido: (c: Categoria, v: VozEntendida) => void
  /** A frase falou de uma conta fixa: ela se paga em "Contas da semana". */
  onContaFixa: () => void
}

const rotulo = (c: Categoria) => (c.descricao ? `${c.nome} · ${c.descricao}` : c.nome)

export default function LancarPorVoz({ categorias, contas, jaLancadas, consultada, onFechar, onEntendido, onContaFixa }: Props) {
  const [texto, setTexto] = useState('')
  // Entendeu a frase, mas não (ou não só) a categoria.
  const [pendente, setPendente] = useState<VozEntendida | null>(null)
  const { ouvindo, parcial, aviso, ouvir, parar } = useEscuta(entender)

  // Na abertura, ainda dentro do toque no botão: o microfone já escuta.
  useEffect(() => { ouvir() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function entender(frase: string) {
    const lido = interpretarLancamento(frase, categorias, contas, jaLancadas)
    const c = categorias.find(x => x.id === lido.categoriaId)
      ?? (lido.candidatas.length || lido.fixaId ? undefined : consultada)
    if (c) onEntendido(c, { frase, lido }); else setPendente({ frase, lido })
  }
  function recomecar() { setPendente(null); setTexto(''); ouvir() }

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
              {fixa ? (
                <>
                  <p style={{ margin: '0 0 14px', fontSize: 15, lineHeight: 1.45, color: COR.texto }}>
                    <b>{rotulo(fixa)}</b> é uma conta fixa: ela não precisa ser lançada, só marcada como paga nas contas da semana.
                  </p>
                  <button type="button" onClick={onContaFixa} style={botao}>Ver contas da semana</button>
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
                        {consultada
                          ? <>Lançar em <b style={{ color: COR.texto }}>{rotulo(consultada)}</b>: “47 reais, no débito”</>
                          : <>Para lançar: “47 reais no mercado, no débito”<br />Para consultar: “quanto tenho no mercado?”</>}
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
