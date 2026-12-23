import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import type { Deps } from '../utils/saldoConta'
import { lancadoAcimaDoPlano } from '../utils/lancadoAcimaDoPlano'
import { textoDaRevisao } from '../utils/revisaoDoPlano'
import { manterPlano, mesesDoAviso } from '../utils/revisaoMantida'
import { jaViu, marcarVisto } from '../utils/vistoNaConta'
import { COR } from '../utils/cores'
import ModalTopo from './ModalTopo'
import { useToast } from './Toast'
import RevisaoPlanoDialog from './acompanhamento/RevisaoPlanoDialog'

/**
 * Na virada do mês, a revisão do plano abre sozinha (16/12/2026, pedido do
 * Guilherme: "no primeiro acesso após a virada de mês abre uma tela
 * informando que existem categorias que necessitam de revisão", com
 * "Revisar agora" e "Lembrar depois"). Uma vez por mês (visto na conta);
 * "Lembrar depois" (ou fechar) esconde até amanhã neste aparelho. Só quando há
 * o que revisar (lancadoAcimaDoPlano, a mesma lista do botão do Radar), e só
 * para o administrador, que é quem grava plano.
 */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const chaveMes = () => { const d = new Date(); return `revisao-virada:${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
const chaveAdiado = (uid: string) => `compass:revisao-virada-adiada:${uid}`
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }

export default function RevisaoNaVirada() {
  const { user, carregando, dadosDoAparelho, compartilhamento, contas, categorias, extratoData, faturaData,
    planos, setPlanos, saldoInicialDinheiro, cenarioPrevisao } = useApp()
  const { toast } = useToast()
  const [versao, setVersao] = useState(0)
  const [revisando, setRevisando] = useState(false)
  const membro = compartilhamento.papel === 'membro'
  const pronto = !!user && !carregando && dadosDoAparelho === null && !membro

  const deps = useMemo<Deps>(() => ({
    extratoData: extratoData as Record<string, DadosMes>, faturaData: faturaData as Deps['faturaData'],
    contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao,
  }), [extratoData, faturaData, contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao])

  const pendente = useMemo(() => {
    void versao
    if (!pronto || jaViu(user, chaveMes())) return false
    try { if (localStorage.getItem(chaveAdiado(user!.id)) === hojeISO()) return false } catch { /* aba anônima */ }
    return true
  }, [pronto, user, versao])
  // A lista só é calculada quando a janela pode abrir.
  const acima = useMemo(() => (pendente || revisando ? lancadoAcimaDoPlano(deps) : []), [pendente, revisando, deps])
  const texto = textoDaRevisao(acima)

  // Na primeira abertura do mês sem nada a revisar, o mês fica visto: a janela
  // é da virada, não de qualquer dia. O que aparecer depois fica no botão
  // "Revisar planejamento" do Radar.
  useEffect(() => {
    if (pendente && !texto) void marcarVisto(user, chaveMes())
  }, [pendente, texto, user])

  const lembrarDepois = () => {
    if (user) { try { localStorage.setItem(chaveAdiado(user.id), hojeISO()) } catch { /* aba anônima */ } }
    setVersao(v => v + 1)
  }
  const revisarAgora = () => {
    void marcarVisto(user, chaveMes()).then(() => setVersao(v => v + 1))
    setRevisando(true)
  }

  // A revisão é opcional (23/12/2026): mantém os valores, e o aviso some de
  // todas as telas para estas categorias e meses.
  const manter = () => {
    setPlanos(prev => manterPlano(prev, mesesDoAviso(acima)))
    void marcarVisto(user, chaveMes()).then(() => setVersao(v => v + 1))
    toast('Plano mantido como está')
  }

  if (revisando) {
    return <RevisaoPlanoDialog acima={acima} deps={deps} planos={planos} setPlanos={setPlanos}
      categorias={categorias} onFechar={() => { setRevisando(false); setVersao(v => v + 1) }} />
  }
  if (!pendente || !texto) return null
  const mes = MESES[new Date().getMonth()]
  return (
    <div onClick={e => { if (e.target === e.currentTarget) lembrarDepois() }} style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', zIndex: 1200,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div role="dialog" aria-modal="true" aria-labelledby="revisao-virada-titulo" style={{
        background: COR.branco, borderRadius: 16, width: '100%', maxWidth: 460, overflow: 'hidden',
        boxShadow: '0 20px 50px rgba(15,23,42,.25)', color: COR.texto,
      }}>
        <ModalTopo icone="ti-edit" rotulo={`Começou ${mes}`} titulo="Revisão do planejamento" id="revisao-virada-titulo"
          onFechar={lembrarDepois} />
        <div style={{ padding: '16px 20px 20px' }}>
          <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>
            {acima.length === 1 ? texto.titulo : `${acima.length} categorias precisam de revisão de planejamento`}
          </div>
          <div style={{ fontSize: 14, color: COR.textoSuave, marginTop: 6, lineHeight: 1.45 }}>{texto.detalhe}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <button type="button" onClick={revisarAgora} style={{
              flex: '1 1 160px', minHeight: 44, border: 'none', borderRadius: 999, background: '#0b2545', color: '#fff',
              fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer',
            }}>Revisar agora</button>
            <button type="button" onClick={manter} style={{
              flex: '1 1 160px', minHeight: 44, border: '1px solid #0b2545', borderRadius: 999, background: 'transparent', color: '#0b2545',
              fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer',
            }}>Manter o plano</button>
            <button type="button" onClick={lembrarDepois} style={{
              flex: '1 1 160px', minHeight: 44, borderRadius: 999, border: '1px solid #0b2545', background: '#fff', color: '#0b2545',
              fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer',
            }}>Lembrar depois</button>
          </div>
        </div>
      </div>
    </div>
  )
}
