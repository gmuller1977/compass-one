import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Cartao, Etiqueta, Linha, Pilula, TituloCartao } from '../mobile/ui'
import { M, fmt, mostrar } from '../mobile/estilo'
import { COR } from '../../utils/cores'
import { mascaraCentavos, parseValor, trocarSinal } from '../../utils/moeda'
import { CARTEIRA, chaveDoMes, desfazerConferencia, informarSaldo, marcarConferido, saldosDosBancos, type SaldoDoBanco } from '../../utils/conferirSaldos'
import type { Deps } from '../../utils/saldoConta'

/**
 * "Confira seus saldos" (18/10/2026, pedidos do Guilherme). Logo
 * abaixo do saldo, na Início do computador e na Bússola do celular. Uma linha
 * por banco, e a carteira quando a pessoa usa dinheiro: pedindo conferência
 * (dia de movimento ou muitos dias sem conferir), "Confere" e "Está diferente"; conferido, o
 * resultado fica à vista — "✓ confere" ou a diferença entre o banco e o app,
 * com "Ver Lançamentos". Regras em utils/conferirSaldos.ts.
 */
export default function ConferirSaldosCard({ deps, oculto }: { deps: Deps; oculto: boolean }) {
  const navigate = useNavigate()
  const { updateExtratoMes } = useApp()
  const hoje = new Date()
  const ano = hoje.getFullYear(), mes = hoje.getMonth()

  const bancos = useMemo(() => saldosDosBancos(deps), [deps])
  const [editando, setEditando] = useState<string | null>(null)
  // "Está diferente" numa conta com contas vencidas e não marcadas: antes do
  // campo, a lista do que pode explicar a diferença (conferirSaldos.ts).
  const [explicando, setExplicando] = useState<string | null>(null)
  // Tocou no "✓ confere" de hoje: a linha pergunta se é para desfazer.
  const [desfazendo, setDesfazendo] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  // Acordeão (15/12/2026, pedido do Guilherme): fechado mostra só o saldo de
  // bancos e dinheiro; tocar nele abre as contas.
  const [aberto, setAberto] = useState(false)

  if (bancos.length === 0) return null

  // O nome do banco; o apelido da conta só desempata dois do mesmo banco.
  const nomeDe = (s: SaldoDoBanco) => {
    const banco = s.conta.banco || s.conta.nome
    const repetido = bancos.filter(b => (b.conta.banco || b.conta.nome) === banco).length > 1
    return repetido ? `${banco} · ${s.conta.apelido || s.conta.nome}` : banco
  }

  const vazio = { lancamentos: {}, saldoBanco: '' }
  const confere = (contaId: string) =>
    updateExtratoMes(chaveDoMes(contaId, ano, mes), prev => marcarConferido(prev ?? vazio, hoje))

  const desfazer = (contaId: string) => {
    updateExtratoMes(chaveDoMes(contaId, ano, mes), prev => desfazerConferencia(prev ?? vazio))
    setDesfazendo(null)
  }

  const salvar = (contaId: string) => {
    const n = parseValor(texto)
    if (n === null || texto.trim() === '') { setErro('Digite o saldo, por exemplo 1.234,56.'); return }
    if (contaId === CARTEIRA.id && n < 0) { setErro('O dinheiro não fica negativo: digite zero ou mais.'); return }
    updateExtratoMes(chaveDoMes(contaId, ano, mes), prev => informarSaldo(prev ?? vazio, fmt(n), hoje))
    setEditando(null); setTexto(''); setErro('')
  }

  const pendentes = bancos.filter(b => b.pendente || b.aviso).length
  const abrirCampo = (contaId: string) => { setExplicando(null); setEditando(contaId); setTexto(''); setErro('') }
  const verLancamentos = (contaId: string) =>
    navigate(contaId === CARTEIRA.id ? '/novo-lancamento?tipo=dinheiro' : `/novo-lancamento?tipo=banco&conta=${contaId}`)

  const total = bancos.reduce((t, b) => t + b.calculado, 0)

  return (
    <Cartao>
      <TituloCartao icone="ti-building-bank" rotulo="Conferência do dia" direita={pendentes === 0
        ? <Etiqueta cor={COR.sucessoTexto} fundo={COR.sucessoFundo}>✓ conferido</Etiqueta>
        : <Etiqueta cor={COR.avisoTexto} fundo={COR.avisoFundo}>{pendentes === 1 ? '1 para conferir' : `${pendentes} para conferir`}</Etiqueta>}>
        Confira seus saldos
      </TituloCartao>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} style={cabecalho}>
        <span style={{ minWidth: 0, textAlign: 'left' }}>
          <span style={{ display: 'block', fontSize: M.legenda, color: COR.textoSuave }}>
            Saldo nos bancos e no dinheiro · {bancos.length === 1 ? '1 conta' : `${bancos.length} contas`}
          </span>
          <b style={{ fontSize: 20, color: total < 0 ? COR.erroTexto : COR.texto, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {mostrar(total, oculto)}
          </b>
        </span>
        <i className={`ti ${aberto ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden style={{ fontSize: 22, color: COR.texto, flexShrink: 0 }} />
      </button>
      {aberto && <div style={{ marginTop: 8 }}>
      {pendentes > 0 && (
        <div style={{ fontSize: M.legenda, color: COR.textoSuave, marginTop: -4, marginBottom: 6, lineHeight: 1.45 }}>
          Abra o app do banco, conte o dinheiro e veja se o saldo de hoje é o mesmo daqui.
        </div>
      )}

      {bancos.map((s, i) => {
        const nome = nomeDe(s)
        const editandoEsta = editando === s.conta.id
        const explicar = explicando === s.conta.id
        const temDif = s.informado !== null && Math.abs(s.diferenca) >= 0.005
        const pede = s.pendente || s.aviso
        return (
          <div key={s.conta.id}>
            <Linha primeira={i === 0} icone={s.conta.icone || '🏦'} cor={s.conta.cor || COR.azul}
              titulo={nome}
              // Pedindo conferência, a pergunta é se o número do APP confere:
              // um "No banco" digitado antes do último movimento seria velho.
              legenda={temDif && !pede
                ? <>No banco: <b style={{ color: COR.texto, fontSize: M.corpo, whiteSpace: 'nowrap' }}>{mostrar(s.informado!, oculto)}</b><br />No app: <span style={{ fontSize: M.corpo, whiteSpace: 'nowrap' }}>{mostrar(s.calculado, oculto)}</span></>
                : <>No app: <b style={{ color: s.calculado < 0 ? COR.erroTexto : COR.texto, fontSize: M.corpo, whiteSpace: 'nowrap' }}>{mostrar(s.calculado, oculto)}</b></>}
              direita={!pede && !editandoEsta && !temDif && (s.conferidaHoje
                // Conferida hoje: tocar no selo oferece desfazer (05/11/2026, toque por engano).
                ? <button type="button" aria-label={`Desfazer a conferência de ${nome}`} title="Tocou por engano? Desfazer"
                    onClick={() => setDesfazendo(desfazendo === s.conta.id ? null : s.conta.id)} style={seloBotao}>
                    <Etiqueta cor={COR.sucessoTexto} fundo={COR.sucessoFundo}>✓ confere</Etiqueta>
                  </button>
                : <Etiqueta cor={COR.sucessoTexto} fundo={COR.sucessoFundo}>✓ confere</Etiqueta>)} />

            {desfazendo === s.conta.id && !pede && !editandoEsta && !temDif && s.conferidaHoje && (
              <div style={{ ...botoes, alignItems: 'center' }}>
                <span style={{ fontSize: M.legenda, color: COR.textoSuave }}>Tocou por engano?</span>
                <Pilula forte onClick={() => desfazer(s.conta.id)}>Desfazer</Pilula>
                <button type="button" onClick={() => setDesfazendo(null)} style={link}>Cancelar</button>
              </div>
            )}

            {s.aviso && !editandoEsta && !explicar && (
              <div style={{ padding: '0 0 8px 56px' }}>
                <div style={{ fontSize: M.legenda, fontWeight: 600, color: COR.avisoTexto, background: COR.avisoFundo,
                  borderRadius: 10, padding: '6px 10px', lineHeight: 1.45 }}>
                  Faz {s.diasSemConferir} dias que este saldo não é conferido. Isso pode deixar a previsão diferente do banco.
                </div>
              </div>
            )}

            {pede && !editandoEsta && !explicar && (
              <div style={botoes}>
                <Pilula forte onClick={() => confere(s.conta.id)}>Confere</Pilula>
                <Pilula onClick={() => (s.naoMarcadas.length ? setExplicando(s.conta.id) : abrirCampo(s.conta.id))}>Está diferente</Pilula>
              </div>
            )}

            {explicar && (
              <div style={{ padding: '0 0 12px 56px' }}>
                <div style={{ fontSize: M.legenda, color: COR.texto, lineHeight: 1.45, marginBottom: 6 }}>
                  {s.naoMarcadas.length === 1 ? 'Esta conta venceu e ainda não está marcada no app:' : 'Estas contas venceram e ainda não estão marcadas no app:'}
                </div>
                {s.naoMarcadas.map(n => (
                  <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: M.legenda, padding: '3px 0' }}>
                    <span style={{ color: COR.texto, minWidth: 0 }}>{n.nome} <span style={{ color: COR.textoSuave }}>· {n.entrada ? 'a receber' : 'a pagar'}</span></span>
                    <b style={{ color: n.entrada ? COR.sucessoTexto : COR.erroTexto, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {n.entrada ? '+ ' : '− '}{mostrar(n.valor, oculto)}
                    </b>
                  </div>
                ))}
                <div style={{ fontSize: M.legenda, color: COR.textoSuave, lineHeight: 1.45, margin: '6px 0 8px' }}>
                  Se já {s.naoMarcadas.every(n => n.entrada) ? 'entrou' : s.naoMarcadas.some(n => n.entrada) ? 'entrou ou saiu' : 'saiu'} do banco, marque em Lançamentos: o saldo do app se acerta sozinho.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Pilula forte onClick={() => verLancamentos(s.conta.id)}>Marcar em Lançamentos</Pilula>
                  <Pilula onClick={() => abrirCampo(s.conta.id)}>Não, o saldo é outro</Pilula>
                  <button type="button" onClick={() => setExplicando(null)} style={link}>Cancelar</button>
                </div>
              </div>
            )}

            {!pede && !editandoEsta && temDif && (
              <div style={{ ...botoes, alignItems: 'center' }}>
                <Etiqueta cor={COR.avisoTexto} fundo={COR.avisoFundo}>
                  {s.diferenca < 0 ? 'faltam' : 'sobram'} {oculto ? '••••' : fmt(Math.abs(s.diferenca))}
                </Etiqueta>
                <Pilula onClick={() => verLancamentos(s.conta.id)}>Ver Lançamentos</Pilula>
                {/* Acertou em Lançamentos, ou o banco mudou depois: o app confere agora. */}
                <Pilula onClick={() => confere(s.conta.id)}>Já confere</Pilula>
              </div>
            )}

            {editandoEsta && (
              <div style={{ padding: '0 0 12px 56px' }}>
                <label style={{ display: 'block', fontSize: M.legenda, color: COR.textoSuave, marginBottom: 6 }}>
                  {s.conta.id === CARTEIRA.id ? 'Quanto tem em dinheiro hoje?' : `Quanto tem no ${nome} hoje?`}
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {s.conta.id !== CARTEIRA.id && (
                    <button type="button" aria-label="Trocar o sinal (saldo negativo)" title="Saldo negativo"
                      onClick={() => setTexto(trocarSinal(texto))} style={sinal}>+/−</button>
                  )}
                  <input autoFocus inputMode="numeric" value={texto} placeholder="R$ 0,00"
                    onChange={e => setTexto(mascaraCentavos(e.target.value, s.conta.id !== CARTEIRA.id))}
                    onKeyDown={e => { if (e.key === 'Enter') salvar(s.conta.id) }}
                    style={campo} />
                  <Pilula forte onClick={() => salvar(s.conta.id)}>Salvar</Pilula>
                  <button type="button" onClick={() => setEditando(null)} style={link}>Cancelar</button>
                </div>
                {erro && <div role="alert" style={{ fontSize: M.legenda, color: COR.erroTexto, marginTop: 6 }}>{erro}</div>}
              </div>
            )}
          </div>
        )
      })}
      </div>}
    </Cartao>
  )
}

// O selo "✓ confere" vira botão (toque de 44 px), sem mudar o desenho.
const seloBotao: CSSProperties = {
  border: 'none', background: 'none', padding: 0, minHeight: 44, display: 'inline-flex', alignItems: 'center',
  cursor: 'pointer', fontFamily: 'inherit',
}

const cabecalho: CSSProperties = {
  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  border: `1px solid ${COR.borda}`, borderRadius: 12, background: '#f8fafc', padding: '10px 14px',
  minHeight: 56, cursor: 'pointer', fontFamily: 'inherit',
}

const botoes: CSSProperties = { display: 'flex', gap: 8, padding: '0 0 12px 56px', flexWrap: 'wrap' }

// 16 px: abaixo disso o iPhone dá zoom no campo.
const campo: CSSProperties = {
  flex: '1 1 140px', minWidth: 0, height: 40, padding: '0 12px', borderRadius: 10,
  border: `1.5px solid ${COR.borda}`, fontSize: 16, fontFamily: 'inherit', color: COR.texto,
}

const link: CSSProperties = {
  border: 'none', background: 'none', color: COR.textoSuave, minHeight: 40, padding: '0 6px',
  fontFamily: 'inherit', fontSize: M.legenda, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline',
}

const sinal: CSSProperties = {
  flexShrink: 0, minWidth: 44, minHeight: 44, borderRadius: 12, border: `1.5px solid ${COR.borda}`,
  background: '#fff', color: COR.texto, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
}
