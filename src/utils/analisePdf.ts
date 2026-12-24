import { jsPDF } from 'jspdf'
import { NOTA_DA_ANALISE, reais, valorCurto, type AnaliseDoMes, type Observacao } from './analiseDoMes'
import { ICONES_DO_PDF, QUADRO_DO_ICONE } from './iconesDoPdf'

/**
 * A Análise do mês em PDF (24/12/2026): A4, no desenho do app (topo escuro com
 * a rosa dos ventos e as ondas, cartões brancos, rótulo âmbar, a mesma letra).
 *
 * Desenha o MESMO objeto da tela (`analiseDoMes`): nenhuma frase e nenhum
 * número nascem aqui. É texto e traço, não uma foto da tela: dá para
 * selecionar, ampliar e imprimir. O arquivo nasce no aparelho; nada é enviado.
 *
 * `fontes` chega em base64 de quem chama (`baixarAnalisePdf`), para esta
 * função rodar também fora do navegador, nas provas.
 */
export type FontesDoPdf = { texto: string; negrito: string }

const TINTA = '#0b2545', TINTA2 = '#3d5170', SUAVE = '#64748b', AMBAR = '#f5b942', AMBAR_ESCURO = '#9a5b00'
const VERDE = '#15803d', LARANJA = '#c2410c', VERMELHO = '#b91c1c', AZUL = '#1d4ed8'
const TRILHO = '#e2e8f0', BORDA = '#c9dcf2', CAIXA = '#f3f8fe', FUNDO = '#f2f5fc', NOITE = '#070c18'

const LARG = 210, ALT = 297, MARGEM = 12, MIOLO = LARG - 2 * MARGEM, VAO = 5
const PE = 12

type Alinhamento = 'left' | 'right' | 'center'

const misturar = (a: string, b: string, t: number) => {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map(i => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('')
}

export function gerarAnalisePdf(a: AnaliseDoMes, fontes: FontesDoPdf, geradoEm: Date = new Date()): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.addFileToVFS('texto.ttf', fontes.texto); doc.addFont('texto.ttf', 'Compass', 'normal')
  doc.addFileToVFS('negrito.ttf', fontes.negrito); doc.addFont('negrito.ttf', 'Compass', 'bold')
  doc.setProperties({ title: `Análise do mês · ${a.titulo}`, subject: 'Análise financeira do mês', creator: 'Compass One' })
  doc.setLanguage('pt-BR')

  // ── Pincéis ─────────────────────────────────────────────────────────
  const PT = 0.3528 // 1 ponto em mm
  /** Um bloco é medido (`seco`) antes de ser desenhado, pela mesma função. */
  let seco = false
  const letra = (tam: number, negrito = false) => { doc.setFont('Compass', negrito ? 'bold' : 'normal'); doc.setFontSize(tam) }
  const texto = (s: string, x: number, y: number, o: { tam: number; cor?: string; negrito?: boolean; alinha?: Alinhamento; max?: number }) => {
    letra(o.tam, o.negrito)
    // Valor grande encolhe até caber na largura (R$ 999.999,99 em qualquer caixa).
    if (o.max) { const l = doc.getTextWidth(s); if (l > o.max) doc.setFontSize(o.tam * o.max / l) }
    if (seco) return
    doc.setTextColor(o.cor ?? TINTA)
    doc.text(s, x, y, { align: o.alinha ?? 'left' })
  }
  /** Parágrafo: devolve a altura ocupada. `y` é o topo. */
  const paragrafo = (s: string, x: number, y: number, larg: number, o: { tam: number; cor?: string; negrito?: boolean }) => {
    letra(o.tam, o.negrito)
    const linhas = doc.splitTextToSize(s, larg) as string[]
    const passo = o.tam * PT * 1.35
    if (!seco) {
      doc.setTextColor(o.cor ?? TINTA2)
      linhas.forEach((l, i) => doc.text(l, x, y + o.tam * PT + i * passo))
    }
    return linhas.length * passo
  }
  const caixa = (x: number, y: number, w: number, h: number, cor: string, raio = 0, borda?: string) => {
    if (seco || w <= 0 || h <= 0) return
    const r = Math.min(raio, w / 2, h / 2)
    doc.setFillColor(cor)
    if (borda) { doc.setDrawColor(borda); doc.setLineWidth(0.25) }
    doc.roundedRect(x, y, w, h, r, r, borda ? 'FD' : 'F')
  }
  const barra = (x: number, y: number, w: number, h: number, parte: number, cor: string) => {
    caixa(x, y, w, h, TRILHO, 0.8)
    const l = w * Math.min(1, Math.max(0, parte))
    if (parte > 0) caixa(x, y, Math.max(l, 0.8), h, cor, 0.8)
  }
  const icone = (nome: string, x: number, y: number, lado: number, cor: string) => {
    const d = ICONES_DO_PDF[nome]
    if (!d || seco) return
    const e = lado / QUADRO_DO_ICONE.lado
    const X = (v: number) => x + v * e, Y = (v: number) => y + lado - (v - QUADRO_DO_ICONE.base) * e
    let px = 0, py = 0
    doc.setFillColor(cor)
    for (const [, c, args] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
      const n = (args.match(/-?\d+/g) ?? []).map(Number)
      if (c === 'M') { [px, py] = n; doc.moveTo(X(px), Y(py)) }
      else if (c === 'L') { [px, py] = n; doc.lineTo(X(px), Y(py)) }
      else if (c === 'H') { px = n[0]; doc.lineTo(X(px), Y(py)) }
      else if (c === 'V') { py = n[0]; doc.lineTo(X(px), Y(py)) }
      else if (c === 'Z') doc.close()
      else for (let i = 0; i + 3 < n.length; i += 4) {
        const [cx, cy, fx, fy] = n.slice(i, i + 4)
        doc.curveTo(X(px + (cx - px) * 2 / 3), Y(py + (cy - py) * 2 / 3), X(fx + (cx - fx) * 2 / 3), Y(fy + (cy - fy) * 2 / 3), X(fx), Y(fy))
        px = fx; py = fy
      }
    }
    doc.fill()
  }

  // ── O topo escuro ───────────────────────────────────────────────────
  const fundoDaPagina = () => { doc.setFillColor(FUNDO); doc.rect(0, 0, LARG, ALT, 'F') }
  const noite = (alt: number) => {
    const passos = 90, h = (alt - 0.8) / passos
    for (let i = 0; i < passos; i++) {
      const t = i / (passos - 1)
      doc.setFillColor(t < 0.4 ? misturar(NOITE, '#111c3f', t / 0.4) : misturar('#111c3f', '#1e40af', (t - 0.4) / 0.6))
      doc.rect(0, i * h, LARG, h + 0.3, 'F')
    }
  }
  const onda = (y0: number, alt: number, cor: string, pts: number[][]) => {
    const X = (v: number) => v / 1440 * LARG, Y = (v: number) => y0 + v / 90 * alt
    doc.setFillColor(cor)
    doc.moveTo(X(0), Y(pts[0][1]))
    for (let i = 1; i + 2 < pts.length + 0; i += 3) doc.curveTo(X(pts[i][0]), Y(pts[i][1]), X(pts[i + 1][0]), Y(pts[i + 1][1]), X(pts[i + 2][0]), Y(pts[i + 2][1]))
    doc.lineTo(LARG, y0 + alt); doc.lineTo(0, y0 + alt); doc.close(); doc.fill()
  }
  const rosa = (x: number, y: number, lado: number) => {
    const e = lado / 64
    const poli = (pts: [number, number][], cor: string) => {
      doc.setFillColor(cor)
      pts.forEach(([px, py], i) => (i ? doc.lineTo(x + px * e, y + py * e) : doc.moveTo(x + px * e, y + py * e)))
      doc.close(); doc.fill()
    }
    doc.setDrawColor(AMBAR); doc.setLineWidth(1.6 * e); doc.circle(x + 32 * e, y + 32 * e, 21 * e, 'S')
    for (const g of [45, 135, 225, 315]) {
      const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180)
      poli(([[0, -18], [2, 0], [-2, 0]] as const).map(([dx, dy]) => [32 + dx * c - dy * s, 32 + dx * s + dy * c]), '#c99a3f')
    }
    const pontas: [[number, number][], string][] = [
      [[[32, 3], [36, 28], [32, 32]], '#fde68a'], [[[32, 3], [28, 28], [32, 32]], '#e0a020'],
      [[[61, 32], [36, 28], [32, 32]], '#ffffff'], [[[61, 32], [36, 36], [32, 32]], '#bfdbfe'],
      [[[32, 61], [36, 36], [32, 32]], '#bfdbfe'], [[[32, 61], [28, 36], [32, 32]], '#ffffff'],
      [[[3, 32], [28, 28], [32, 32]], '#ffffff'], [[[3, 32], [28, 36], [32, 32]], '#bfdbfe'],
    ]
    for (const [p, cor] of pontas) poli(p, cor)
    doc.setFillColor(NOITE); doc.setLineWidth(1.5 * e); doc.circle(x + 32 * e, y + 32 * e, 3 * e, 'FD')
  }

  fundoDaPagina()
  const TOPO = 77
  noite(TOPO)
  onda(TOPO - 12, 12.6, misturar('#1e40af', '#a9cbef', 0.55), [[0, 60], [120, 30], [220, 70], [340, 48], [460, 26], [560, 20], [700, 50], [840, 80], [940, 80], [1080, 46], [1220, 12], [1320, 26], [1440, 52]])
  onda(TOPO - 12, 12.6, FUNDO, [[0, 74], [160, 54], [300, 88], [460, 66], [620, 44], [760, 46], [920, 70], [1080, 94], [1240, 86], [1440, 64]])
  rosa(MARGEM - 1, 8, 13)
  texto('Compass', MARGEM + 14, 16.5, { tam: 15, cor: '#ffffff', negrito: true })
  letra(15, true)
  const lc = doc.getTextWidth('Compass ')
  texto('One', MARGEM + 14 + lc, 16.5, { tam: 15, cor: '#fcd34d' })
  texto('ANÁLISE DO MÊS', LARG - MARGEM, 13, { tam: 8.5, cor: AMBAR, negrito: true, alinha: 'right' })
  texto(a.situacao, LARG - MARGEM, 18, { tam: 9, cor: '#c7d0e4', alinha: 'right' })
  texto(a.titulo, MARGEM, 34, { tam: 26, cor: '#ffffff', negrito: true })
  texto(a.frase, MARGEM, 42, { tam: 13, cor: '#ffffff', max: MIOLO })
  const lk = (MIOLO - 2 * 4) / 3
  const kpis: [string, number][] = [['Entrou', a.receitas], ['Saiu', a.despesas], [a.sobrou < -0.005 ? 'Faltou' : 'Sobrou', Math.abs(a.sobrou)]]
  kpis.forEach(([rot, v], i) => {
    const x = MARGEM + i * (lk + 4)
    caixa(x, 46, lk, 19, '#2a3b72', 3, '#4a5b90')
    texto(rot, x + 5, 52.5, { tam: 10, cor: '#d5dcec' })
    texto(reais(v), x + 5, 60.8, { tam: 17, cor: '#ffffff', negrito: true, max: lk - 10 })
  })

  // ── Os cartões ──────────────────────────────────────────────────────
  type Bloco = { icone: string; rotulo: string; titulo: string; frase?: string; corpo: (x: number, y: number, w: number) => number }
  const PAD = 5
  const medirOuDesenhar = (b: Bloco, x: number, y: number, w: number, altura?: number): number => {
    if (altura) caixa(x, y, w, altura, '#ffffff', 4, BORDA)
    caixa(x + PAD, y + PAD, 10, 10, NOITE, 2.6)
    icone(b.icone, x + PAD + 2.2, y + PAD + 2.2, 5.6, AMBAR)
    texto(b.rotulo.toUpperCase(), x + PAD + 13, y + PAD + 3.2, { tam: 7, cor: AMBAR_ESCURO, negrito: true })
    texto(b.titulo, x + PAD + 13, y + PAD + 8.8, { tam: 14, negrito: true, max: w - 2 * PAD - 13 })
    let cy = y + PAD + 13.5
    if (b.frase) cy += paragrafo(b.frase, x + PAD, cy, w - 2 * PAD, { tam: 9.5 }) + 2.5
    cy += b.corpo(x + PAD, cy, w - 2 * PAD)
    return cy - y + PAD
  }
  let y = TOPO + 3
  let pagina = 1
  const novaPagina = () => {
    doc.addPage(); pagina++; fundoDaPagina()
    noite(16)
    rosa(MARGEM - 1, 2.5, 11)
    texto(`Análise do mês · ${a.titulo}`, MARGEM + 13, 9.8, { tam: 11, cor: '#ffffff', negrito: true })
    y = 21
  }
  /** Uma fileira de um ou dois cartões, da mesma altura. */
  const fileira = (...bs: (Bloco | null)[]) => {
    const vivos = bs.filter((b): b is Bloco => !!b)
    if (!vivos.length) return
    const w = (MIOLO - VAO * (vivos.length - 1)) / vivos.length
    seco = true
    const alt = Math.max(...vivos.map(b => medirOuDesenhar(b, 0, 0, w)))
    seco = false
    if (y + alt > ALT - PE) novaPagina()
    vivos.forEach((b, i) => medirOuDesenhar(b, MARGEM + i * (w + VAO), y, w, alt))
    y += alt + VAO
  }

  /** Nome à esquerda, valor à direita e a barra embaixo. */
  const linhaComBarra = (x: number, cy: number, w: number, nome: string, valor: string, parte: number, cor: string) => {
    letra(9.5, true)
    const lv = doc.getTextWidth(valor)
    texto(nome, x, cy + 3.3, { tam: 9.5, max: w - lv - 3 })
    texto(valor, x + w, cy + 3.3, { tam: 9.5, negrito: true, alinha: 'right' })
    barra(x, cy + 4.8, w, 2.4, parte, cor)
    return 9.5
  }
  const linhaDeValor = (x: number, cy: number, w: number, nome: string, valor: string, o: { cor?: string; forte?: boolean } = {}) => {
    letra(9.5, true)
    const lv = doc.getTextWidth(valor)
    texto(nome, x, cy + 3.5, { tam: 9.5, cor: o.forte ? TINTA : TINTA2, negrito: o.forte, max: w - lv - 3 })
    texto(valor, x + w, cy + 3.5, { tam: 9.5, cor: o.cor ?? TINTA, negrito: true, alinha: 'right' })
    return 5.8
  }
  const legenda = (x: number, cy: number, cor: string, s: string) => {
    caixa(x, cy + 0.6, 2.6, 2.6, cor, 0.6)
    texto(s, x + 3.8, cy + 3, { tam: 8.5, cor: TINTA2 })
    letra(8.5)
    return doc.getTextWidth(s) + 8
  }

  if (a.vazio) {
    fileira({ icone: 'ti-chart-pie', rotulo: a.situacao, titulo: 'Nada para analisar ainda', corpo: (x, cy, w) => paragrafo(a.frase, x, cy, w, { tam: 10 }) })
  } else {
    const maiorGrupo = Math.max(...a.gastos.grupos.map(g => g.valor), 1)
    const gastos: Bloco = {
      icone: 'ti-chart-pie', rotulo: 'Para onde foi', titulo: 'O que mais pesou', frase: a.gastos.frase,
      corpo: (x, y0, w) => {
        let cy = y0
        for (const g of a.gastos.grupos) cy += linhaComBarra(x, cy, w, `${g.nome} · ${g.pct}%`, reais(g.valor), g.valor / maiorGrupo, AZUL)
        if (a.despesas > 0.005) {
          cy += 1.5
          const f = a.gastos.pctFixas / 100
          caixa(x, cy, w * f - (f > 0 && f < 1 ? 0.3 : 0), 4, TINTA, 0.8)
          caixa(x + w * f + (f > 0 && f < 1 ? 0.3 : 0), cy, w * (1 - f) - 0.3, 4, '#5b8def', 0.8)
          cy += 6
          cy += linhaDeValor(x, cy, w, `Contas fixas · ${a.gastos.pctFixas}%`, reais(a.gastos.fixas))
          cy += linhaDeValor(x, cy, w, `Gastos variáveis · ${100 - a.gastos.pctFixas}%`, reais(a.gastos.variaveis))
        }
        return cy - y0
      },
    }
    const p = a.plano
    const plano: Bloco | null = p && {
      icone: 'ti-calendar-stats', rotulo: 'Planejado e realizado', titulo: 'Como ficou o plano', frase: p.frase,
      corpo: (x, y0, w) => {
        let cy = y0
        const teto = Math.max(p.receitas.planejado, p.receitas.realizado, p.despesas.planejado, p.despesas.realizado, 1)
        for (const [nome, v, cor] of [['Receitas', p.receitas, VERDE], ['Despesas', p.despesas, LARANJA]] as const) {
          cy += linhaComBarra(x, cy, w, `${nome} · planejado`, reais(v.planejado), v.planejado / teto, '#94a3b8')
          cy += linhaComBarra(x, cy, w, `${nome} · realizado`, reais(v.realizado), v.realizado / teto, cor)
        }
        for (const [tit, lista, cor] of [['Passaram do plano', p.passaram, VERMELHO], ['Abaixo do plano', p.abaixo, VERDE]] as const) {
          if (!lista.length) continue
          texto(tit, x, cy + 4, { tam: 9, cor, negrito: true })
          cy += 6
          for (const g of lista.slice(0, 3)) cy += linhaDeValor(x, cy, w, g.nome, reais(g.valor))
          if (lista.length > 3) { texto(`e mais ${lista.length - 3}`, x, cy + 3, { tam: 8.5, cor: SUAVE }); cy += 4.5 }
          cy += 1
        }
        return cy - y0
      },
    }
    fileira(gastos, plano)
    // As observações vêm na primeira página: é a leitura de quem abre só ela.
    if (a.observacoes.length) fileira({
      icone: 'ti-bulb', rotulo: 'Para pensar', titulo: 'O que vale observar',
      corpo: (x, y0, w) => {
        let cy = y0
        const COR: Record<Observacao['tom'], string> = { bom: VERDE, atencao: AMBAR_ESCURO, neutro: TINTA }
        a.observacoes.forEach((o, i) => {
          if (i) cy += 2
          icone(o.icone, x, cy, 6, COR[o.tom])
          texto(o.titulo, x + 9, cy + 3.8, { tam: 10.5, negrito: true, max: w - 9 })
          cy += 5.2 + paragrafo(o.texto, x + 9, cy + 5.2, w - 9, { tam: 9.5 })
        })
        return cy - y0
      },
    })

    const s = a.saldo
    const saldo: Bloco = {
      icone: 'ti-scale', rotulo: 'Bancos e dinheiro', titulo: 'O seu saldo', frase: s.frase,
      corpo: (x, y0, w) => {
        let cy = y0
        const maior = Math.max(s.inicial, s.final, 1)
        cy += linhaComBarra(x, cy, w, 'Começou o mês com', reais(s.inicial), s.inicial / maior, '#94a3b8')
        cy += linhaComBarra(x, cy, w, a.emAndamento ? 'Hoje tem' : 'Terminou o mês com', reais(s.final), s.final / maior, AZUL) + 1.5
        if (Math.abs(s.investido) > 0.005) cy += linhaDeValor(x, cy, w, s.investido > 0 ? 'Investiu' : 'Resgatou dos investimentos', reais(Math.abs(s.investido)))
        cy += linhaDeValor(x, cy, w, s.guardou < -0.005 ? 'O saldo diminuiu' : 'Guardou', reais(Math.abs(s.guardou)), { forte: true, cor: s.guardou < -0.005 ? VERMELHO : VERDE })
        if (s.meta > 0) {
          cy += 1.5
          cy += linhaComBarra(x, cy, w, 'Quanto queria guardar', reais(s.meta), s.guardou / s.meta, VERDE)
        }
        return cy - y0
      },
    }
    const c = a.comparativo
    const comparativo: Bloco | null = c && {
      icone: 'ti-chart-bar', rotulo: 'Mês a mês', titulo: 'Comparado com antes', frase: c.frase,
      corpo: (x, y0, w) => {
        let cy = y0
        const l = legenda(x, cy, VERDE, 'Entrou'); legenda(x + l, cy, LARANJA, 'Saiu')
        cy += 6
        const teto = Math.max(...c.meses.flatMap(m => [m.receitas, m.despesas]), 1)
        const col = 12, valor = 24, lb = w - col - valor
        for (const m of c.meses) {
          texto(m.rotulo, x, cy + 4.6, { tam: 8.5, negrito: m.ano === a.ano && m.mes === a.mes })
          for (const [i, v, cor] of [[0, m.receitas, VERDE], [1, m.despesas, LARANJA]] as const) {
            const by = cy + i * 3.6
            if (v > 0) caixa(x + col, by + 0.5, Math.max(lb * v / teto, 0.8), 2.6, cor, 0.7)
            texto(reais(v), x + w, by + 2.9, { tam: 8, alinha: 'right', max: valor - 1 })
          }
          cy += 9
        }
        if (c.mudancas.length) {
          texto(`O que mais mudou desde ${c.mesAnterior}`, x, cy + 3.5, { tam: 9, negrito: true, max: w })
          cy += 6
          for (const m of c.mudancas) cy += linhaDeValor(x, cy, w, m.nome, `${reais(Math.abs(m.dif))} a ${m.dif > 0 ? 'mais' : 'menos'}`)
        }
        return cy - y0
      },
    }
    fileira(saldo, comparativo)

    const f = a.cenarios
    if (f) fileira({
      icone: 'ti-route', rotulo: 'Daqui para a frente', titulo: 'Como os próximos meses podem terminar', frase: f.frase,
      corpo: (x, y0, w) => {
        let cy = y0
        const lw = (w - 8) / 3
        f.lista.forEach((k, i) => {
          const cx = x + i * (lw + 4), ativo = k.id === f.escolhido
          caixa(cx, cy, lw, 33, CAIXA, 3, ativo ? TINTA : BORDA)
          texto(k.nome, cx + 4, cy + 5.6, { tam: 10, negrito: true })
          if (ativo) texto('o seu cenário', cx + lw - 4, cy + 5.6, { tam: 7.5, cor: AMBAR_ESCURO, negrito: true, alinha: 'right' })
          texto(`${f.mesDeHoje} termina com`, cx + 4, cy + 10.6, { tam: 8.5, cor: TINTA2 })
          texto(reais(k.fimDoMes), cx + 4, cy + 17, { tam: 15, negrito: true, cor: k.fimDoMes < -0.005 ? VERMELHO : TINTA, max: lw - 8 })
          paragrafo(k.explica, cx + 4, cy + 19.5, lw - 8, { tam: 8 })
        })
        cy += 37
        if (f.meses.length > 1) {
          texto(`Com quanto cada mês pode terminar, no cenário ${f.lista.find(k => k.id === f.escolhido)!.nome.toLowerCase()}`, x, cy + 3.5, { tam: 9, negrito: true, max: w })
          cy += 9
          const alto = 24
          const max = Math.max(...f.meses.map(m => m.valor), 0), min = Math.min(...f.meses.map(m => m.valor), 0)
          const faixa = max - min || 1
          const zero = cy + alto * max / faixa
          const passo = w / f.meses.length, lc2 = Math.min(16, passo * 0.55)
          if (!seco) { doc.setDrawColor('#94a3b8'); doc.setLineWidth(0.25); doc.line(x, zero, x + w, zero) }
          f.meses.forEach((m, i) => {
            const h = alto * Math.abs(m.valor) / faixa, cx = x + passo * i + passo / 2, neg = m.valor < -0.005
            caixa(cx - lc2 / 2, neg ? zero : zero - h, lc2, h, neg ? VERMELHO : AZUL, 1)
            texto(valorCurto(m.valor), cx, neg ? zero + h + 3.6 : zero - h - 1.4, { tam: 9, negrito: true, alinha: 'center', cor: neg ? VERMELHO : TINTA })
            texto(m.rotulo, cx, cy + alto + (min < 0 ? 8.6 : 4.6), { tam: 8.5, alinha: 'center', cor: TINTA2 })
          })
          cy += alto + (min < 0 ? 10 : 6)
        }
        return cy - y0
      },
    })

    seco = true; const an = paragrafo(NOTA_DA_ANALISE, 0, 0, MIOLO, { tam: 8 }); seco = false
    if (y + an > ALT - PE) novaPagina()
    paragrafo(NOTA_DA_ANALISE, MARGEM, y - 1, MIOLO, { tam: 8, cor: SUAVE })
  }

  for (let i = 1; i <= pagina; i++) {
    doc.setPage(i)
    texto(`Feito no Compass One em ${geradoEm.toLocaleDateString('pt-BR')}`, MARGEM, ALT - 5.5, { tam: 8, cor: SUAVE })
    texto(`${i} de ${pagina}`, LARG - MARGEM, ALT - 5.5, { tam: 8, cor: SUAVE, alinha: 'right' })
  }
  return doc
}
