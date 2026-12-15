import { useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { COR } from '../../utils/cores'
import { faturasDoMes } from '../../utils/faturasDoResumo'
import type { MesRef } from '../../utils/lancarPorMes'
import { nomeDaConta } from '../../utils/nomeDaConta'
import { Cartao, Etiqueta, Linha, TituloCartao, Valor } from '../mobile/ui'
import { M, mostrar } from '../mobile/estilo'

const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']

/**
 * "Cartões" no Resumo (15/12/2026): a fatura em aberto de cada cartão e, entre
 * o fechamento e o vencimento, a fechada. Os números são os de Lançamentos >
 * Cartão (utils/faturasDoResumo). Tocar abre a fatura.
 * `embutido` (15/12/2026, pedido do Guilherme): no Resumo do mês corrente o
 * quadro saiu da lista e abre pelo total das faturas no topo (FaturasTopo),
 * sem o título, que o topo já mostra.
 */
export default function CartoesCard({ oculto, onAbrir, embutido, mes }: { oculto: boolean; onAbrir: () => void; embutido?: boolean; mes?: MesRef }) {
  const { contas, faturaData, extratoData } = useApp()
  // Desde 15/12/2026 (pedido do Guilherme), as faturas que VENCEM no mês do
  // Resumo, sem as pagas; a vencida não paga fica no mês dela.
  const h = new Date()
  const alvo = mes ?? { ano: h.getFullYear(), mes: h.getMonth() }
  const faturas = useMemo(() => faturasDoMes(contas, faturaData, alvo, new Date(), extratoData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contas, faturaData, extratoData, alvo.ano, alvo.mes])
  if (!contas.some(c => c.tipo === 'cartao')) return null
  const total = faturas.reduce((t, f) => t + f.total, 0)

  return (
    <Cartao>
      {faturas.length === 0 && <div style={{ fontSize: 15, color: COR.textoSuave }}>Nenhuma fatura a pagar neste mês.</div>}
      {!embutido && <TituloCartao icone="ti-credit-card" rotulo="Faturas" direita={<Valor>{mostrar(total, oculto)}</Valor>}>Cartões</TituloCartao>}
      {faturas.map((f, i) => (
        <Linha key={`${f.cartao.id}-${f.situacao}`} primeira={i === 0} onClick={onAbrir}
          icone={f.cartao.icone || <i className="ti ti-credit-card" style={{ color: COR.azul }} />} cor={f.cartao.cor || COR.azul}
          titulo={nomeDaConta(f.cartao, contas)}
          legenda={<>Fatura de {MESES[f.venc.mes]} · vence {String(f.dia).padStart(2, '0')}/{String(f.venc.mes + 1).padStart(2, '0')}</>}
          direita={
            <div style={{ display: 'grid', justifyItems: 'end', gap: 4, flexShrink: 0 }}>
              <span style={{ fontSize: M.corpo, fontWeight: 700, color: COR.texto, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {mostrar(f.total, oculto)}
              </span>
              {f.situacao === 'vencida'
                ? <Etiqueta cor={COR.erroTexto} fundo={COR.erroFundo}>Vencida</Etiqueta>
                : f.situacao === 'fechada'
                  ? <Etiqueta cor={COR.erroTexto} fundo={COR.erroFundo}>Fechada</Etiqueta>
                  : <Etiqueta cor={COR.sucessoTexto} fundo={COR.sucessoFundo}>Aberta</Etiqueta>}
            </div>
          } />
      ))}
    </Cartao>
  )
}
