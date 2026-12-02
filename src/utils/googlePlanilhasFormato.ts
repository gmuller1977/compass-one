import type { Aba, Celula } from './planilhaXlsx'
import { serialDaData } from './planilhaXlsx'

/**
 * As nossas abas (as mesmas do .xlsx) no formato da API do Google Planilhas.
 * Só conta, sem rede: o envio mora em googlePlanilhas.ts. prova140.
 */

type CelulaGoogle = {
  userEnteredValue?: { stringValue?: string; numberValue?: number; formulaValue?: string }
  userEnteredFormat?: Record<string, unknown>
}

const FUNDO_CAB = { red: 0xE2 / 255, green: 0xE8 / 255, blue: 0xF0 / 255 }
const MOEDA = { type: 'CURRENCY', pattern: '"R$" #,##0.00;[Red]"-R$" #,##0.00' }
const PCT = { type: 'PERCENT', pattern: '0.00%' }
const DATA = { type: 'DATE', pattern: 'dd/mm/yyyy' }

/** Uma célula da nossa planilha no formato da API do Google. */
export function celulaGoogle(c: Celula): CelulaGoogle {
  if (c === null || c === undefined || c === '') return {}
  const o = typeof c === 'object' ? c : { v: c }
  const fmt: Record<string, unknown> = {}
  if (o.negrito || o.cabecalho) fmt.textFormat = { bold: true }
  if (o.cabecalho) Object.assign(fmt, { backgroundColor: FUNDO_CAB, horizontalAlignment: 'CENTER', verticalAlignment: 'MIDDLE', wrapStrategy: 'WRAP' })
  if (o.f === 'moeda') fmt.numberFormat = MOEDA
  else if (o.f === 'pct') fmt.numberFormat = PCT
  else if (o.f === 'data' || o.v instanceof Date) fmt.numberFormat = DATA
  const out: CelulaGoogle = Object.keys(fmt).length ? { userEnteredFormat: fmt } : {}
  // Fórmula: o Google calcula sozinho (o resultado gravado é só do .xlsx).
  if (o.formula) return { ...out, userEnteredValue: { formulaValue: `=${o.formula}` } }
  const v = o.v
  if (v === null || v === undefined || v === '') return out
  if (v instanceof Date) return { ...out, userEnteredValue: { numberValue: serialDaData(v) } }
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return out
    return { ...out, userEnteredValue: { numberValue: o.f === 'moeda' ? Math.round(v * 100) / 100 : v } }
  }
  return { ...out, userEnteredValue: { stringValue: String(v) } }
}

/** "D4:G4" → intervalo da API (linhas e colunas a partir de 0, fim aberto). */
export function intervaloGoogle(ref: string, sheetId: number) {
  const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(ref)
  if (!m) throw new Error(`intervalo inválido: ${ref}`)
  const col = (s: string) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
  return { sheetId, startRowIndex: Number(m[2]) - 1, endRowIndex: Number(m[4]), startColumnIndex: col(m[1]), endColumnIndex: col(m[3]) + 1 }
}

const colunasDa = (a: Aba) => Math.max(1, ...a.linhas.map(l => l.length), a.larguras?.length ?? 0)

/** Os pedidos que escrevem uma aba (já existente e limpa) do zero. */
export function pedidosDaAba(a: Aba, sheetId: number): unknown[] {
  const cols = colunasDa(a)
  const pedidos: unknown[] = [
    { updateSheetProperties: {
      properties: { sheetId, gridProperties: {
        rowCount: Math.max(a.linhas.length + 20, 100), columnCount: Math.max(cols, 26),
        frozenRowCount: a.prenderLinhas ?? 0, frozenColumnCount: a.prenderColunas ?? 0 } },
      fields: 'gridProperties(rowCount,columnCount,frozenRowCount,frozenColumnCount)' } },
    { updateCells: {
      start: { sheetId, rowIndex: 0, columnIndex: 0 },
      rows: a.linhas.map(l => ({ values: l.map(celulaGoogle) })),
      fields: 'userEnteredValue,userEnteredFormat' } },
  ]
  for (const m of a.mesclar ?? []) pedidos.push({ mergeCells: { range: intervaloGoogle(m, sheetId), mergeType: 'MERGE_ALL' } })
  ;(a.larguras ?? []).forEach((w, i) => pedidos.push({ updateDimensionProperties: {
    range: { sheetId, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1 },
    properties: { pixelSize: Math.round(w * 7 + 12) }, fields: 'pixelSize' } }))
  return pedidos
}

