// Resposta falada na consulta por voz (24/12/2026, pedido do Guilherme:
// "o app consegue responder por voz?"). Só fala quando a pessoa PERGUNTA; ao
// lançar, silêncio. Quem lê o texto é a voz do próprio celular.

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

export function falar(texto: string) {
  if (!podeFalar()) return
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  // Prefere a voz instalada no aparelho: o valor não sai dele.
  const vozes = window.speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase() === 'pt-br')
  const voz = vozes.find(v => v.localService)
  if (voz) fala.voice = voz
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(fala)
}
export function calar() {
  if (podeFalar()) window.speechSynthesis.cancel()
}
