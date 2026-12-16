import React from 'react'
import type { Categoria } from '../../context/AppContext'
import { iconeCategoria, buscarCategoria } from '../../utils/categoriaIcone'
import {
  COR, fmt, diaSemanaLongo, lancLabel, compararNaFatura,
  type Lancamento, type DadosMes,
} from './FcShared'
import { grupoDoLanc } from './fcRotulo'
import { IconeCat } from '../IconeCat'
import { BolinhaConferido, DesmarcarConferidas } from './FcConferir'
import { textoQtdCompras, estaConferido } from '../../utils/conferirFatura'
import { avisoFixaSemDia } from '../../utils/fixaNoCartao'
import { useToast } from '../Toast'
import { BotaoMais } from '../novoLancamentoExtrato/NleExtratoMobile'
import { FONTE_TITULO } from '../mobile/estilo'
import { BlocoProgramadas, EtiquetaTipo } from './FcProgramadas'

type Props = {
  mesDados: DadosMes
  totalDias: number
  purchaseMes: number
  purchaseAno: number
  diaFechamento: number
  editandoId: string | null
  categorias: Categoria[]
  editarLancamento: (dia: number, l: Lancamento) => void
  /** Fixas programadas (data depois de hoje), fora da lista e do total. */
  programadas: { dia: number; l: Lancamento }[]
  /** Compra nova já com a data do dia (o "+" do título do dia). */
  novaNoDia: (dc: number, mc: number, ac: number) => void
  excluir: (dia: number, id: string) => void
  setDiaSel: React.Dispatch<React.SetStateAction<number>>
  updateMes: (fn: (prev: DadosMes) => DadosMes) => void
  /** Bolinha de conferida: vale para todas as parcelas da compra (utils/serieDeParcelas). */
  alternarConferida: (l: Lancamento) => void
  /** "Desmarcar todas" as bolinhas da fatura (FcConferir). */
  conferirDoZero: { conferidas: number; onDesmarcar: () => void; onDesfazer: (() => void) | null }
}

export default function FcDesktopLeft({
  mesDados, totalDias, purchaseMes, purchaseAno,
  diaFechamento,
  editandoId, categorias,
  editarLancamento, programadas, novaNoDia, excluir, setDiaSel, alternarConferida, conferirDoZero,
}: Props) {
  const { toast } = useToast()
  // Fixa lançada sozinha sem dia cadastrado: avisa ao conferir (utils/fixaNoCartao).
  const conferir = (l: Lancamento) => {
    const marcando = !estaConferido(mesDados, l.id)
    alternarConferida(l)
    const aviso = marcando ? avisoFixaSemDia(l, categorias) : null
    if (aviso) toast(aviso, 'info')
  }
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Por data da compra, a mais recente no topo, agrupada por dia (sem acordeão:
          tudo à vista para conferir contra a fatura do banco). */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 16px' }}>
        {(conferirDoZero.conferidas > 0 || conferirDoZero.onDesfazer) && (
          <div style={{ marginBottom: 12 }}><DesmarcarConferidas {...conferirDoZero} /></div>
        )}
        <BlocoProgramadas programadas={programadas} categorias={categorias}
          onAbrir={(dia, l) => { editarLancamento(dia, l); setDiaSel(dia) }} onConferir={conferir} />
        {(() => {
          const itens: Array<{ dia: number; dc: number; mc: number; ac: number; l: Lancamento }> = []
          for (let d = 1; d <= totalDias; d++) {
            for (const l of (mesDados.lancamentos[d] ?? [])) {
              itens.push({
                dia: d,
                dc: l.diaCompra ?? d,
                mc: l.mesCompra ?? purchaseMes,
                ac: l.anoCompra ?? purchaseAno,
                l,
              })
            }
          }

          if (itens.length === 0) {
            if (programadas.length > 0) return null
            return (
              <div style={{ textAlign: 'center', color: 'rgba(255,255,255,.8)', padding: 40, fontSize: 14 }}>
                Nenhum lançamento nesta fatura.
              </div>
            )
          }

          itens.sort(compararNaFatura)
          // Agrupadas por DIA DA COMPRA, como os dias do Banco (24/10/2026, pedido do
          // Guilherme): título "dd/mm semana" com o total do dia e um card com borda.
          const grupos: Array<{ dc: number; mc: number; ac: number; itens: typeof itens }> = []
          for (const it of itens) {
            const g = grupos[grupos.length - 1]
            if (g && g.dc === it.dc && g.mc === it.mc && g.ac === it.ac) g.itens.push(it)
            else grupos.push({ dc: it.dc, mc: it.mc, ac: it.ac, itens: [it] })
          }

          return (<>
          {/* "N de M conferidas" saiu (29/10/2026, Guilherme: "não vejo
              funcionalidade"); fica a bolinha de cada compra. */}
          {grupos.map(g => {
            const totalDia = g.itens.reduce((a, { l }) => a + (l.tipo === 'entrada' ? l.valor : -l.valor), 0)
            return (
            <section key={`${g.ac}-${g.mc}-${g.dc}`} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 4px 8px' }}>
                <span style={{ fontFamily: FONTE_TITULO, fontSize: 21, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
                  {String(g.dc).padStart(2, '0')}/{String(g.mc + 1).padStart(2, '0')}{g.ac !== purchaseAno ? `/${g.ac}` : ''}
                </span>
                <span style={{ fontSize: 15, fontWeight: 500, color: 'rgba(255,255,255,.8)', flex: 1 }}>
                  {diaSemanaLongo(g.dc, g.mc, g.ac)} · {textoQtdCompras(g.itens.length)}
                </span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', fontVariantNumeric: 'tabular-nums' }}>
                  total <b style={{ color: '#fff' }}>{fmt(totalDia)}</b>
                </span>
                <BotaoMais rotulo={`Lançar compra em ${String(g.dc).padStart(2, '0')}/${String(g.mc + 1).padStart(2, '0')}`}
                  onClick={() => novaNoDia(g.dc, g.mc, g.ac)} />
              </div>
            <div style={{ background: COR.branco, borderRadius: 16,
              border: '1px solid var(--cx-borda)', overflow: 'hidden' }}>
            {g.itens.map(({ dia, dc, mc, ac, l }, idx) => {
              const catVisual = iconeCategoria(categorias, l.categoria)
              const emEdicao  = editandoId === l.id
              // O acordeao antigo separava as compras posteriores ao fechamento com um
              // divisor. Numa lista unica por data isso nao cabe, entao a
              // informacao vira marcador na propria linha — ela nao podia se perder.
              const posFechamento = ac > purchaseAno
                || (ac === purchaseAno && mc > purchaseMes)
                || (ac === purchaseAno && mc === purchaseMes && dc >= diaFechamento)
              return (
                <div key={l.id}
                  onClick={() => { editarLancamento(dia, l); setDiaSel(dia) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
                    padding: '10px 14px',
                    background: emEdicao ? '#eff6ff' : COR.branco,
                    borderBottom: idx < g.itens.length - 1 ? `1px solid ${COR.borda}` : 'none',
                    borderLeft: emEdicao ? `3px solid ${COR.azul}` : '3px solid transparent',
                  }}
                  onMouseEnter={e => { if (!emEdicao) e.currentTarget.style.background = '#fafbff' }}
                  onMouseLeave={e => { if (!emEdicao) e.currentTarget.style.background = COR.branco }}>

                  <BolinhaConferido marcado={estaConferido(mesDados, l.id)}
                    onToggle={() => conferir(l)} />

                  <div style={{ width: 34, height: 34, borderRadius: 9, flexShrink: 0, display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 16, background: catVisual.cor }}>
                    <IconeCat icone={catVisual.icone} cor="#fff" />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: COR.texto, overflowWrap: 'break-word' }}>
                      {/* Grupo antes do nome, em cinza: "Casa · Mercado". */}
                      {grupoDoLanc(l, categorias) && (
                        <span style={{ fontWeight: 500, color: COR.textoSuave }}>{grupoDoLanc(l, categorias)} · </span>
                      )}
                      {lancLabel(l)}
                    </div>
                    {l.descricao && l.descricao !== l.categoria && (
                      <div style={{ fontSize: 11, color: COR.textoSuave, marginTop: 1, overflowWrap: 'break-word' }}>{l.descricao}</div>
                    )}
                  </div>

                  <EtiquetaTipo l={l} categorias={categorias} />

                  {posFechamento && (
                    <span title="Compra no dia do fechamento ou depois: entra na próxima fatura"
                      style={{ fontSize: 10, padding: '3px 7px', borderRadius: 6, fontWeight: 700,
                        flexShrink: 0, background: COR.avisoFundo, color: COR.avisoTexto }}>
                      próxima
                    </span>
                  )}

                  {l.parcelas && l.parcelas > 1 && (
                    <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, fontWeight: 700,
                      flexShrink: 0, background: '#ede9fe', color: '#7c3aed' }}>
                      {l.parcelaAtual}&nbsp;de&nbsp;{l.parcelas}
                    </span>
                  )}

                  {/* A parcela sobrevive a categoria ser inativada — a compra
                      ja aconteceu e a divida continua. Mas sem esta marca ela
                      reaparece todo mes numa categoria que o usuario acredita
                      ter removido. Cinza, nao ambar: nao ha nada de errado
                      aqui, so algo a explicar. Medido: #475569 sobre #f1f5f9
                      da 6,92:1; COR.textoSuave daria 4,34:1 e reprovaria. */}
                  {buscarCategoria(categorias, l.categoria)?.ativa === false && (
                    <span title="A categoria foi inativada. Esta parcela continua valendo."
                      style={{ fontSize: 10, padding: '3px 7px', borderRadius: 6, fontWeight: 700,
                        flexShrink: 0, background: '#f1f5f9', color: '#475569' }}>
                      categoria inativa
                    </span>
                  )}

                  <div style={{ fontSize: 14, fontWeight: 700, flexShrink: 0,
                    fontVariantNumeric: 'tabular-nums',
                    color: l.tipo === 'entrada' ? COR.azul : COR.vermelho }}>
                    {l.tipo === 'entrada' ? '+' : '-'}{fmt(l.valor)}
                  </div>

                  <button
                    onClick={e => { e.stopPropagation(); excluir(dia, l.id) }}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#cbd5e1',
                      fontSize: 14, padding: '2px 5px', borderRadius: 6, flexShrink: 0 }}
                    onMouseEnter={e => (e.currentTarget.style.color = COR.vermelho)}
                    onMouseLeave={e => (e.currentTarget.style.color = '#cbd5e1')}>✕</button>
                </div>
              )
            })}
            </div>
            </section>
            )
          })}
          </>)
        })()}
      </div>

    </div>
  )
}
