import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import SeletorMesAno from '../components/SeletorMesAno'
import { BotaoOlho, CabecalhoCartao, OndasTopo, RotuloTopo } from '../components/mobile/ui'
import { AMBAR_ESCURO, BORDA_CLARA, FONTE_SITE, ROTULO_TOPO, TINTA, TINTA2, TOPO_AZUL, numeroQueCabe, useValoresOcultos } from '../components/mobile/estilo'
import { useIsMobile } from '../components/configuracoes/CfgShared'
import { useApp } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import type { Deps } from '../utils/saldoConta'
import { COR } from '../utils/cores'
import { VALOR_OCULTO } from '../utils/valoresOcultos'
import { NOTA_DA_ANALISE, analiseDoMes, mesDeAbertura, mesesComAnalise, reais, valorCurto, type AnaliseDoMes, type Observacao } from '../utils/analiseDoMes'
import { baixarAnalisePdf, prepararPdf } from '../utils/baixarAnalisePdf'

/**
 * Análise do mês (24/12/2026, pedido do Guilherme): um documento curto sobre o
 * mês, com gráficos, comparativo e cenários, que qualquer pessoa entenda. Aqui
 * na tela e, pelo botão, em PDF (`utils/analisePdf`). As frases e os números
 * vêm prontos de `utils/analiseDoMes`: tela e PDF dizem o mesmo.
 *
 * Só mostra: nada a editar. Celular e computador têm os mesmos quadros; no
 * computador, dois por fileira.
 */
const VERDE = '#15803d', LARANJA = '#c2410c', VERMELHO = '#b91c1c', AZUL = '#1d4ed8', TRILHO = '#e2e8f0'
const num: CSSProperties = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }

/** As frases trazem valores: com o olho fechado eles somem também do texto. */
const esconder = (s: string, oculto: boolean) =>
  (oculto ? s.replace(/−?R\$ [\d.]+,\d{2}/g, VALOR_OCULTO) : s).replace(/R\$ /g, 'R$\u00a0') // o "R$" não se separa do número

function Barra({ parte, cor, alto = 10 }: { parte: number; cor: string; alto?: number }) {
  return (
    <div aria-hidden style={{ height: alto, borderRadius: 4, background: TRILHO, overflow: 'hidden' }}>
      {parte > 0 && <div style={{ width: `${Math.min(100, Math.max(parte * 100, 1))}%`, height: '100%', borderRadius: 4, background: cor }} />}
    </div>
  )
}

function LinhaBarra({ nome, valor, parte, cor }: { nome: ReactNode; valor: string; parte: number; cor: string }) {
  return (
    <div style={{ display: 'grid', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 15, color: TINTA }}>
        <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{nome}</span>
        <b style={num}>{valor}</b>
      </div>
      <Barra parte={parte} cor={cor} />
    </div>
  )
}

function LinhaValor({ nome, valor, cor = TINTA, forte }: { nome: ReactNode; valor: string; cor?: string; forte?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 15, padding: '6px 0', color: forte ? TINTA : TINTA2 }}>
      <span style={{ minWidth: 0, overflowWrap: 'break-word', fontWeight: forte ? 700 : 400 }}>{nome}</span>
      <b style={{ ...num, color: cor }}>{valor}</b>
    </div>
  )
}

function Quadro({ icone, rotulo, titulo, frase, children, largo }: {
  icone: string; rotulo: string; titulo: string; frase?: string; children: ReactNode; largo?: boolean
}) {
  return (
    <section aria-label={titulo} style={{ background: COR.branco, border: `1px solid ${BORDA_CLARA}`, borderRadius: 20, padding: 18, minWidth: 0,
      boxShadow: '0 10px 28px rgba(11,37,69,.08)', gridColumn: largo ? '1 / -1' : undefined }}>
      <CabecalhoCartao icone={icone} rotulo={rotulo}>{titulo}</CabecalhoCartao>
      {frase && <p style={{ margin: '0 0 14px', fontSize: 16, lineHeight: 1.45, color: TINTA2 }}>{frase}</p>}
      {children}
    </section>
  )
}

export default function AnaliseMes() {
  const { pathname } = useLocation()
  const isMobile = useIsMobile()
  const [oculto] = useValoresOcultos()
  const { contas, categorias, planos, extratoData, faturaData, saldoInicialDinheiro, cenarioPrevisao } = useApp()
  const extrato = extratoData as Record<string, DadosMes>
  const [ref, setRef] = useState(() => mesDeAbertura(extrato))
  const meses = useMemo(() => mesesComAnalise(extrato), [extrato])
  const a = useMemo(() => analiseDoMes({
    extratoData: extrato, faturaData: faturaData as Deps['faturaData'], contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao,
  }, ref), [extrato, faturaData, contas, categorias, planos, saldoInicialDinheiro, cenarioPrevisao, ref])
  const [pdf, setPdf] = useState<'parado' | 'fazendo' | 'erro'>('parado')

  useEffect(() => { prepararPdf().catch(() => { /* o toque no botão tenta de novo e avisa */ }) }, [])

  async function guardarPdf() {
    setPdf('fazendo')
    try { await baixarAnalisePdf(a, isMobile); setPdf('parado') }
    catch (e) { console.error('PDF da análise', e); setPdf('erro') }
  }

  const v = (n: number) => (oculto ? VALOR_OCULTO : reais(n))
  const t = (s: string) => esconder(s, oculto)

  return (
    <div style={{ minHeight: '100vh', background: COR.fundo, fontFamily: FONTE_SITE }}>
      <AppHeader currentPath={pathname} />
      <header style={{ position: 'relative', background: TOPO_AZUL, color: '#fff', padding: isMobile ? '16px 16px 82px' : '24px 28px 92px' }}>
        <OndasTopo fundo={COR.fundo} />
        <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <h1 style={{ margin: 0, lineHeight: 1 }}><RotuloTopo icone="ti-report-analytics">Análise do mês</RotuloTopo></h1>
            <BotaoOlho tamanho={44} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', marginTop: 10 }}>
            <SeletorMesAno mes={ref.mes} ano={ref.ano} menuAEsquerda onSelect={(mes, ano) => { setRef({ ano, mes }); setPdf('parado') }}
              habilitado={(mes, ano) => meses.some(m => m.ano === ano && m.mes === mes)} />
            <button type="button" onClick={guardarPdf} disabled={pdf === 'fazendo' || a.vazio} style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, padding: '0 20px', borderRadius: 999, border: 'none',
              background: '#fff', color: TINTA, fontSize: 16, fontWeight: 700, fontFamily: 'inherit', width: isMobile ? '100%' : undefined,
              cursor: a.vazio ? 'default' : 'pointer', opacity: a.vazio ? 0.5 : 1,
            }}>
              <i aria-hidden className="ti ti-file-type-pdf" style={{ fontSize: 21 }} />{pdf === 'fazendo' ? 'Preparando…' : 'Gerar PDF'}
            </button>
          </div>
          {pdf === 'erro' && <div role="alert" style={{ marginTop: 10, borderRadius: 10, padding: '10px 12px', fontSize: 15, color: COR.avisoTexto, background: COR.avisoFundo }}>
            Não foi possível gerar o PDF agora. Confira a internet e toque de novo.
          </div>}
          <div style={{ marginTop: 18, fontSize: 14, color: ROTULO_TOPO }}>{a.situacao}</div>
          <p style={{ margin: '4px 0 0', fontSize: isMobile ? 23 : 30, fontWeight: 700, lineHeight: 1.2 }}>{t(a.frase)}</p>
          {!a.vazio && (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)', gap: 10, marginTop: 16 }}>
              {([['Entrou', a.receitas], ['Saiu', a.despesas], [a.sobrou < -0.005 ? 'Faltou' : 'Sobrou', Math.abs(a.sobrou)]] as const).map(([rot, n], i) => (
                <div key={rot} style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 16, padding: '12px 14px',
                  minWidth: 0, gridColumn: isMobile && i === 2 ? '1 / -1' : undefined }}>
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,.85)' }}>{rot}</div>
                  <div style={{ containerType: 'inline-size' }}>
                    <div style={{ ...num, fontSize: numeroQueCabe(28), fontWeight: 700, lineHeight: 1.2 }}>{v(n)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 1176, margin: '0 auto', padding: isMobile ? '4px 14px 100px' : '4px 28px 40px', display: 'grid',
        gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
        {!a.vazio && <Quadros a={a} v={v} t={t} oculto={oculto} isMobile={isMobile} />}
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: COR.textoSuave, gridColumn: '1 / -1' }}>{NOTA_DA_ANALISE}</p>
      </main>
    </div>
  )
}

function Quadros({ a, v, t, oculto, isMobile }: {
  a: AnaliseDoMes; v: (n: number) => string; t: (s: string) => string; oculto: boolean; isMobile: boolean
}) {
  const p = a.plano, s = a.saldo, c = a.comparativo, f = a.cenarios
  const maiorGrupo = Math.max(...a.gastos.grupos.map(g => g.valor), 1)
  const tetoPlano = p ? Math.max(p.receitas.planejado, p.receitas.realizado, p.despesas.planejado, p.despesas.realizado, 1) : 1
  const tetoComp = c ? Math.max(...c.meses.flatMap(m => [m.receitas, m.despesas]), 1) : 1
  const sub: CSSProperties = { margin: '16px 0 4px', fontSize: 15, fontWeight: 700, color: TINTA }
  return (<>
    <Quadro icone="ti-chart-pie" rotulo="Para onde foi" titulo="O que mais pesou" frase={a.gastos.frase} largo={!p}>
      <div style={{ display: 'grid', gap: 12 }}>
        {a.gastos.grupos.map(g => (
          <LinhaBarra key={g.nome} nome={<>{g.nome} <span style={{ color: COR.textoSuave }}>· {g.pct}%</span></>} valor={v(g.valor)} parte={g.valor / maiorGrupo} cor={AZUL} />
        ))}
      </div>
      {a.despesas > 0.005 && (
        <div style={{ marginTop: 18 }}>
          <div aria-hidden style={{ display: 'flex', gap: 2, height: 16 }}>
            {a.gastos.pctFixas > 0 && <div style={{ flex: a.gastos.pctFixas, background: TINTA, borderRadius: 4 }} />}
            {a.gastos.pctFixas < 100 && <div style={{ flex: 100 - a.gastos.pctFixas, background: '#5b8def', borderRadius: 4 }} />}
          </div>
          <div style={{ marginTop: 6 }}>
            <LinhaValor nome={<><Cor cor={TINTA} />Contas fixas · {a.gastos.pctFixas}%</>} valor={v(a.gastos.fixas)} />
            <LinhaValor nome={<><Cor cor="#5b8def" />Gastos variáveis · {100 - a.gastos.pctFixas}%</>} valor={v(a.gastos.variaveis)} />
          </div>
        </div>
      )}
    </Quadro>

    {p && (
      <Quadro icone="ti-calendar-stats" rotulo="Planejado e realizado" titulo="Como ficou o plano" frase={t(p.frase)}>
        <div style={{ display: 'grid', gap: 12 }}>
          {([['Receitas', p.receitas, VERDE], ['Despesas', p.despesas, LARANJA]] as const).map(([nome, x, cor]) => (
            <div key={nome} style={{ display: 'grid', gap: 8 }}>
              <LinhaBarra nome={`${nome} · planejado`} valor={v(x.planejado)} parte={x.planejado / tetoPlano} cor="#94a3b8" />
              <LinhaBarra nome={`${nome} · realizado`} valor={v(x.realizado)} parte={x.realizado / tetoPlano} cor={cor} />
            </div>
          ))}
        </div>
        {([['Passaram do plano', p.passaram, VERMELHO], ['Abaixo do plano', p.abaixo, VERDE]] as const).map(([tit, lista, cor]) => lista.length > 0 && (
          <div key={tit}>
            <h3 style={{ ...sub, color: cor }}>{tit}</h3>
            {lista.slice(0, 3).map(g => <LinhaValor key={g.grupo} nome={g.nome} valor={v(g.valor)} />)}
            {lista.length > 3 && <div style={{ fontSize: 14, color: COR.textoSuave }}>e mais {lista.length - 3}</div>}
          </div>
        ))}
      </Quadro>
    )}

    {a.observacoes.length > 0 && (
      <Quadro largo icone="ti-bulb" rotulo="Para pensar" titulo="O que vale observar">
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', gap: isMobile ? 16 : 22 }}>
          {a.observacoes.map(o => (
            <div key={o.titulo} style={{ display: 'flex', gap: 12 }}>
              <i aria-hidden className={`ti ${o.icone}`} style={{ fontSize: 26, color: COR_DO_TOM[o.tom], flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: TINTA, lineHeight: 1.3 }}>{t(o.titulo)}</h3>
                <p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5, color: TINTA2 }}>{t(o.texto)}</p>
              </div>
            </div>
          ))}
        </div>
      </Quadro>
    )}

    <Quadro icone="ti-scale" rotulo="Bancos e dinheiro" titulo="O seu saldo" frase={t(s.frase)} largo={!c}>
      <div style={{ display: 'grid', gap: 12, marginBottom: 8 }}>
        <LinhaBarra nome="Começou o mês com" valor={v(s.inicial)} parte={s.inicial / Math.max(s.inicial, s.final, 1)} cor="#94a3b8" />
        <LinhaBarra nome={a.emAndamento ? 'Hoje tem' : 'Terminou o mês com'} valor={v(s.final)} parte={s.final / Math.max(s.inicial, s.final, 1)} cor={AZUL} />
      </div>
      {Math.abs(s.investido) > 0.005 && <LinhaValor nome={s.investido > 0 ? 'Investiu' : 'Resgatou dos investimentos'} valor={v(Math.abs(s.investido))} />}
      <div style={{ borderTop: `1px solid ${COR.borda}`, marginTop: 4, paddingTop: 4 }}>
        <LinhaValor forte nome={s.guardou < -0.005 ? 'O saldo diminuiu' : 'Guardou'} valor={v(Math.abs(s.guardou))} cor={s.guardou < -0.005 ? VERMELHO : VERDE} />
      </div>
      {s.meta > 0 && <div style={{ marginTop: 10 }}><LinhaBarra nome="Quanto queria guardar" valor={v(s.meta)} parte={s.guardou / s.meta} cor={VERDE} /></div>}
    </Quadro>

    {c && (
      <Quadro icone="ti-chart-bar" rotulo="Mês a mês" titulo="Comparado com antes" frase={t(c.frase)}>
        <div style={{ display: 'flex', gap: 16, fontSize: 14, color: TINTA2, marginBottom: 10 }}>
          <span><Cor cor={VERDE} />Entrou</span><span><Cor cor={LARANJA} />Saiu</span>
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          {c.meses.map(m => {
            const atual = m.ano === a.ano && m.mes === a.mes
            return (
              <div key={m.rotulo} style={{ display: 'grid', gridTemplateColumns: '50px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 14, color: TINTA, fontWeight: atual ? 700 : 400 }}>{m.rotulo}</span>
                <div style={{ display: 'grid', gap: 3 }}>
                  {([['Entrou', m.receitas, VERDE], ['Saiu', m.despesas, LARANJA]] as const).map(([nome, x, cor]) => (
                    <div key={nome} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 104px', gap: 8, alignItems: 'center' }}>
                      <div aria-hidden style={{ height: 10, borderRadius: 4, background: cor, width: x > 0 ? `${Math.max(x / tetoComp * 100, 1)}%` : 0 }} />
                      <span aria-label={`${nome} ${v(x)}`} style={{ ...num, fontSize: 14, textAlign: 'right', color: TINTA, fontWeight: atual ? 700 : 400 }}>{v(x)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        {c.mudancas.length > 0 && (<>
          <h3 style={sub}>O que mais mudou desde {c.mesAnterior}</h3>
          {c.mudancas.map(m => <LinhaValor key={m.nome} nome={m.nome} valor={`${v(Math.abs(m.dif))} a ${m.dif > 0 ? 'mais' : 'menos'}`} />)}
        </>)}
      </Quadro>
    )}

    {f && (
      <Quadro largo icone="ti-route" rotulo="Daqui para a frente" titulo="Como os próximos meses podem terminar" frase={t(f.frase)}>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 10 }}>
          {f.lista.map(k => {
            const ativo = k.id === f.escolhido
            return (
              <div key={k.id} style={{ background: '#f3f8fe', border: ativo ? `2px solid ${TINTA}` : `1px solid ${BORDA_CLARA}`, borderRadius: 14, padding: '12px 14px', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 16, fontWeight: 700, color: TINTA }}>
                  {k.nome}{ativo && <span style={{ fontSize: 13, color: AMBAR_ESCURO, alignSelf: 'center' }}>o seu cenário</span>}
                </div>
                <div style={{ fontSize: 14, color: TINTA2, marginTop: 4 }}>{f.mesDeHoje} termina com</div>
                <div style={{ containerType: 'inline-size' }}>
                  <div style={{ ...num, fontSize: numeroQueCabe(26), fontWeight: 700, color: k.fimDoMes < -0.005 ? VERMELHO : TINTA }}>{v(k.fimDoMes)}</div>
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.4, color: TINTA2, marginTop: 4 }}>{k.explica}</div>
              </div>
            )
          })}
        </div>
        {f.meses.length > 1 && <Colunas f={f} oculto={oculto} v={v} sub={sub} isMobile={isMobile} />}
      </Quadro>
    )}
  </>)
}

const COR_DO_TOM: Record<Observacao['tom'], string> = { bom: VERDE, atencao: AMBAR_ESCURO, neutro: TINTA }

function Cor({ cor }: { cor: string }) {
  return <span aria-hidden style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: cor, marginRight: 7 }} />
}

/** Com quanto cada mês pode terminar, no cenário da pessoa: uma coluna por mês, com o valor nela. */
function Colunas({ f, oculto, v, sub, isMobile }: { isMobile: boolean; f: NonNullable<AnaliseDoMes['cenarios']>; oculto: boolean; v: (n: number) => string; sub: CSSProperties }) {
  const ALTO = 130, rotulo = isMobile ? 40 : 22
  const max = Math.max(...f.meses.map(m => m.valor), 0), min = Math.min(...f.meses.map(m => m.valor), 0)
  const faixa = max - min || 1
  const acima = ALTO * max / faixa
  return (<>
    <h3 style={{ ...sub, marginTop: 20 }}>Com quanto cada mês pode terminar, no cenário {f.lista.find(k => k.id === f.escolhido)!.nome.toLowerCase()}</h3>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${f.meses.length}, minmax(0, 1fr))` }}>
      {f.meses.map(m => {
        const neg = m.valor < -0.005, h = ALTO * Math.abs(m.valor) / faixa
        const valor = <div style={{ ...num, fontSize: 14, fontWeight: 700, color: neg ? VERMELHO : TINTA, textAlign: 'center', lineHeight: '18px' }}>{oculto ? '••••'
          // No celular a unidade desce: seis valores de seis dígitos não cabem lado a lado.
          : isMobile ? valorCurto(m.valor).split(' ').map(x => <div key={x}>{x}</div>) : valorCurto(m.valor)}</div>
        return (
          <div key={m.rotulo} role="img" aria-label={`${m.rotulo}: ${v(m.valor)}`} title={`${m.rotulo}: ${v(m.valor)}`}>
            <div style={{ height: acima + rotulo, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', borderBottom: '1px solid #94a3b8' }}>
              {!neg && <>{valor}<div style={{ width: '58%', maxWidth: 64, height: h, background: AZUL, borderRadius: '4px 4px 0 0' }} /></>}
            </div>
            <div style={{ height: ALTO - acima + (min < 0 ? rotulo : 0), display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {neg && <><div style={{ width: '58%', maxWidth: 64, height: h, background: VERMELHO, borderRadius: '0 0 4px 4px' }} />{valor}</>}
            </div>
            <div style={{ fontSize: 13, color: TINTA2, textAlign: 'center', marginTop: 4 }}>{m.rotulo}</div>
          </div>
        )
      })}
    </div>
  </>)
}
