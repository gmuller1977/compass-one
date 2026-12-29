import { createPortal } from 'react-dom'
import NovoLancamentoExtrato from '../../pages/NovoLancamentoExtrato'
import FaturaCartao from '../../pages/FaturaCartao'
import type { RefLancamento } from './AcShared'
import { FONTE_SITE } from '../mobile/estilo'

const nada = () => {}

/**
 * Editar um lançamento sem sair do Radar (29/12/2026, pedido do Guilherme).
 * Não há formulário nem gravação próprios: são as telas de Lançamentos e da
 * fatura, no mês e na conta do lançamento, mostrando só a edição. Corrigir
 * aqui e lá é a mesma coisa, com as mesmas regras (parcelas seguintes,
 * transferência, data do saldo, quem pode mexer).
 */
export default function EditarLancamentoDialog({ alvo, onFim }: { alvo: RefLancamento; onFim: () => void }) {
  const soEdicao = { alvo, onFim }
  return createPortal(
    <div style={{ fontFamily: FONTE_SITE }}>
      {alvo.tela === 'fatura'
        ? <FaturaCartao mobileSelecionado={alvo.contaId} mes={alvo.mes} setMes={nada} ano={alvo.ano} setAno={nada} soEdicao={soEdicao} />
        : <NovoLancamentoExtrato soEdicao={soEdicao} />}
    </div>, document.body)
}
