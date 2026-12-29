import { ehFixaProgramada } from './fixaNoCartao'
import type { Conta, Categoria, PlanoAnoData } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import { mkCatReal, type CatReal, type Lanc } from '../components/acompanhamento/AcShared'
import { catKey, norm, ehTransferencia } from '../components/acompanhamento/evolucaoCalcs'
import { resolverFixaDoMes, dadosBancariosDoMes } from './fixasDoMes'
import { diaEfetivoFixa } from './diaDaFixa'
import { valorFixaNoMes } from './valorFixa'
import { maeDe, somaNaMae } from './categoriaMae'

/**
 * Realizado do mês por categoria — a única fonte para "quanto entrou e quanto
 * saiu neste mês".
 *
 * Vivia dentro do RadarFinanceiro, enquanto a Revisão Mensal tinha o próprio
 * cálculo (`lancadoPorCatMes`). Os dois somavam a mesma coisa por caminhos
 * diferentes e discordavam em silêncio:
 *
 *   - receita sem linha no plano: o Radar contava (extraCats), a Revisão não
 *   - linha do plano de categoria excluída: a Revisão contava, o Radar não
 *   - categoria com nome de cartão: só o Radar excluía
 *
 * Function pura de propósito: quem chama decide o useMemo e as dependências.
 */
export function construirRealizadoMes(params: {
  ano: number
  mes: number
  extratoData: Record<string, DadosMes>
  faturaData: Record<string, unknown>
  contas: Conta[]
  categorias: Categoria[]
  planoAno: PlanoAnoData | undefined
}): { saidasMap: Record<string, CatReal>; entradasMap: Record<string, CatReal> } {
  const { ano, mes, extratoData, faturaData, contas, categorias } = params
  const dadosAno = params.planoAno
  const mesStr = String(mes + 1).padStart(2, '0')
  const totalDias = new Date(ano, mes + 1, 0).getDate()

    const saidas:  Record<string, CatReal> = {}
    const entradas: Record<string, CatReal> = {}
    const sufixo = `-${ano}-${mesStr}`

    // catKey normaliza nome/variante: "Civic " e "Civic" viram a mesma chave
    const rKey = catKey

    function resolverSub(nome: string, tipo: 'saida' | 'entrada', sub?: string): string | undefined {
      if (norm(sub)) return norm(sub)
      // Com a categoria mãe cadastrada, lançamento sem variante é DELA — não
      // se infere a variante única (utils/categoriaMae).
      if (maeDe(nome, tipo, categorias)) return undefined
      const variantes = categorias.filter(
        (c: Categoria) => norm(c.nome) === norm(nome) && c.tipo === tipo && c.ativa && norm(c.descricao)
      )
      return variantes.length === 1 ? norm(variantes[0].descricao) : undefined
    }

    /**
     * A chave do lançamento, e a variante que ele leva para o detalhe quando
     * soma na mãe. Variante variável de uma categoria mãe vai para a chave da
     * mãe ("Academia"), guardando "Martin"; fixa e categoria sem mãe ficam na
     * chave própria, como sempre. Pedido do Guilherme em 09/10/2026.
     */
    function chaveDe(nome: string, tipo: 'saida' | 'entrada', sub: string | undefined): { k: string; variante?: string } {
      if (sub && somaNaMae(nome, sub, tipo, categorias)) return { k: rKey(nome), variante: sub }
      return { k: rKey(nome, sub) }
    }

    const getSaida   = (k: string) => { if (!saidas[k])   saidas[k]  = mkCatReal(); return saidas[k] }
    const getEntrada = (k: string) => { if (!entradas[k]) entradas[k] = mkCatReal(); return entradas[k] }

    for (const [key, dados] of Object.entries(extratoData)) {
      if (!key.endsWith(sufixo)) continue
      const isDinheiroKey = key.startsWith('dinheiro')
      if (!isDinheiroKey && !contas.some(c => key.startsWith(c.id))) continue
      if (!isDinheiroKey && contas.some(c => c.tipo === 'cartao' && key.startsWith(c.id))) continue
      const dm = dados as DadosMes

      for (let d = 1; d <= totalDias; d++) {
        for (const l of dm.lancamentos?.[d] ?? []) {
          // Transferência entre contas próprias fica FORA do realizado: o
          // dinheiro só trocou de conta, não é receita nem despesa. O que ela
          // move aparece no saldo inicial e final das contas — que é o que
          // precisa bater entre o Radar e o extrato. Aqui dentro a pergunta é
          // outra: quanto foi realizado contra o que estava planejado.
          if (ehTransferencia(l.categoria)) continue
          // O rendimento informado no investimento também não é receita (utils/investimentos).
          if ((l as { rendimento?: boolean }).rendimento) continue
          const fonte = isDinheiroKey ? 'dinheiro' : (l.formaPagamento === 'dinheiro' ? 'dinheiro' : 'banco')
          const sub   = resolverSub(l.categoria, l.tipo === 'saida' ? 'saida' : 'entrada',
            (l as { subCategoria?: string }).subCategoria)
          const tipoL = l.tipo === 'saida' ? 'saida' : 'entrada'
          const { k, variante } = chaveDe(l.categoria, tipoL, sub)
          if (l.tipo === 'saida') {
            const c = getSaida(k)
            c.total += l.valor
            if (fonte === 'dinheiro') c.totalDinheiro += l.valor; else c.totalBanc += l.valor
            c.lancamentos.push({ dia:d, descricao:l.descricao, valor:l.valor, sub:l.formaPagamento, fonte, ...(variante ? { variante } : {}),
              ref: { tela:'extrato', contaId: key.slice(0, -sufixo.length), ano, mes, dia:d, id:l.id } })
          } else {
            const c = getEntrada(k)
            c.total += l.valor
            if (fonte === 'dinheiro') c.totalDinheiro += l.valor; else c.totalBanc += l.valor
            c.lancamentos.push({ dia:d, descricao:l.descricao, valor:l.valor, sub:l.formaPagamento, fonte, ...(variante ? { variante } : {}),
              ref: { tela:'extrato', contaId: key.slice(0, -sufixo.length), ano, mes, dia:d, id:l.id } })
          }
        }
      }

    }

    // Fixas sao do MES, nao da conta: somadas uma vez so, fora do laco.
    // Ver utils/fixasDoMes — antes cada conta bancaria somava de novo.
    const ehDeCartao = (key: string) => contas.some(c => c.tipo === 'cartao' && key.startsWith(c.id))
    const chavesDeBanco = Object.keys(extratoData).filter(k => k.endsWith(sufixo) && !ehDeCartao(k))
    const dmsBanco = dadosBancariosDoMes(
      extratoData as Record<string, DadosMes>,
      sufixo,
      ehDeCartao,
    )
    // SEM filtro de "ativa": se a fixa esta marcada como paga, o dinheiro saiu
    // da conta. Desativar a categoria depois nao desfaz o pagamento — com o
    // filtro, essa saida existia no extrato e nao virava linha nenhuma aqui, e
    // o total de despesas ficava abaixo da saida da conta. Sem cadastro ativo
    // a linha cai em "Outras", que e onde ela tem de aparecer.
    //
    // O valor sai de valorFixaNoMes, a MESMA funcao que saldoConta usa para
    // debitar a conta. Antes havia duas contas: aqui so por nome/variante, la
    // por id primeiro. Com plano antigo as duas achavam linhas diferentes e
    // discordavam em silencio. valorFixaNoMes ja casa contra o plano resolvido,
    // entao "Financiamento · Casa" continua achando a linha certa.
    for (const fixaCat of categorias.filter((c: Categoria) => c.fixa)) {
      const { consolidada, override } = resolverFixaDoMes(fixaCat.id, dmsBanco)
      if (!consolidada) continue
      const val = valorFixaNoMes(fixaCat, dadosAno, mes, categorias, override)
      if (val <= 0) continue
      const fixaSub = resolverSub(fixaCat.nome, fixaCat.tipo as 'saida' | 'entrada', fixaCat.descricao)
      const alvo = fixaCat.tipo === 'saida' ? getSaida(rKey(fixaCat.nome, fixaSub)) : getEntrada(rKey(fixaCat.nome, fixaSub))
      alvo.total += val; alvo.totalBanc += val
      // O dia e a conta em que ela foi paga, só para mostrar e abrir a edição
      // (29/12/2026); antes toda fixa aparecia no dia 1.
      const pagaEm = chavesDeBanco.find(k => (extratoData[k] as DadosMes).fixasConsolidadas?.[fixaCat.id] === true)!
      const dmFixa = extratoData[pagaEm] as DadosMes
      const dia = diaEfetivoFixa({ id: fixaCat.id, diaVencimento: fixaCat.diaVencimento ?? 1 }, dmFixa.fixasMovidas,
        fixaCat.formaPagamento === 'automatico', mes, ano, totalDias)
      const descricao = dmFixa.fixasDescOverride?.[fixaCat.id]?.trim() || fixaCat.nome
      alvo.lancamentos.push({ dia, descricao, valor:val, sub:'automático', fonte:'banco',
        ref: { tela:'extrato', contaId: pagaEm.slice(0, -sufixo.length), ano, mes, dia, fixaId: fixaCat.id } })
    }

    const fat = faturaData as Record<string, { conferidos?: Record<string, boolean>; lancamentos: Record<number, { id?: string; fixaId?: string; tipo: string; categoria: string; subCategoria?: string; descricao?: string; valor: number; parcelas?: number; parcelaAtual?: number; diaCompra?: number; mesCompra?: number }[]> }>
    for (const card of contas.filter(c => c.tipo === 'cartao')) {
      const billingOff = (card.diaVencimento ?? 1) < (card.diaFechamento ?? 1) ? 1 : 0
      let pMes = mes - billingOff, pAno = ano
      if (pMes < 0) { pMes += 12; pAno-- }
      const pMesStr = String(pMes + 1).padStart(2, '0')
      const key = `${card.id}-${pAno}-${pMesStr}`
      const dm = fat[key]
      if (!dm) continue
      const pTotalDias = new Date(pAno, pMes + 1, 0).getDate()
      for (let d = 1; d <= pTotalDias; d++) {
        for (const l of dm.lancamentos?.[d] ?? []) {
          // A parcela só vai para o histórico ("2 de 6"); nenhum total a lê.
          // `compra` (cartão + id base) deixa renomear a compra em todas as
          // parcelas a partir do plano (utils/renomearCompra).
          const parcela = (l.parcelas ?? 1) > 1 && l.parcelaAtual
            ? { atual: l.parcelaAtual, total: l.parcelas!, ...(l.id ? { compra: { contaId: card.id, base: l.id.replace(/-\d+$/, '') } } : {}) }
            : undefined
          const sub = resolverSub(l.categoria, 'saida', l.subCategoria)
          const { k, variante } = chaveDe(l.categoria, 'saida', sub)
          // A data mostrada é a da COMPRA, a mesma da tela do cartão. A compra
          // lançada com data de outro mês fica gravada no dia em que foi
          // lançada, e o Radar mostrava esse dia: a Netflix de 20/09 lançada
          // em 28/10 aparecia "28/10" aqui e "20/09" na fatura (30/10/2026,
          // relatado pelo Guilherme). Sem a data gravada, o dia da fatura.
          const diaMostrado = l.diaCompra ?? d
          const mesMostrado = l.mesCompra ?? pMes
          const daVariante = { ...(variante ? { variante } : {}), ...(mesMostrado !== mes ? { mesFatura: mesMostrado } : {}) }
          const ref = l.id ? { ref: { tela: 'fatura' as const, contaId: card.id, ano, mes, dia: d, id: l.id } } : {}
          // A fixa que o app lança sozinho na fatura só é realizado depois de
          // conferida (a bolinha), a regra de 05/11/2026 que só a tela da
          // fatura seguia (28/11/2026, Guilherme: "realizado é somente o que
          // já foi pago, lançado e confirmado"). Fica em `programado`, que a
          // previsão soma de volta: ela já está na fatura (`totalFatura`).
          if (l.tipo === 'entrada' && ehFixaProgramada({ id: l.id ?? '', fixaId: l.fixaId }, dm.conferidos)) {
            const c = getSaida(k)
            c.programado = (c.programado ?? 0) + l.valor
            continue
          }
          if (l.tipo === 'entrada') {
            const c = getSaida(k)
            c.total += l.valor; c.totalCart += l.valor
            c.lancamentos.push({ dia:diaMostrado, descricao:l.descricao??l.categoria, valor:l.valor, sub:card.apelido??card.nome, fonte:'cartao', parcela, ...daVariante, ...ref })
          } else if (l.tipo === 'saida') {
            // Estorno: abate da categoria de saída
            const c = getSaida(k)
            c.total -= l.valor; c.totalCart -= l.valor
            c.lancamentos.push({ dia:diaMostrado, descricao:l.descricao??l.categoria, valor:-l.valor, sub:card.apelido??card.nome, fonte:'cartao', parcela, ...daVariante, ...ref })
          }
        }
      }

    }

    // Em ordem de data: a compra de setembro que caiu na fatura de outubro vem
    // antes dos dias de outubro (o mês conta da distância até o mês do Radar).
    const ordem = (l: Lanc) => (((l.mesFatura ?? mes) - mes + 18) % 12) * 100 + l.dia
    for (const c of Object.values(saidas))   c.lancamentos.sort((a,b) => ordem(a)-ordem(b))
    for (const c of Object.values(entradas))  c.lancamentos.sort((a,b) => ordem(a)-ordem(b))

    return { saidasMap: saidas, entradasMap: entradas }
}
