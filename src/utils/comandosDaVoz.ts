/** Os comandos mostrados na ajuda do Lançar por voz, na ordem em que o app
 *  pergunta. Cada palavra e exemplo daqui é conferido na prova149. */
export const PALAVRAS_DE_COMECO = ['lançar', 'paguei', 'gastei', 'comprei', 'anotar', 'registrar']
/** Além do "sim", na confirmação. */
export const PALAVRAS_DE_SIM = ['pode', 'pode ser', 'confirmo']

export function comandosDaVoz(categoria = 'supermercado', cartao?: string) {
  const [primeira, ...demais] = PALAVRAS_DE_COMECO
  const noCartao = cartao ? `no crédito ${cartao}` : 'no crédito'
  return {
    passos: [
      { titulo: 'Valor', exemplo: `${primeira} 50 reais`, outras: `Também vale: ${demais.join(', ')}. Para receita: recebi.` },
      { titulo: 'Categoria', exemplo: categoria, outras: 'O nome que está no seu cadastro.' },
      { titulo: 'Forma', exemplo: 'crédito', outras: 'Ou débito, pix, dinheiro.' },
      { titulo: 'Banco ou cartão', exemplo: cartao ?? 'nome do cartão', outras: 'Se for parcelado, diga também: em 3 vezes.' },
      { titulo: 'Confirmar', exemplo: 'sim', outras: `Ou ${PALAVRAS_DE_SIM.join(', ')}. Diga não para corrigir e cancelar para desistir.` },
    ],
    deUmaVez: `Paguei 50 reais, ${categoria}, ${noCartao}`,
    consulta: `Quanto tenho em ${categoria}?`,
  }
}
