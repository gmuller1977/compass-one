import urlTexto from '../assets/pdf/texto.ttf?url'
import urlNegrito from '../assets/pdf/negrito.ttf?url'
import type { AnaliseDoMes } from './analiseDoMes'

/**
 * Gera e entrega o PDF da Análise do mês. O gerador (jsPDF) e as letras só são
 * baixados aqui, não na abertura do app; a tela chama `prepararPdf` ao abrir,
 * para o toque no botão responder na hora.
 *
 * No celular abre a folha de compartilhar do aparelho (salvar em Arquivos,
 * mandar no WhatsApp, imprimir): no app instalado do iPhone o download comum
 * abre o PDF sem saída. Onde ela não existe, baixa o arquivo.
 */
async function emBase64(url: string): Promise<string> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`fonte do PDF: ${r.status}`)
  const bytes = new Uint8Array(await r.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}

const carregar = () => Promise.all([import('./analisePdf'), emBase64(urlTexto), emBase64(urlNegrito)])
let pronto: ReturnType<typeof carregar> | null = null

export function prepararPdf(): ReturnType<typeof carregar> {
  if (!pronto) {
    pronto = carregar()
    // Sem internet agora: a próxima tentativa carrega de novo.
    pronto.catch(() => { pronto = null })
  }
  return pronto
}

export async function baixarAnalisePdf(a: AnaliseDoMes, compartilhar: boolean): Promise<void> {
  const [{ gerarAnalisePdf }, texto, negrito] = await prepararPdf()
  const nome = `compass-one-analise-${a.ano}-${String(a.mes + 1).padStart(2, '0')}.pdf`
  const blob = gerarAnalisePdf(a, { texto, negrito }).output('blob')
  if (compartilhar && typeof navigator.canShare === 'function') {
    const arquivo = new File([blob], nome, { type: 'application/pdf' })
    if (navigator.canShare({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo], title: `Análise de ${a.titulo}` })
        return
      } catch (e) {
        // Fechou a folha sem escolher: não baixa por conta própria.
        if ((e as Error).name === 'AbortError') return
      }
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
