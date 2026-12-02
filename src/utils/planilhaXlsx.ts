/**
 * Planilha do Excel (.xlsx) gerada no próprio aparelho, sem biblioteca.
 *
 * Pedido do Guilherme em 02/12/2026: exportar o extrato de Lançamentos e o
 * Planejado × Realizado do Radar. O .xlsx é um ZIP de arquivos XML; aqui ele
 * é montado à mão, sem compressão (método "store"), o que o Excel, o
 * LibreOffice e o Google Planilhas abrem igual. Uma dependência como a SheetJS
 * traria ~400 KB ao app (e a versão do npm está parada com falhas conhecidas)
 * para escrever meia dúzia de arquivos de texto.
 *
 * Nada sai do aparelho: o arquivo nasce na memória e é baixado.
 */

export type FormatoCelula = 'moeda' | 'data' | 'texto' | 'pct'

export type Celula =
  | string | number | null | undefined
  | {
      v: string | number | Date | null; f?: FormatoCelula; negrito?: boolean; cabecalho?: boolean
      /** Fórmula do Excel, sem o "=" (ex.: "IF(D9=0,\"\",E9/D9)"). `v` é o resultado já calculado, para quem abre sem recalcular. */
      formula?: string
    }

export type Aba = {
  nome: string
  linhas: Celula[][]
  /** Largura de cada coluna, em caracteres. */
  larguras?: number[]
  /** Linhas e colunas presas no topo e à esquerda ao rolar. */
  prenderLinhas?: number
  prenderColunas?: number
  /** Células mescladas, como "D3:F3". */
  mesclar?: string[]
}

// ── Estilos (styles.xml) ──────────────────────────────────────────────
// 0 normal · 1 cabeçalho · 2 moeda · 3 moeda em negrito · 4 data · 5 negrito · 6 % · 7 % em negrito
const ESTILO = { normal: 0, cabecalho: 1, moeda: 2, moedaNegrito: 3, data: 4, negrito: 5, pct: 6, pctNegrito: 7 } as const

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00;[Red]&quot;-R$&quot; #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="10" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

// ── Ajudantes ─────────────────────────────────────────────────────────
/** "A", "B", ..., "Z", "AA"... para o índice da coluna (0 = A). */
export function letraDaColuna(i: number): string {
  let s = ''
  let n = i + 1
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26) }
  return s
}

function xml(s: string): string {
  // Caractere de controle quebra o XML (o Excel recusa o arquivo inteiro).
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Data do Excel: dias desde 30/12/1899, sem fuso. */
export function serialDaData(d: Date): number {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000)
}

/** Nome de aba válido: até 31 letras, sem []:*?/\ e sem repetir. */
function nomeDeAba(nome: string, usados: Set<string>): string {
  let base = nome.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Planilha'
  let n = 2
  let final = base
  while (usados.has(final.toLowerCase())) { const suf = ` (${n++})`; final = base.slice(0, 31 - suf.length) + suf }
  usados.add(final.toLowerCase())
  base = final
  return base
}

function celulaXml(c: Celula, ref: string): string {
  if (c === null || c === undefined || c === '') return ''
  const o = typeof c === 'object' ? c : { v: c }
  const v = o.v
  if (o.formula) {
    const s = o.f === 'moeda' ? (o.negrito ? ESTILO.moedaNegrito : ESTILO.moeda)
      : o.f === 'pct' ? (o.negrito ? ESTILO.pctNegrito : ESTILO.pct) : o.negrito ? ESTILO.negrito : ESTILO.normal
    const est = s ? ` s="${s}"` : ''
    const f = `<f>${xml(o.formula)}</f>`
    if (typeof v === 'number' && Number.isFinite(v)) {
      const num = o.f === 'moeda' ? Math.round(v * 100) / 100 : v
      return `<c r="${ref}"${est}>${f}<v>${num}</v></c>`
    }
    // Resultado em texto (ex.: "" quando não há planejado).
    return `<c r="${ref}"${est} t="str">${f}<v>${xml(v == null ? '' : String(v))}</v></c>`
  }
  if (v === null || v === undefined || v === '') {
    return o.cabecalho ? `<c r="${ref}" s="${ESTILO.cabecalho}"/>` : ''
  }
  if (v instanceof Date) return `<c r="${ref}" s="${ESTILO.data}"><v>${serialDaData(v)}</v></c>`
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return ''
    const s = o.f === 'moeda' ? (o.negrito ? ESTILO.moedaNegrito : ESTILO.moeda)
      : o.f === 'pct' ? (o.negrito ? ESTILO.pctNegrito : ESTILO.pct)
      : o.f === 'data' ? ESTILO.data : o.negrito ? ESTILO.negrito : ESTILO.normal
    // Ao centavo: o resíduo de ponto flutuante apareceria como 0,30000000000000004.
    const num = o.f === 'moeda' ? Math.round(v * 100) / 100 : v
    return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${num}</v></c>`
  }
  const s = o.cabecalho ? ESTILO.cabecalho : o.negrito ? ESTILO.negrito : ESTILO.normal
  return `<c r="${ref}"${s ? ` s="${s}"` : ''} t="inlineStr"><is><t xml:space="preserve">${xml(String(v))}</t></is></c>`
}

function abaXml(a: Aba): string {
  const pl = a.prenderLinhas ?? 0, pc = a.prenderColunas ?? 0
  let vista = '<sheetViews><sheetView workbookViewId="0">'
  if (pl || pc) {
    const topo = `${letraDaColuna(pc)}${pl + 1}`
    const painel = pl && pc ? 'bottomRight' : pl ? 'bottomLeft' : 'topRight'
    vista += `<pane${pc ? ` xSplit="${pc}"` : ''}${pl ? ` ySplit="${pl}"` : ''} topLeftCell="${topo}" activePane="${painel}" state="frozen"/>`
  }
  vista += '</sheetView></sheetViews>'
  const cols = a.larguras?.length
    ? `<cols>${a.larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    : ''
  const linhas = a.linhas.map((l, r) => {
    const cels = l.map((c, i) => celulaXml(c, `${letraDaColuna(i)}${r + 1}`)).join('')
    return `<row r="${r + 1}">${cels}</row>`
  }).join('')
  const mescla = a.mesclar?.length
    ? `<mergeCells count="${a.mesclar.length}">${a.mesclar.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
    : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${vista}${cols}<sheetData>${linhas}</sheetData>${mescla}</worksheet>`
}

// ── ZIP sem compressão ────────────────────────────────────────────────
const TABELA_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(b: Uint8Array): number {
  let c = 0xFFFFFFFF
  for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

function zip(arquivos: { nome: string; texto: string }[]): Uint8Array {
  const enc = new TextEncoder()
  const partes: Uint8Array[] = []
  const central: Uint8Array[] = []
  let deslocamento = 0
  for (const a of arquivos) {
    const nome = enc.encode(a.nome)
    const dados = enc.encode(a.texto)
    const crc = crc32(dados)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true) // nomes em UTF-8
    local.setUint16(8, 0, true)      // sem compressão
    local.setUint16(10, 0, true); local.setUint16(12, 0x21, true) // 01/01/1980
    local.setUint32(14, crc, true)
    local.setUint32(18, dados.length, true); local.setUint32(22, dados.length, true)
    local.setUint16(26, nome.length, true); local.setUint16(28, 0, true)
    partes.push(new Uint8Array(local.buffer), nome, dados)

    const cd = new DataView(new ArrayBuffer(46))
    cd.setUint32(0, 0x02014b50, true)
    cd.setUint16(4, 20, true); cd.setUint16(6, 20, true)
    cd.setUint16(8, 0x0800, true); cd.setUint16(10, 0, true)
    cd.setUint16(12, 0, true); cd.setUint16(14, 0x21, true)
    cd.setUint32(16, crc, true)
    cd.setUint32(20, dados.length, true); cd.setUint32(24, dados.length, true)
    cd.setUint16(28, nome.length, true)
    cd.setUint32(42, deslocamento, true)
    central.push(new Uint8Array(cd.buffer), nome)
    deslocamento += 30 + nome.length + dados.length
  }
  const tamCentral = central.reduce((s, b) => s + b.length, 0)
  const fim = new DataView(new ArrayBuffer(22))
  fim.setUint32(0, 0x06054b50, true)
  fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true)
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, deslocamento, true)
  const todos = [...partes, ...central, new Uint8Array(fim.buffer)]
  const out = new Uint8Array(todos.reduce((s, b) => s + b.length, 0))
  let p = 0
  for (const b of todos) { out.set(b, p); p += b.length }
  return out
}

// ── O arquivo ─────────────────────────────────────────────────────────
export function gerarXlsx(abas: Aba[]): Uint8Array {
  const usados = new Set<string>()
  const nomes = abas.map(a => nomeDeAba(a.nome, usados))
  const n = abas.length
  const arquivos = [
    { nome: '[Content_Types].xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${
  abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { nome: '_rels/.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nome: 'xl/workbook.xml', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${
  nomes.map((nm, i) => `<sheet name="${xml(nm)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', texto: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${
  abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
}<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/styles.xml', texto: STYLES },
    ...abas.map((a, i) => ({ nome: `xl/worksheets/sheet${i + 1}.xml`, texto: abaXml(a) })),
  ]
  return zip(arquivos)
}

/** Nome de arquivo sem acento nem espaço: "Conta Itaú" → "conta-itau". */
export function nomeDeArquivo(...partes: string[]): string {
  return partes.map(p => p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean).join('-') + '.xlsx'
}

/** Gera e baixa o arquivo (no celular, vai para Downloads / Arquivos). */
export function baixarXlsx(nome: string, abas: Aba[]): void {
  const bytes = gerarXlsx(abas)
  const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
