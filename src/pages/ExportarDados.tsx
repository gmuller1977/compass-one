import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AppHeader from '../components/AppHeader'
import PageHeader from '../components/PageHeader'
import { FONTE_SITE, NOITE, BORDA_CLARA, TINTA } from '../components/mobile/estilo'
import { CabecalhoCartao } from '../components/mobile/ui'
import { useIsMobile } from '../components/configuracoes/CfgShared'
import { COR } from '../utils/cores'
import { useApp } from '../context/AppContext'
import type { DadosMes } from '../context/AppContext'
import { baixarXlsx, nomeDeArquivo } from '../utils/planilhaXlsx'
import { baixarCsv } from '../utils/planilhaCsv'
import { abaDosLancamentos, csvDosLancamentos, linhasDoMes } from '../utils/exportarLancamentos'
import { enviarParaGoogle, googlePlanilhasDisponivel, prepararGoogle } from '../utils/googlePlanilhas'
import { csvPlanoRealizado, mesesDoRelatorio, relatorioPlanoRealizado } from '../utils/relatorioPlanoRealizado'

/**
 * "Exportar dados" (02/12/2026, pedido do Guilherme): no menu, em Minha
 * conta, e não um botão em cada tela, porque não é usado com frequência.
 * Duas exportações, em Excel ou CSV:
 *   - Lançamentos de um mês: uma conta, um cartão, o dinheiro, ou tudo
 *     (utils/exportarLancamentos);
 *   - Planejado × Realizado do ano, por categoria e mês a mês, a mesma régua
 *     do Radar (utils/relatorioPlanoRealizado).
 * O arquivo nasce no aparelho; nada é enviado a ninguém.
 * Google Planilhas (mesmo dia, pedido dele): as mesmas abas vão para uma
 * planilha no Drive da pessoa, só de ida (utils/googlePlanilhas). Só aparece
 * com VITE_GOOGLE_CLIENT_ID configurado.
 */
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

type Formato = 'xlsx' | 'csv' | 'google'

export default function ExportarDados() {
  const { pathname } = useLocation()
  const isMobile = useIsMobile()
  const { contas, categorias, planos, extratoData, faturaData } = useApp()
  const hoje = new Date()
  const [formato, setFormato] = useState<Formato>('xlsx')
  const [mes, setMes] = useState(hoje.getMonth())
  const [ano, setAno] = useState(hoje.getFullYear())
  const [conta, setConta] = useState('todas')
  const [anoPlano, setAnoPlano] = useState(hoje.getFullYear())
  const [aviso, setAviso] = useState<{ qual: 'lanc' | 'plano'; texto: string; ok?: boolean; url?: string } | null>(null)
  const [enviando, setEnviando] = useState<'lanc' | 'plano' | null>(null)
  useEffect(() => { if (formato === 'google') prepararGoogle() }, [formato])

  async function paraOGoogle(qual: 'lanc' | 'plano', abas: Parameters<typeof enviarParaGoogle>[0]) {
    setEnviando(qual); setAviso(null)
    try {
      const { url, nova } = await enviarParaGoogle(abas)
      setAviso({ qual, ok: true, url, texto: nova
        ? 'Pronto! Criamos a planilha "Compass One · meus dados" no seu Google Drive.'
        : 'Pronto! A sua planilha no Google foi atualizada.' })
    } catch (e) {
      setAviso({ qual, texto: e instanceof Error ? e.message : 'Não foi possível enviar para o Google. Tente de novo.' })
    } finally { setEnviando(null) }
  }

  const anosComDados = (() => {
    const s = new Set<number>([hoje.getFullYear()])
    for (const k of [...Object.keys(extratoData), ...Object.keys(faturaData)]) {
      const a = Number(k.slice(-7, -3)); if (a > 2000) s.add(a)
    }
    for (const a of Object.keys(planos)) s.add(Number(a))
    return [...s].sort((a, b) => b - a)
  })()
  const bancos = contas.filter(c => c.tipo !== 'cartao')
  const cartoes = contas.filter(c => c.tipo === 'cartao')
  const nomeBanco = (c: typeof contas[number]) => `${c.banco || c.nome}${c.apelido ? ` · ${c.apelido}` : ''}`
  const nomeEscolha = conta === 'todas' ? 'Todas as contas' : conta === 'dinheiro' ? 'Dinheiro'
    : (() => { const c = contas.find(x => x.id === conta); return c ? (c.tipo === 'cartao' ? `Cartão ${c.nome}` : nomeBanco(c)) : '' })()

  const dados = { contas, categorias, planos, extratoData, faturaData }
  const mesAno = `${ano}-${String(mes + 1).padStart(2, '0')}`

  function baixarLancamentos() {
    const linhas = linhasDoMes(conta, ano, mes, dados)
    if (!linhas.length) { setAviso({ qual: 'lanc', texto: `Não há lançamentos em ${MESES[mes].toLowerCase()} de ${ano} nessa conta.` }); return }
    setAviso(null)
    const nome = nomeDeArquivo('compass-one', 'lancamentos', nomeEscolha, mesAno)
    const aba = abaDosLancamentos(nomeEscolha, ano, mes, linhas)
    if (formato === 'google') {
      // Uma aba por mês e conta: enviar outro mês não apaga o anterior.
      void paraOGoogle('lanc', [{ ...aba, nome: `${MESES[mes].slice(0, 3)} ${ano} · ${nomeEscolha}`.slice(0, 31) }])
      return
    }
    if (formato === 'xlsx') baixarXlsx(nome, [aba])
    else baixarCsv(nome.replace(/\.xlsx$/, '.csv'), csvDosLancamentos(linhas))
  }

  function baixarPlano() {
    const ateMes = anoPlano < hoje.getFullYear() ? 11 : anoPlano === hoje.getFullYear() ? hoje.getMonth() : -1
    if (ateMes < 0) { setAviso({ qual: 'plano', texto: `${anoPlano} ainda não começou: não há realizado para comparar.` }); return }
    setAviso(null)
    const meses = mesesDoRelatorio({
      ano: anoPlano, ateMes, extratoData: extratoData as Record<string, DadosMes>,
      faturaData: faturaData as Record<string, unknown>, contas, categorias, planos,
    })
    const nome = nomeDeArquivo('compass-one', 'planejado-x-realizado', String(anoPlano))
    if (formato === 'google') { void paraOGoogle('plano', relatorioPlanoRealizado(meses, anoPlano, categorias)); return }
    if (formato === 'xlsx') baixarXlsx(nome, relatorioPlanoRealizado(meses, anoPlano, categorias))
    else baixarCsv(nome.replace(/\.xlsx$/, '.csv'), csvPlanoRealizado(meses, categorias))
  }

  const cartao = { background: COR.branco, border: `1px solid ${BORDA_CLARA}`, borderRadius: 20, boxShadow: '0 10px 28px rgba(11,37,69,.08)', padding: isMobile ? 18 : 24 } as const
  const rotulo = { display: 'block', fontSize: 13, fontWeight: 600, color: COR.textoSuave, marginBottom: 6 } as const
  const campo = {
    width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '0 12px', borderRadius: 10,
    border: `1.5px solid ${COR.borda}`, fontSize: 16, color: COR.texto, fontFamily: 'inherit', background: COR.branco,
  } as const
  const botao = {
    marginTop: 16, padding: '10px 18px', minHeight: 44, borderRadius: 10, fontSize: 15, fontWeight: 700, border: 'none',
    cursor: 'pointer', fontFamily: 'inherit', background: NOITE, color: COR.branco,
    display: 'inline-flex', alignItems: 'center', gap: 8,
  } as const
  const rotuloBotao = (qual: 'lanc' | 'plano') => enviando === qual ? 'Enviando…'
    : formato === 'google' ? (qual === 'lanc' ? 'Enviar lançamentos ao Google' : 'Enviar ao Google Planilhas')
    : qual === 'lanc' ? 'Baixar lançamentos' : 'Baixar planejado × realizado'
  const iconeBotao = formato === 'google' ? 'ti-cloud-upload' : 'ti-download'
  const pilula = (ativa: boolean) => ({
    flex: 1, minHeight: 44, borderRadius: 10, fontSize: isMobile ? 14 : 15, padding: '6px 4px', lineHeight: 1.2, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    border: `1.5px solid ${TINTA}`, background: ativa ? TINTA : COR.branco, color: ativa ? COR.branco : TINTA,
  } as const)
  const avisoDe = (qual: 'lanc' | 'plano') => aviso?.qual === qual && (
    <div role="status" style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5, borderRadius: 10, padding: '10px 12px',
      color: aviso.ok ? COR.sucessoTexto : COR.avisoTexto, background: aviso.ok ? COR.sucessoFundo : COR.avisoFundo }}>
      {aviso.texto}
      {aviso.url && <> <a href={aviso.url} target="_blank" rel="noopener noreferrer"
        style={{ color: COR.sucessoTexto, fontWeight: 700, whiteSpace: 'nowrap' }}>Abrir a planilha ›</a></>}
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: COR.fundo, fontFamily: FONTE_SITE }}>
      <AppHeader currentPath={pathname} />
      <PageHeader site fundo={COR.fundo} mb={4} icon="ti-file-export" rotulo="Minha conta" title="Exportar dados"
        subtitle={googlePlanilhasDisponivel ? "Seus lançamentos e o planejado × realizado no Excel, em CSV ou no Google Planilhas" : "Baixe seus lançamentos e o planejado × realizado para abrir no Excel ou no Google Planilhas"} />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: isMobile ? '4px 14px 90px' : '8px 28px 40px', display: 'grid', gap: 16 }}>
        <div style={cartao}>
          <CabecalhoCartao icone="ti-file-spreadsheet" rotulo="Vale para os dois arquivos">Formato</CabecalhoCartao>
          <div role="radiogroup" aria-label="Formato" style={{ display: 'flex', gap: 8 }}>
            <button role="radio" aria-checked={formato === 'xlsx'} onClick={() => setFormato('xlsx')} style={pilula(formato === 'xlsx')}>Excel (.xlsx)</button>
            <button role="radio" aria-checked={formato === 'csv'} onClick={() => setFormato('csv')} style={pilula(formato === 'csv')}>CSV</button>
            {googlePlanilhasDisponivel && (
              <button role="radio" aria-checked={formato === 'google'} onClick={() => setFormato('google')} style={pilula(formato === 'google')}>Google Planilhas</button>
            )}
          </div>
          <p style={{ fontSize: 13, color: COR.textoSuave, margin: '10px 0 0', lineHeight: 1.5 }}>
            {formato === 'xlsx'
              ? 'Já vem formatado, com R$, datas e totais. O Planejado × Realizado vem em abas: resumo, despesas e receitas.'
              : formato === 'csv'
                ? 'Texto simples, separado por ponto e vírgula, para importar em outro programa. Sem formatação nem totais.'
                : 'Vai para a planilha "Compass One · meus dados" no seu Google Drive, com as mesmas abas do Excel. Na primeira vez o Google pede a sua autorização. Cada envio atualiza as abas; se você apagar a planilha, o Compass cria outra no próximo envio.'}
          </p>
        </div>

        <div style={cartao}>
          <CabecalhoCartao icone="ti-list-details" rotulo="Banco, cartão e dinheiro">Lançamentos do mês</CabecalhoCartao>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12 }}>
            <label><span style={rotulo}>Conta</span>
              <select value={conta} onChange={e => setConta(e.target.value)} style={campo}>
                <option value="todas">Todas as contas</option>
                {bancos.map(c => <option key={c.id} value={c.id}>{nomeBanco(c)}</option>)}
                <option value="dinheiro">Dinheiro</option>
                {cartoes.map(c => <option key={c.id} value={c.id}>Cartão {c.nome}</option>)}
              </select>
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <label style={{ flex: 3 }}><span style={rotulo}>Mês</span>
                <select value={mes} onChange={e => setMes(Number(e.target.value))} style={campo}>
                  {MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
              </label>
              <label style={{ flex: 2 }}><span style={rotulo}>Ano</span>
                <select value={ano} onChange={e => setAno(Number(e.target.value))} style={campo}>
                  {anosComDados.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
            </div>
          </div>
          <p style={{ fontSize: 13, color: COR.textoSuave, margin: '10px 0 0', lineHeight: 1.5 }}>
            Data, conta, descrição, categoria, forma, parcela, valor e status (lançado, paga, recebida, conferida).
            Contas fixas entram quando marcadas; no cartão, as compras da fatura que vence no mês.
          </p>
          <button onClick={baixarLancamentos} disabled={!!enviando} style={{ ...botao, opacity: enviando ? 0.7 : 1 }}><i aria-hidden className={`ti ${iconeBotao}`} style={{ fontSize: 18 }} />{rotuloBotao('lanc')}</button>
          {avisoDe('lanc')}
        </div>

        <div style={cartao}>
          <CabecalhoCartao icone="ti-radar-2" rotulo="Os números do Radar">Planejado × Realizado</CabecalhoCartao>
          <label style={{ display: 'block', maxWidth: isMobile ? undefined : 200 }}><span style={rotulo}>Ano</span>
            <select value={anoPlano} onChange={e => setAnoPlano(Number(e.target.value))} style={campo}>
              {anosComDados.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <p style={{ fontSize: 13, color: COR.textoSuave, margin: '10px 0 0', lineHeight: 1.5 }}>
            Cada categoria, mês a mês, de janeiro até {anoPlano === hoje.getFullYear() ? 'este mês' : 'dezembro'}: planejado,
            realizado e a diferença. Realizado é só o que já saiu ou entrou, como no Radar.
          </p>
          <button onClick={baixarPlano} disabled={!!enviando} style={{ ...botao, opacity: enviando ? 0.7 : 1 }}><i aria-hidden className={`ti ${iconeBotao}`} style={{ fontSize: 18 }} />{rotuloBotao('plano')}</button>
          {avisoDe('plano')}
        </div>
      </div>
    </div>
  )
}
