import { useMemo, useState } from 'react'
import type { Categoria } from '../../context/AppContext'
import type { Deps } from '../../utils/saldoConta'
import type { Memoria } from '../novoLancamentoExtrato/NleShared'
import type { ContaAVencer } from '../../utils/contasAVencer'
import type { MesRef } from '../../utils/lancarPorMes'
import { previsaoDoMes } from '../../utils/previsaoDoMes'
import { MemoriaSaldo } from '../novoLancamentoExtrato/NleExtrato'
import { RotuloTopo } from '../mobile/ui'
import { FONTE_TITULO, ROTULO_TOPO, mostrar, numeroQueCabe } from '../mobile/estilo'
import SaldoAtualTopo from './SaldoAtualTopo'
import ContasDoTopo from './ContasDoTopo'
import TerminaComTopo from './TerminaComTopo'
import ComparacaoComPlano from './ComparacaoComPlano'
import type { CenarioPrevisao } from '../../utils/saldoConta'

/**
 * As três partes do Resumo ("o que tem, o que vai acontecer, e quanto pode
 * ficar"), no celular e no computador. Mês à frente (15/12/2026, Guilherme:
 * "Colocar seletor de mês para ver os próximos meses"): a primeira parte é
 * com quanto o mês começa, as linhas são do mês inteiro e o cálculo é o do
 * mês (previsaoDoMes, a mesma passagem do gráfico e do Planejamento).
 */
export default function ResumoTresPartes({ deps, oculto, categorias, mesNome, futuro, saldoHoje, contas, memoria,
  cenario, onCenario, tamanhoSaldo, tamanhoTermina, onLancamentos }: {
  deps: Deps; oculto: boolean; categorias: Categoria[]; mesNome: string; futuro?: MesRef
  saldoHoje: number; contas: ContaAVencer[]; memoria: Memoria | null
  cenario: CenarioPrevisao; onCenario: (c: CenarioPrevisao) => void
  tamanhoSaldo: number; tamanhoTermina: number; onLancamentos: () => void
}) {
  const [aberto, setAberto] = useState(false)
  const [comparando, setComparando] = useState(false)
  const v = (n: number) => mostrar(n, oculto)
  const previsao = useMemo(() => (futuro ? previsaoDoMes(futuro.ano, futuro.mes, deps) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deps, futuro?.ano, futuro?.mes])
  const m = previsao ? previsao.memoria : memoria

  return (
    <div>
      {previsao ? (
        <div style={{ containerType: 'inline-size' }}>
          <div style={{ marginBottom: 10 }}><RotuloTopo icone="ti-wallet">O que você tem</RotuloTopo></div>
          <div style={{ fontSize: 15, color: ROTULO_TOPO }}>{mesNome} começa com</div>
          <div style={{ fontFamily: FONTE_TITULO, fontSize: numeroQueCabe(tamanhoSaldo), fontWeight: 700, marginTop: 4, lineHeight: 1,
            color: '#fff', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{v(previsao.inicial)}</div>
        </div>
      ) : (
        <SaldoAtualTopo deps={deps} oculto={oculto} valor={v(saldoHoje)} tamanho={tamanhoSaldo} />
      )}
      <ContasDoTopo key={futuro ? `${futuro.ano}-${futuro.mes}` : 'hoje'} deps={deps} oculto={oculto} contas={contas}
        categorias={categorias} saldoHoje={saldoHoje} onLancamentos={onLancamentos} futuro={futuro} mesNome={mesNome} />
      {m && (
        <TerminaComTopo mesNome={mesNome} valor={v(m.fechamento)} negativo={m.fechamento < 0} tamanho={tamanhoTermina}
          aberto={aberto} onAbrir={() => setAberto(a => !a)}
          calculo={<>
            <MemoriaSaldo m={m} positivo={m.fechamento >= 0} cenario={cenario} onCenario={onCenario}
              rotuloAbertura={previsao ? ['Saldo inicial previsto', 'Com quanto o mês deve abrir'] : undefined} />
            {/* Resumo × Planejamento, mês a mês (15/12/2026, pedido do Guilherme). */}
            <button type="button" onClick={() => setComparando(c => !c)} aria-expanded={comparando} style={{
              display: 'block', margin: '12px auto', background: 'none', border: 'none', color: '#fff', fontSize: 15,
              textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', fontFamily: 'inherit', minHeight: 44,
            }}>{comparando ? 'Fechar a comparação' : 'Comparar com o Planejamento'}</button>
            {comparando && <ComparacaoComPlano deps={deps} oculto={oculto}
              ate={futuro ?? { ano: new Date().getFullYear(), mes: new Date().getMonth() }} />}
          </>} />
      )}
    </div>
  )
}
