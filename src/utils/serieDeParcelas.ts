/**
 * Mudar a QUANTIDADE de parcelas ao editar a 1ª parcela de uma compra na
 * fatura (06/11/2026, bug relatado pelo Guilherme: compra editada para 6×
 * aparecia só "de 6", sem "1 de 6", e as parcelas não iam para os meses
 * seguintes).
 *
 * A compra nova já nasce em série (`<base>-1` … `<base>-N`, cada uma no mês
 * seguinte). Na EDIÇÃO, o campo "parcelas" só trocava o número da própria
 * linha: uma compra à vista (ou a fixa lançada sozinha) virava "de 6" sem
 * `parcelaAtual` e sem as outras cinco. Aqui a série é refeita a partir da
 * mãe, com as mesmas regras da compra nova:
 *
 * - de 1 para N: a mãe vira a parcela 1 e as 2..N nascem nos meses
 *   seguintes, no mesmo dia (ou no último do mês), não consolidadas, sem
 *   `fixaId` (só a mãe é a fixa daquele mês);
 * - de N para M: as que faltam nascem, as que sobram saem (com a bolinha de
 *   conferida), e todas passam a dizer "de M";
 * - de N para 1: as outras saem e a mãe volta a ser à vista.
 *
 * Uma linha com `parcelas` > 1 e SEM `parcelaAtual` é o defeito acima: conta
 * como à vista, e salvar de novo conserta.
 *
 * A mãe precisa do id `<base>-1`, porque as telas acham a série tirando o
 * `-<número>` do fim. Quando o id não é desse formato (a fixa lançada
 * sozinha, `fixa-<cat>-2026-11`, cujo "-11" daria colisão com a fixa de
 * dezembro), a mãe ganha `<novoBase>-1` e a bolinha de conferida vai junto.
 */
import { diaNoMes } from './diasDaFatura'

type Lanc = { id: string; parcelas?: number; parcelaAtual?: number; consolidado?: boolean; fixaId?: string }
type Mes<L> = { lancamentos: Record<number, L[]>; conferidos?: Record<string, boolean> }

export function chaveDoMes(contaId: string, ano: number, mes: number) {
  return `${contaId}-${ano}-${String(mes + 1).padStart(2, '0')}`
}

/** Está numa série de verdade (tem o número da parcela)? */
export function emSerie(l: { parcelas?: number; parcelaAtual?: number }): boolean {
  return (l.parcelas ?? 1) > 1 && (l.parcelaAtual ?? 0) >= 1
}

export function refazerSerieDeParcelas<L extends Lanc, M extends Mes<L>>(
  dados: Record<string, M>,
  o: {
    contaId: string
    /** Mês da fatura em que a mãe está (0–11). */
    ano: number; mes: number
    /** Id da mãe ANTES desta gravação, já gravada com os campos novos. */
    idMae: string
    /** A mãe como estava antes da edição (para saber a série antiga). */
    antes: { parcelas?: number; parcelaAtual?: number }
    /** Quantidade nova. */
    n: number
    /** Base nova, usada quando o id da mãe não é `<base>-1`. */
    novoBase: string
    /** Mês vazio, para o mês da parcela que ainda não tem nada. */
    vazio: M
  },
): Record<string, M> {
  const kMae = chaveDoMes(o.contaId, o.ano, o.mes)
  const dmMae = dados[kMae]
  if (!dmMae) return dados
  let diaMae = -1
  let mae: L | undefined
  for (const [d, lista] of Object.entries(dmMae.lancamentos)) {
    const achou = (lista ?? []).find(l => l.id === o.idMae)
    if (achou) { diaMae = parseInt(d); mae = achou; break }
  }
  if (!mae) return dados
  if (emSerie(o.antes) && (o.antes.parcelaAtual ?? 1) !== 1) return dados // só a mãe refaz

  const nAntes = emSerie(o.antes) ? o.antes.parcelas! : 1
  const n = Math.max(1, Math.floor(o.n))
  const consertar = !emSerie(o.antes) && (mae.parcelas ?? 1) > 1
  if (nAntes === n && !consertar && (n === 1 || mae.parcelaAtual === 1)) return dados

  // Id da mãe no formato da série.
  const baseAtual = o.idMae.replace(/-\d+$/, '')
  const idOk = o.idMae === `${baseAtual}-1`
  const base = emSerie(o.antes) || idOk ? baseAtual : o.novoBase
  const idNovo = `${base}-1`

  const novaMae: L = {
    ...mae, id: idNovo,
    parcelas: n > 1 ? n : undefined,
    parcelaAtual: n > 1 ? 1 : undefined,
  }
  let conferidosMae = dmMae.conferidos
  if (idNovo !== o.idMae && conferidosMae?.[o.idMae] !== undefined) {
    const { [o.idMae]: marca, ...resto } = conferidosMae
    conferidosMae = { ...resto, [idNovo]: marca }
  }
  let result: Record<string, M> = {
    ...dados,
    [kMae]: {
      ...dmMae,
      ...(conferidosMae ? { conferidos: conferidosMae } : {}),
      lancamentos: {
        ...dmMae.lancamentos,
        [diaMae]: dmMae.lancamentos[diaMae].map(l => l.id === o.idMae ? novaMae : l),
      },
    },
  }

  for (let p = 2; p <= Math.max(nAntes, n); p++) {
    let m = o.mes + (p - 1), a = o.ano
    while (m > 11) { m -= 12; a++ }
    const k = chaveDoMes(o.contaId, a, m)
    const id = `${base}-${p}`
    const dm = result[k] ?? o.vazio
    let existe = false
    const lancs: Record<number, L[]> = {}
    for (const [d, lista] of Object.entries(dm.lancamentos)) {
      lancs[parseInt(d)] = (lista ?? []).flatMap(l => {
        if (l.id !== id) return [l]
        existe = true
        return p > n ? [] : [{ ...l, parcelas: n, parcelaAtual: p }]
      })
    }
    let conferidos = dm.conferidos
    if (p > n && conferidos?.[id] !== undefined) {
      const { [id]: _fora, ...resto } = conferidos
      void _fora
      conferidos = resto
    }
    if (!existe && p <= n) {
      const dP = diaNoMes(diaMae, a, m)
      const { fixaId: _fixa, ...semFixa } = novaMae
      void _fixa
      const nova = { ...semFixa, id, parcelas: n, parcelaAtual: p, consolidado: false } as L
      lancs[dP] = [...(lancs[dP] ?? []), nova]
      // Compra conferida: a parcela nova nasce conferida (alternarConferidaDaCompra).
      if (conferidosMae?.[idNovo] === true) conferidos = { ...(conferidos ?? {}), [id]: true }
    }
    if (!existe && p > n) continue
    result = { ...result, [k]: { ...dm, ...(conferidos ? { conferidos } : {}), lancamentos: lancs } }
  }
  return result
}

/**
 * A bolinha de conferida vale para a COMPRA inteira (06/11/2026, Guilherme:
 * "uma compra no crédito parcelada que já foi confirmada, as outras parcelas
 * já devem aparecer confirmadas também"). Marcar ou desmarcar qualquer
 * parcela marca ou desmarca todas, cada uma no mês da fatura dela. Revê o
 * "a parcela de cada mês se confere à parte" de 28/10. Compra à vista (ou o
 * "de N" sem número, o defeito de antes) marca só ela.
 */
export function alternarConferidaDaCompra<L extends Lanc, M extends Mes<L>>(
  dados: Record<string, M>,
  o: { contaId: string; ano: number; mes: number; l: L; vazio: M },
): Record<string, M> {
  const kAqui = chaveDoMes(o.contaId, o.ano, o.mes)
  const marcar = (dados[kAqui]?.conferidos?.[o.l.id]) !== true
  const alvos: Array<{ k: string; id: string }> = []
  if (emSerie(o.l)) {
    const base = o.l.id.replace(/-\d+$/, '')
    for (let p = 1; p <= o.l.parcelas!; p++) {
      let m = o.mes + (p - o.l.parcelaAtual!), a = o.ano
      while (m < 0) { m += 12; a-- }
      while (m > 11) { m -= 12; a++ }
      alvos.push({ k: chaveDoMes(o.contaId, a, m), id: `${base}-${p}` })
    }
  } else {
    alvos.push({ k: kAqui, id: o.l.id })
  }
  let result = dados
  for (const { k, id } of alvos) {
    const dm = result[k]
    // Só onde a parcela existe (a de outro mês pode ter sido excluída).
    const existe = !!dm && Object.values(dm.lancamentos).some(lista => (lista ?? []).some(x => x.id === id))
    if (!existe) continue
    const atual = { ...(dm.conferidos ?? {}) }
    if (marcar) atual[id] = true
    else delete atual[id]
    result = { ...result, [k]: { ...dm, conferidos: atual } }
  }
  return result
}

/**
 * Marcas de antes da regra acima (21/11/2026, relatado pelo Guilherme: "na
 * conferência da parcela 1, as outras já deveriam ficar marcadas"). A
 * parcela conferida ANTES de 06/11 ficou com a bolinha sozinha, e as
 * seguintes seguiam sem ela. Ao carregar, a compra parcelada com alguma
 * parcela conferida passa a ter TODAS conferidas, cada uma no mês dela, e
 * isso volta ao banco na gravação. Desmarcar segue tirando de todas, então
 * na carga seguinte nada volta. Devolve o MESMO mapa quando nada muda (a
 * gravação por mês compara por identidade). Chave `<conta>-AAAA-MM`.
 */
export function propagarConferidasDasCompras<M>(mapa: Record<string, M>): Record<string, M> {
  type MesC = { lancamentos?: Record<string, Array<{ id: string; parcelas?: number; parcelaAtual?: number }> | undefined>; conferidos?: Record<string, boolean> }
  const serieDe = (k: string, l: { id: string; parcelas?: number; parcelaAtual?: number }) =>
    emSerie(l) ? `${k.slice(0, -8)}|${l.id.replace(/-\d+$/, '')}|${l.parcelas}` : null
  const conferidas = new Set<string>()
  for (const [k, dm] of Object.entries(mapa)) {
    const m = dm as unknown as MesC
    if (!m?.lancamentos || !m.conferidos) continue
    for (const lista of Object.values(m.lancamentos)) for (const l of lista ?? []) {
      const s = m.conferidos[l.id] === true ? serieDe(k, l) : null
      if (s) conferidas.add(s)
    }
  }
  if (conferidas.size === 0) return mapa
  let out: Record<string, M> | null = null
  for (const [k, dm] of Object.entries(mapa)) {
    const m = dm as unknown as MesC
    if (!m?.lancamentos) continue
    let novos: Record<string, boolean> | null = null
    for (const lista of Object.values(m.lancamentos)) for (const l of lista ?? []) {
      if (m.conferidos?.[l.id] === true) continue
      const s = serieDe(k, l)
      if (s && conferidas.has(s)) { novos ??= { ...(m.conferidos ?? {}) }; novos[l.id] = true }
    }
    if (novos) { out ??= { ...mapa }; out[k] = { ...(m as object), conferidos: novos } as unknown as M }
  }
  return out ?? mapa
}

/**
 * "Desmarcar todas" da fatura (02/12/2026, Guilherme: "deselecionar os
 * conferidos caso o usuário queira conferir do zero"). Tira as bolinhas da
 * fatura na tela; a compra parcelada perde a marca em TODAS as parcelas,
 * como no toque de uma bolinha (senão `propagarConferidasDasCompras` a
 * marcaria de novo ao carregar). Devolve, por mês mexido, as marcas de antes,
 * para o Desfazer. Nenhum número muda.
 */
export function desmarcarConferidasDaFatura<L extends Lanc, M extends Mes<L>>(
  dados: Record<string, M>,
  o: { contaId: string; ano: number; mes: number },
): { dados: Record<string, M>; antes: Record<string, Record<string, boolean> | undefined>; compras: number } {
  const kAqui = chaveDoMes(o.contaId, o.ano, o.mes)
  const dm = dados[kAqui]
  const antes: Record<string, Record<string, boolean> | undefined> = {}
  if (!dm?.conferidos) return { dados, antes, compras: 0 }
  const tirar = new Map<string, Set<string>>()
  const add = (k: string, id: string) => { if (!tirar.has(k)) tirar.set(k, new Set()); tirar.get(k)!.add(id) }
  let compras = 0
  for (const lista of Object.values(dm.lancamentos)) for (const l of lista ?? []) {
    if (dm.conferidos[l.id] !== true) continue
    compras++
    add(kAqui, l.id)
    if (!emSerie(l)) continue
    const base = l.id.replace(/-\d+$/, '')
    for (let p = 1; p <= l.parcelas!; p++) {
      let m = o.mes + (p - l.parcelaAtual!), a = o.ano
      while (m < 0) { m += 12; a-- }
      while (m > 11) { m -= 12; a++ }
      add(chaveDoMes(o.contaId, a, m), `${base}-${p}`)
    }
  }
  if (compras === 0) return { dados, antes, compras: 0 }
  let result = dados
  for (const [k, ids] of tirar) {
    const d = result[k]
    if (!d?.conferidos || ![...ids].some(id => d.conferidos![id] === true)) continue
    antes[k] = d.conferidos
    const novo = { ...d.conferidos }
    for (const id of ids) delete novo[id]
    result = { ...result, [k]: { ...d, conferidos: novo } }
  }
  return { dados: result, antes, compras }
}

/** Desfazer do "Desmarcar todas": devolve as marcas de antes, mês a mês. */
export function voltarConferidas<M extends { conferidos?: Record<string, boolean> }>(
  dados: Record<string, M>,
  antes: Record<string, Record<string, boolean> | undefined>,
): Record<string, M> {
  let result = dados
  for (const [k, conf] of Object.entries(antes)) {
    const d = result[k]
    if (!d) continue
    // Marca feita DEPOIS do desmarcar também fica.
    result = { ...result, [k]: { ...d, conferidos: { ...(conf ?? {}), ...(d.conferidos ?? {}) } } }
  }
  return result
}

/**
 * Tira a compra parcelada INTEIRA, a partir de qualquer parcela. `ano`/`mes`
 * são os do mês em que a parcela está GRAVADA (o da compra), não os do
 * vencimento: até 29/12/2026 a tela mandava o do vencimento, e no cartão que
 * vence no mês seguinte ao fechamento "Excluir" não apagava nenhuma parcela.
 */
export function excluirSerieDeParcelas<L extends Lanc, M extends Mes<L>>(
  dados: Record<string, M>, o: { contaId: string; ano: number; mes: number; l: L },
): Record<string, M> {
  const base = o.l.id.replace(/-\d+$/, '')
  let saida = dados
  for (let p = 1; p <= (o.l.parcelas ?? 1); p++) {
    const d = new Date(o.ano, o.mes + p - (o.l.parcelaAtual ?? 1), 1)
    const k = chaveDoMes(o.contaId, d.getFullYear(), d.getMonth())
    const dm = saida[k]
    if (!dm?.lancamentos) continue
    const id = `${base}-${p}`
    if (!Object.values(dm.lancamentos).some(ls => (ls ?? []).some(l => l.id === id))) continue
    saida = { ...saida, [k]: { ...dm, lancamentos: Object.fromEntries(Object.entries(dm.lancamentos).map(([dia, ls]) => [dia, (ls ?? []).filter(l => l.id !== id)])) } }
  }
  return saida
}
