import type { Aba } from './planilhaXlsx'
import { pedidosDaAba } from './googlePlanilhasFormato'
import { supabase } from '../lib/supabase'

/**
 * Enviar para o Google Planilhas (02/12/2026, pedido do Guilherme: "a opção
 * do google online"; regra dele: "verificar se a planilha existe, caso ele
 * tenha excluído precisa gerar novamente").
 *
 * Só de IDA: o app escreve, nunca lê de volta. Tudo acontece no aparelho:
 *   1. o Google pede a autorização (Google Identity Services, janela dele);
 *      o escopo é `drive.file`, que só alcança as planilhas que o PRÓPRIO
 *      Compass criou: ele não vê os outros arquivos da pessoa. É um escopo
 *      "não sensível", sem a verificação demorada do Google;
 *   2. o id da planilha mora no `user_metadata` do login (como os "vistos"),
 *      então vale em qualquer aparelho, sem migração;
 *   3. antes de escrever, o Drive diz se ela ainda existe; apagada (ou na
 *      lixeira, ou de outra conta Google), o app cria outra e guarda o id novo;
 *   4. as abas do envio (Resumo/Despesas/Receitas ou Lançamentos) são
 *      substituídas inteiras; as outras abas da pessoa ficam como estão.
 *
 * O acesso do Google (token de 1 hora) fica só na memória: nada vai para o
 * banco. Sem `VITE_GOOGLE_CLIENT_ID` (id público do cliente OAuth) a opção
 * não aparece.
 */

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? ''
export const googlePlanilhasDisponivel = !!CLIENT_ID

const ESCOPO = 'https://www.googleapis.com/auth/drive.file'
const TITULO = 'Compass One · meus dados'
const CAMPO = 'planilha_google_id'

// ── Autorização (Google Identity Services) ───────────────────────────

type TokenResp = { access_token?: string; expires_in?: number; error?: string }
type ClienteToken = { requestAccessToken: (o?: { prompt?: string }) => void }
type Gis = { accounts: { oauth2: { initTokenClient: (c: {
  client_id: string; scope: string; callback: (r: TokenResp) => void; error_callback?: (e: { type?: string }) => void
}) => ClienteToken } } }

let token: { valor: string; ate: number } | null = null

function carregarGis(): Promise<Gis> {
  const w = window as unknown as { google?: Gis }
  if (w.google?.accounts?.oauth2) return Promise.resolve(w.google)
  return new Promise((ok, falha) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => w.google?.accounts?.oauth2 ? ok(w.google) : falha(new Error('O Google não respondeu. Tente de novo.'))
    s.onerror = () => falha(new Error('Sem conexão com o Google. Confira a internet e tente de novo.'))
    document.head.appendChild(s)
  })
}

/** Carrega o script do Google antes do toque, para a janela abrir na hora (senão o navegador a bloqueia). */
export function prepararGoogle(): void {
  if (googlePlanilhasDisponivel) carregarGis().catch(() => { /* tenta de novo no envio */ })
}

/** Abre a janela do Google (só na primeira vez ou depois de 1 hora). Chamar a partir de um toque. */
async function pedirAcesso(): Promise<string> {
  if (token && Date.now() < token.ate) return token.valor
  // Com o script já carregado, a janela abre no mesmo toque, sem espera.
  const pronto = (window as unknown as { google?: Gis }).google
  const gis = pronto?.accounts?.oauth2 ? pronto : await carregarGis()
  return new Promise((ok, falha) => {
    const cliente = gis.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: ESCOPO,
      callback: r => {
        if (!r.access_token) { falha(new Error('O Google não autorizou o envio.')); return }
        token = { valor: r.access_token, ate: Date.now() + ((r.expires_in ?? 3600) - 60) * 1000 }
        ok(r.access_token)
      },
      error_callback: e => falha(new Error(e?.type === 'popup_closed' ? 'A janela do Google foi fechada antes de autorizar.'
        : e?.type === 'popup_failed_to_open' ? 'O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.'
        : 'O Google não autorizou o envio.')),
    })
    cliente.requestAccessToken({ prompt: '' })
  })
}

async function google<T>(url: string, init: RequestInit = {}): Promise<{ status: number; corpo: T | null }> {
  const t = await pedirAcesso()
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } })
  if (r.status === 401) token = null
  let corpo: T | null = null
  try { corpo = await r.json() as T } catch { /* sem corpo */ }
  return { status: r.status, corpo }
}

// ── A planilha ───────────────────────────────────────────────────────

async function idGuardado(): Promise<string | null> {
  const { data } = await supabase.auth.getUser()
  const id = data.user?.user_metadata?.[CAMPO]
  return typeof id === 'string' && id ? id : null
}

/** A planilha guardada ainda existe? Apagada, na lixeira ou de outra conta Google: não. */
async function existe(id: string): Promise<boolean> {
  const r = await google<{ id?: string; trashed?: boolean }>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=id,trashed`)
  if (r.status === 404 || r.status === 403) return false
  if (r.status >= 400) throw new Error('O Google Drive não respondeu. Tente de novo em instantes.')
  return !!r.corpo?.id && !r.corpo.trashed
}

async function criar(): Promise<string> {
  const r = await google<{ spreadsheetId?: string }>('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    body: JSON.stringify({ properties: { title: TITULO, locale: 'pt_BR', timeZone: 'America/Sao_Paulo' } }),
  })
  if (!r.corpo?.spreadsheetId) throw new Error('Não foi possível criar a planilha no seu Google Drive.')
  const { error } = await supabase.auth.updateUser({ data: { [CAMPO]: r.corpo.spreadsheetId } })
  if (error) console.warn('planilha google:', error.message)
  return r.corpo.spreadsheetId
}

type Folha = { properties: { sheetId: number; title: string; index: number } }

/**
 * Envia as abas para a planilha da pessoa (criando-a, se preciso) e devolve
 * o endereço dela já na primeira aba enviada. `nova` diz se foi criada agora.
 */
export async function enviarParaGoogle(abas: Aba[]): Promise<{ url: string; nova: boolean }> {
  await pedirAcesso() // primeiro, ainda dentro do toque
  let id = await idGuardado()
  let nova = false
  if (!id || !(await existe(id))) { id = await criar(); nova = true }

  const info = await google<{ sheets?: Folha[] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties(sheetId,title,index)`)
  if (info.status >= 400) throw new Error('Não foi possível abrir a sua planilha no Google.')
  const folhas = info.corpo?.sheets ?? []
  const porNome = new Map(folhas.map(f => [f.properties.title.toLowerCase(), f.properties.sheetId]))

  const pedidos: unknown[] = []
  const ids: number[] = []
  abas.forEach((a, i) => {
    const existente = porNome.get(a.nome.toLowerCase())
    if (existente !== undefined) {
      // Limpa tudo (valores, formatos e mesclas) antes de escrever de novo.
      pedidos.push({ unmergeCells: { range: { sheetId: existente } } })
      pedidos.push({ updateCells: { range: { sheetId: existente }, fields: 'userEnteredValue,userEnteredFormat' } })
      ids.push(existente)
    } else {
      const novoId = Math.floor(Math.random() * 1e9) + 1
      pedidos.push({ addSheet: { properties: { sheetId: novoId, title: a.nome, index: i } } })
      ids.push(novoId)
    }
  })
  // A aba vazia que o Google cria junto ("Página1") sai na primeira vez.
  if (nova) for (const f of folhas) if (!abas.some(a => a.nome.toLowerCase() === f.properties.title.toLowerCase())) {
    pedidos.push({ deleteSheet: { sheetId: f.properties.sheetId } })
  }
  abas.forEach((a, i) => pedidos.push(...pedidosDaAba(a, ids[i])))

  const r = await google<{ error?: { message?: string } }>(`https://sheets.googleapis.com/v4/spreadsheets/${id}:batchUpdate`, {
    method: 'POST', body: JSON.stringify({ requests: pedidos }),
  })
  if (r.status >= 400) {
    console.error('planilha google:', r.corpo?.error?.message)
    throw new Error('O Google recusou a gravação da planilha. Tente de novo.')
  }
  return { url: `https://docs.google.com/spreadsheets/d/${id}/edit#gid=${ids[0]}`, nova }
}
