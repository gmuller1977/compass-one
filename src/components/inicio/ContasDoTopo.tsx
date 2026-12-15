import { useMemo, useState, type ReactNode } from 'react'
import { useApp, type Categoria } from '../../context/AppContext'
import { faturasDoMes } from '../../utils/faturasDoResumo'
import type { MesRef } from '../../utils/lancarPorMes'
import { debitosDoMes } from '../../utils/debitoAutomatico'
import { contasDoMes, contasParaPagar, type ContaAVencer } from '../../utils/contasAVencer'
import { detalharPrevisto, type Deps } from '../../utils/saldoConta'
import { COR } from '../../utils/cores'
import { iconeCategoria } from '../../utils/categoriaIcone'
import { Cartao, Linha, RotuloTopo } from '../mobile/ui'
import { FONTE_TITULO, ROTULO_TOPO, mostrar } from '../mobile/estilo'
import CartoesCard from './CartoesCard'
import DebitosAutomaticosCard from './DebitosAutomaticosCard'
import ContasAVencerCard from '../ContasAVencerCard'

type Item = 'receber' | 'faturas' | 'debitos' | 'contas'

/**
 * Embaixo do saldo atual, no topo do Resumo (15/12/2026, pedidos do
 * Guilherme: "Cartão a mesma coisa, mostra fatura total, e ao clicar abre
 * os cartões"; depois "o mesmo para débitos automáticos e contas da
 * semana"). Uma linha por assunto, com o total à direita; tocar abre o
 * quadro de sempre (embutido, sem título) logo abaixo da linha, um por vez:
 * - Faturas dos cartões: a aberta de cada cartão e, até vencer, a fechada.
 * - Débito automático: o que sai no mês (recebimentos fora da soma); a
 *   etiqueta conta os vencidos ainda sem a bolinha.
 * - Contas da semana: a soma da lista; a etiqueta diz quanto falta quando o
 *   saldo de hoje não cobre.
 * - A receber (pedido dele, mesmo dia: "Isso"): o que ainda vai entrar no
 *   mês, as mesmas linhas de entrada do cálculo do "termina com"
 *   (detalharPrevisto: fixas de entrada e receitas variáveis do plano).
 * Etiqueta amarela #fde047 com tinta #0b2545 (13,6:1), a do saldo atual.
 */
export default function ContasDoTopo({ deps, oculto, contas, categorias, saldoHoje, onLancamentos, futuro, mesNome }: {
  deps: Deps; oculto: boolean; contas: ContaAVencer[]; categorias: Categoria[]; saldoHoje: number; onLancamentos: () => void
  /** Mês à frente no seletor do Resumo (15/12/2026): tudo é do mês inteiro, nada a conferir nem pagar ainda. */
  futuro?: MesRef; mesNome?: string
}) {
  const { faturaData, extratoData } = useApp()
  const [aberto, setAberto] = useState<Item | null>(null)
  const h0 = new Date()
  const alvo: MesRef = futuro ?? { ano: h0.getFullYear(), mes: h0.getMonth() }
  const faturas = useMemo(() => faturasDoMes(deps.contas, faturaData, alvo, new Date(), extratoData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deps.contas, faturaData, extratoData, alvo.ano, alvo.mes])
  const debitos = useMemo(() => (futuro ? [] : debitosDoMes(deps)), [deps, futuro])
  // Mês à frente: as contas do mês inteiro (a fatura tem linha própria), e o
  // débito automático é o que o contasParaPagar deixa de fora.
  const doMes = useMemo(() => (futuro ? contasDoMes(futuro.ano, futuro.mes, deps).filter(c => !c.fatura) : []), [futuro, deps])
  const contasFut = useMemo(() => contasParaPagar(doMes, categorias, deps.contas, deps.extratoData), [doMes, categorias, deps])
  const debitosFut = useMemo(() => doMes.filter(c => !contasFut.includes(c)), [doMes, contasFut])
  const aReceber = useMemo(() => {
    const h = new Date()
    const a = futuro ?? { ano: h.getFullYear(), mes: h.getMonth() }
    const p = detalharPrevisto(a.ano, a.mes, deps, { comoAbertura: true, hoje: h })
    return [...p.fixasEntrada, ...p.variaveisEntrada].filter(i => i.valor > 0.004 && i.ano === a.ano && i.mes === a.mes)
  }, [deps, futuro])
  const totalReceber = aReceber.reduce((t, i) => t + i.valor, 0)

  const temCartao = deps.contas.some(c => c.tipo === 'cartao')
  const totalFaturas = faturas.reduce((t, f) => t + f.total, 0)
  const fechadas = faturas.filter(f => f.situacao !== 'aberta').length
  const vencidas = faturas.filter(f => f.situacao === 'vencida').length
  // Só o que ainda não foi debitado (15/12/2026, pedido do Guilherme): os
  // agendados e os vencidos ainda sem a bolinha, a mesma régua do cálculo do
  // "termina com". Conferido e "não saiu" (que volta às contas) ficam fora.
  const totalDebitos = futuro ? debitosFut.reduce((t, d) => t + d.valor, 0)
    : debitos.filter(d => !d.entrada && !d.conferido).reduce((t, d) => t + d.valor, 0)
  const aConferir = debitos.filter(d => !d.conferido && !d.agendado).length
  const totalContas = (futuro ? contasFut : contas).reduce((t, c) => t + c.valor, 0)
  const falta = totalContas - saldoHoje

  const alternar = (i: Item) => setAberto(aberto === i ? null : i)
  const linha = (i: Item, rotulo: string, valor: number, etiqueta: string | null, quadro: ReactNode) => (
    <div key={i} style={{ borderTop: '1px solid rgba(255,255,255,.18)' }}>
      <button type="button" aria-expanded={aberto === i} onClick={() => alternar(i)} style={{
        display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 56, padding: '10px 0',
        background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      }}>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 15, color: ROTULO_TOPO }}>
          <span>{rotulo}</span>
          {etiqueta && (
            <span style={{ fontSize: 13, fontWeight: 700, color: '#0b2545', background: '#fde047', borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>
              {etiqueta}
            </span>
          )}
        </span>
        <span style={{ fontFamily: FONTE_TITULO, fontSize: 22, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {mostrar(valor, oculto)}
        </span>
        <i aria-hidden className={`ti ${aberto === i ? 'ti-chevron-up' : 'ti-chevron-down'}`} style={{ fontSize: 18, color: '#fff', flexShrink: 0 }} />
      </button>
      {aberto === i && <div style={{ margin: '4px 0 16px', color: 'initial' }}>{quadro}</div>}
    </div>
  )

  return (
    <div style={{ marginTop: 26 }}>
      {/* A segunda parte do Resumo: o que ainda vai acontecer no mês. */}
      <div style={{ marginBottom: 6 }}><RotuloTopo icone="ti-calendar-event">O que vai acontecer</RotuloTopo></div>
      {linha('receber', 'A receber', totalReceber, null,
        <Cartao>
          {aReceber.length === 0 && <div style={{ fontSize: 15, color: COR.textoSuave }}>Nada mais para receber neste mês.</div>}
          {aReceber.map((r, i) => {
            const ic = iconeCategoria(categorias, r.nome)
            return (
              <Linha key={`${r.id ?? r.nome}-${r.descricao ?? ''}-${i}`} primeira={i === 0} icone={ic.icone} cor={ic.cor}
                titulo={r.descricao ? `${r.nome} · ${r.descricao}` : r.nome}
                legenda={r.dia ? `Dia ${String(r.dia).padStart(2, '0')}` : 'Previsto no plano'}
                direita={<span style={{ fontSize: 15, fontWeight: 700, color: COR.sucessoTexto, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {mostrar(r.valor, oculto)}</span>} />
            )
          })}
        </Cartao>)}
      {temCartao && linha('faturas', 'Faturas dos cartões', totalFaturas,
        vencidas > 0 ? (vencidas === 1 ? '1 vencida' : `${vencidas} vencidas`)
          : fechadas === 0 ? null : fechadas === 1 ? '1 fechada a pagar' : `${fechadas} fechadas a pagar`,
        <CartoesCard oculto={oculto} onAbrir={onLancamentos} embutido mes={alvo} />)}
      {futuro ? linha('debitos', 'Débito automático', totalDebitos, null,
        <ContasAVencerCard contas={debitosFut} categorias={categorias} oculto={oculto} titulo="Débito automático"
          onAbrir={onLancamentos} embutido />)
      : linha('debitos', 'Débito automático', totalDebitos,
        aConferir === 0 ? null : aConferir === 1 ? '1 a conferir' : `${aConferir} a conferir`,
        <DebitosAutomaticosCard deps={deps} oculto={oculto} embutido />)}
      {futuro ? linha('contas', `Contas de ${(mesNome ?? '').toLowerCase()}`, totalContas, null,
        <ContasAVencerCard contas={contasFut} categorias={categorias} oculto={oculto} titulo="Contas do mês"
          onAbrir={onLancamentos} embutido />)
      : linha('contas', 'Contas da semana', totalContas,
        contas.length > 0 && falta > 0 ? `faltam ${mostrar(falta, oculto)}` : null,
        <ContasAVencerCard contas={contas} categorias={categorias} oculto={oculto} titulo="Contas da semana"
          saldoHoje={saldoHoje} podePagar onAbrir={onLancamentos} embutido />)}
    </div>
  )
}
