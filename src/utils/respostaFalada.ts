// Resposta falada na consulta por voz (24/12/2026, pedido do Guilherme:
// "o app consegue responder por voz?") e na conversa do lançamento, no mesmo
// dia. Quem lê o texto é a voz do próprio celular.

const CHAVE = 'compass-resposta-falada'

/** Ligada por padrão; a escolha é do aparelho. */
export function respostaFaladaLigada(): boolean {
  try { return localStorage.getItem(CHAVE) !== 'nao' } catch { return true }
}
export function guardarRespostaFalada(ligada: boolean) {
  try { localStorage.setItem(CHAVE, ligada ? 'sim' : 'nao') } catch { /* vale só agora */ }
}

/** 387.6 → "387 reais e 60 centavos", para a voz não ler "R$" nem a vírgula. */
export function valorFalado(v: number): string {
  const total = Math.round(Math.abs(v) * 100)
  const reais = Math.floor(total / 100), centavos = total % 100
  // "1 milhão DE reais": só nos milhões redondos.
  const de = reais >= 1e6 && reais % 1e6 === 0 ? 'de ' : ''
  const r = `${reais} ${de}${reais === 1 ? 'real' : 'reais'}`
  const c = `${centavos} ${centavos === 1 ? 'centavo' : 'centavos'}`
  return !centavos ? r : !reais ? c : `${r} e ${c}`
}

/** A frase da consulta, com os mesmos números e termos do quadro na tela. */
export function fraseDoDisponivel({ nome, tipo, prev, real, mes }: {
  nome: string; tipo: 'saida' | 'entrada'; prev: number; real: number; mes: string
}): string {
  const disp = Math.round((prev - real) * 100) / 100
  const receita = tipo === 'entrada'
  if (prev <= 0) {
    return `${nome}: sem plano em ${mes}. ${receita ? 'Recebeu' : 'Gastou'} ${valorFalado(real)} no mês.`
  }
  if (receita) {
    return disp > 0 ? `${nome}: falta receber ${valorFalado(disp)} em ${mes}.` : `${nome}: já recebeu ${valorFalado(real)} em ${mes}.`
  }
  return disp >= 0 ? `${nome}: ${valorFalado(disp)} disponíveis em ${mes}.` : `${nome}: passou ${valorFalado(disp)} do plano em ${mes}.`
}

export const podeFalar = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

/** O celular ainda está soltando o microfone, e no Chrome um `speak` logo depois
 *  de um `cancel` some calado: a fala espera este tempo. */
const PAUSA_MS = 300
/** Sem começar neste tempo, tenta mais uma vez. */
const COMECAR_MS = 4000

let relogio: ReturnType<typeof setTimeout> | undefined
// Guardada enquanto fala: sem referência, o Chrome pode descartá-la no meio.
let atual: SpeechSynthesisUtterance | null = null

/** `aoFim` roda uma vez, quando a voz termina (ou não sai): é quando o
 *  microfone pode voltar a ouvir sem escutar o próprio celular. */
export function falar(texto: string, aoFim?: () => void) {
  if (!podeFalar()) { aoFim?.(); return }
  calar()
  relogio = setTimeout(() => dizer(texto, true, aoFim), PAUSA_MS)
}
function dizer(texto: string, repete: boolean, aoFim?: () => void) {
  const sintese = window.speechSynthesis
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  // No computador, prefere a voz instalada: o valor não sai do aparelho. No
  // Android a lista traz vozes que não estão instaladas; ali vale só o idioma,
  // e o celular usa a voz que tem.
  if (!/android/i.test(navigator.userAgent)) {
    const voz = sintese.getVoices().find(v => v.localService && v.lang.replace('_', '-').toLowerCase() === 'pt-br')
    if (voz) fala.voice = voz
  }
  const acabou = () => {
    if (atual !== fala) return
    calar()
    aoFim?.()
  }
  const deNovo = () => {
    if (atual !== fala) return
    if (!repete) { acabou(); return }
    calar()
    relogio = setTimeout(() => dizer(texto, false, aoFim), PAUSA_MS)
  }
  // Alguns celulares não avisam que a fala acabou: conta o tempo dela.
  const duracao = 3000 + texto.length * 130
  fala.onstart = () => {
    if (atual !== fala) return
    clearTimeout(relogio)
    if (aoFim) relogio = setTimeout(acabou, duracao)
  }
  fala.onend = acabou
  fala.onerror = deNovo
  atual = fala
  // Na segunda vez a voz do celular pode demorar a acordar: só se corta quando
  // a conversa espera por ela.
  if (repete) relogio = setTimeout(deNovo, COMECAR_MS)
  else if (aoFim) relogio = setTimeout(acabou, COMECAR_MS + duracao)
  sintese.resume()
  sintese.speak(fala)
}
export function calar() {
  clearTimeout(relogio)
  atual = null
  if (podeFalar() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel()
}
