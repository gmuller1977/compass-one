import { useState } from 'react'
import { MemoriaSaldo, ChipCenario } from '../novoLancamentoExtrato/NleExtrato'
import type { Memoria } from '../novoLancamentoExtrato/NleShared'
import type { CenarioPrevisao } from '../../utils/saldoConta'
import { fmt, MESES_FULL } from './AcShared'
import { FONTE_TITULO } from '../mobile/estilo'

/**
 * Os saldos do topo do Radar em botões (16/12/2026, pedido do Guilherme:
 * "as informações são úteis mas podem gerar dúvidas"; escolheu a opção A).
 * Um número por vez, cada botão com a sua explicação: Começo (saldo com que
 * o mês abriu), Plano (com quanto termina se o plano se cumprir), Hoje (o
 * realizado) e Fim do mês (o de hoje + o que ainda falta do plano, com o
 * cálculo). Mês fechado: "Fechou" no lugar de Hoje e Fim; mês à frente: sem
 * Hoje. Nenhum número novo: são os de antes do topo.
 */
type Chave = 'comeco' | 'plano' | 'hoje' | 'fim'

export default function SaldosEmBotoes({ mes, ano, saldoInicial, saldoPlanejado, saldoAtual, saldoPrevisto,
  memoria, cenario, onCenario, tamanho = 40 }: {
  mes: number; ano: number
  saldoInicial: number; saldoPlanejado: number | null; saldoAtual: number; saldoPrevisto: number
  memoria: Memoria; cenario: CenarioPrevisao; onCenario: (c: CenarioPrevisao) => void
  tamanho?: number
}) {
  const hoje = new Date()
  const corrente = ano === hoje.getFullYear() && mes === hoje.getMonth()
  const fechado = ano < hoje.getFullYear() || (ano === hoje.getFullYear() && mes < hoje.getMonth())
  const nome = MESES_FULL[mes]
  const diasMes = new Date(ano, mes + 1, 0).getDate()

  const botoes: { k: Chave; rot: string; sub: string; v: number | null; nota: string }[] = [
    { k: 'comeco', rot: 'Começo', sub: `${nome} começou com`, v: saldoInicial,
      nota: 'O que havia em bancos e dinheiro no dia 1º.' },
    { k: 'plano', rot: 'Plano', sub: `Se o plano se cumprir, ${nome.toLowerCase()} termina com`, v: saldoPlanejado,
      nota: 'Começo + receitas planejadas − despesas planejadas. Não muda com os lançamentos.' },
    ...(fechado ? [
      { k: 'hoje' as Chave, rot: 'Fechou', sub: `${nome} fechou com`, v: saldoAtual,
        nota: 'O que ficou em bancos e dinheiro no último dia.' },
    ] : [
      ...(corrente ? [{ k: 'hoje' as Chave, rot: 'Hoje', sub: `Hoje no banco e no dinheiro · dia ${hoje.getDate()} de ${diasMes}`, v: saldoAtual,
        nota: 'Começo + o que já entrou − o que já saiu.' }] : []),
      { k: 'fim' as Chave, rot: 'Fim do mês', sub: `${nome} termina com`, v: saldoPrevisto,
        nota: corrente ? 'Hoje + o que ainda falta acontecer do plano.' : 'O que já está lançado + o plano do mês.' },
    ]),
  ]
  const padrao: Chave = fechado || corrente ? 'hoje' : 'fim'
  const [escolhido, setEscolhido] = useState<Chave>(padrao)
  const [calculo, setCalculo] = useState(false)
  const atual = botoes.find(b => b.k === escolhido) ?? botoes.find(b => b.k === padrao)!
  const negativo = (atual.v ?? 0) < 0

  return (
    <div>
      <div role="tablist" style={{ display: 'flex', gap: 6, maxWidth: 440 }}>
        {botoes.map(b => {
          const on = b.k === atual.k
          return (
            <button key={b.k} role="tab" aria-selected={on} type="button" onClick={() => { setEscolhido(b.k); setCalculo(false) }}
              style={{ flex: '1 1 auto', minHeight: 40, padding: '0 10px', whiteSpace: 'nowrap', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit',
                fontSize: 14, fontWeight: 700, border: on ? '1px solid #fff' : '1px solid rgba(255,255,255,.4)',
                background: on ? '#fff' : 'transparent', color: on ? '#0b2545' : '#fff' }}>{b.rot}</button>
          )
        })}
      </div>
      <div style={{ marginTop: 12, borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,.18)',
        background: negativo ? 'linear-gradient(135deg,#7f1d1d,#991b1b)' : 'rgba(255,255,255,.12)' }}>
        <div style={{ padding: '14px 16px', color: '#fff', containerType: 'inline-size' }}>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)' }}>{atual.sub}</div>
          {atual.v === null
            ? <div style={{ fontSize: 20, fontWeight: 700, margin: '6px 0' }}>Sem plano neste mês</div>
            : <div style={{ fontFamily: FONTE_TITULO, fontSize: `min(${tamanho}px, calc(100cqi / 9))`, fontWeight: 700, lineHeight: 1.15,
                fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', margin: '2px 0' }}>{fmt(atual.v)}</div>}
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', lineHeight: 1.35 }}>{atual.nota}</div>
          {atual.k === 'fim' && (
            <button type="button" onClick={() => setCalculo(v => !v)} aria-expanded={calculo}
              style={{ marginTop: 8, background: 'none', border: 'none', padding: 0, color: '#fff', cursor: 'pointer', fontFamily: 'inherit',
                fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ textDecoration: 'underline', textUnderlineOffset: 3, fontWeight: 600 }}>{calculo ? 'ocultar cálculo' : 'ver cálculo'}</span>
              <ChipCenario cenario={cenario} />
            </button>
          )}
        </div>
        {atual.k === 'fim' && calculo && (
          <MemoriaSaldo m={memoria} positivo={saldoPrevisto >= 0} cenario={cenario} onCenario={onCenario} />
        )}
      </div>
    </div>
  )
}
