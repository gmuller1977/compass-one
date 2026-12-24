import { useEffect, useRef, useState } from 'react'
import { reconhecimentoDeVoz, type Reconhecimento } from '../../utils/voz'

/** Sem resposta do microfone neste tempo, oferece escrever. */
const ESPERA_MS = 9000
/** Silêncio depois da última palavra: a frase acabou. */
const SILENCIO_MS = 1800

/**
 * Ouve UMA frase por vez. No iPhone o reconhecimento às vezes começa e nunca
 * responde, nem com erro (bugs.webkit.org 321436): por isso os dois relógios,
 * e o campo de texto sempre à mão (o microfone do teclado funciona lá).
 */
export function useEscuta(aoOuvir: (frase: string) => void) {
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
