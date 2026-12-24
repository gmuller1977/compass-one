import { useLayoutEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogoCompass, NomeCompass } from '../components/LogoCompass'
import { tirarApresentacaoEstatica } from '../utils/apresentacaoEstatica'
import { hrefDoApp } from '../utils/site'
import { entrarNaListaDeEspera, validarInscricao, type Inscricao } from '../utils/listaEspera'

/**
 * "Fale com o Educador" (18/11/2026, pedido do Guilherme): a página do site
 * público (www) para onde o botão do app leva, com as três formas de
 * aprender com o educador financeiro: o e-book do passo a passo, o grupo de
 * estudos e a sessão de diagnóstico. Desde 24/12/2026 no mesmo estilo direto
 * da Apresentacao.tsx (sem analogia de voo, sem persuasão): o que é, o que
 * inclui, quanto custa e como contratar.
 *
 * Nada aqui promete resultado: o que se oferece é aprender e ter clareza.
 * Educação financeira, nunca recomendação de investimento.
 *
 * A sessão vai para o WhatsApp com a mensagem pronta; o grupo tem a lista de
 * espera gravada no banco (listaEspera.ts, migração 027), para o aviso quando
 * abrir; o e-book e o individual também vão para o WhatsApp até haver o link
 * de venda (20/11/2026: e-mail no celular perde gente no caminho).
 */

/** Quem conduz (decisão de 16/11/2026: foto e nome). Para a foto, salvar em public/ e preencher `foto`. */
const EDUCADOR: { nome: string; foto: string | null } = { nome: 'Guilherme Müller', foto: null }

/** WhatsApp do educador (18/11/2026): agenda a sessão e recebe a lista de espera do grupo. */
const WHATSAPP = '5547988231323'
const whatsapp = (texto: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`

type Opcao = {
  id: string
  nome: string
  texto: string
  itens: string[]
  preco: string
  precoNota: string
  botao: string
  /** Ausente no grupo: o botão abre a lista de espera ali mesmo. */
  href?: string
}

const OPCOES: Opcao[] = [
  {
    id: 'diagnostico',
    nome: 'Sessão de diagnóstico',
    texto: 'Uma conversa individual de 45 minutos sobre os seus números.',
    itens: ['Online, por vídeo', 'Plano do mês montado na sessão', 'As 3 primeiras ações para você fazer'],
    preco: 'R$ 247,00',
    precoNota: 'por sessão',
    botao: 'Agendar pelo WhatsApp',
    href: whatsapp('Olá! Quero agendar uma sessão de diagnóstico de 45 minutos.'),
  },
  {
    id: 'individual',
    nome: 'Acompanhamento individual',
    texto: 'Dez encontros individuais para organizar o plano do mês, as dívidas e as metas.',
    itens: ['10 encontros online', 'E-book e grupo de estudos incluídos, quando saírem', 'Contato direto com o educador'],
    preco: 'Sob consulta',
    precoNota: 'valor combinado pelo WhatsApp',
    botao: 'Perguntar pelo WhatsApp',
    href: whatsapp('Olá! Quero saber mais sobre o acompanhamento individual de 10 encontros.'),
  },
  {
    id: 'ebook',
    nome: 'E-book: Compass One passo a passo',
    texto: 'Um guia para planejar o mês com o app, tela por tela.',
    itens: ['Do cadastro das contas ao primeiro plano', 'Como ler o Radar e o saldo do fim do mês', 'Como simular uma compra antes de fazer'],
    // Pronto o e-book (24/12/2026: em produção), volta a R$ 97,00, pagamento único.
    preco: 'Em breve',
    precoNota: 'avisamos pelo WhatsApp quando ficar pronto',
    botao: 'Pedir para ser avisado',
    href: whatsapp('Olá! Quero ser avisado quando o e-book do Compass One ficar pronto.'),
  },
  {
    id: 'grupo',
    nome: 'Grupo de estudos',
    texto: 'Um grupo para estudar com outras pessoas e tirar dúvidas com o educador.',
    itens: ['Grupo no WhatsApp', 'Encontros semanais online'],
    preco: 'Em breve',
    precoNota: 'avisamos por e-mail ou WhatsApp quando abrir',
    botao: 'Entrar na lista de espera',
  },
]

/** Como funciona a sessão de diagnóstico, em três passos. */
const PASSOS = [
  { titulo: 'Chame no WhatsApp', texto: 'Combinamos o dia, o horário e a forma de pagamento.' },
  { titulo: 'Conversamos por vídeo', texto: 'Olhamos o que você recebe, as contas, o cartão e as dívidas.' },
  { titulo: 'Você recebe o plano', texto: 'O plano do mês e as 3 primeiras ações para fazer.' },
]

const PERGUNTAS = [
  { p: 'O app continua grátis?', r: 'Sim. O Compass One é grátis e completo. As opções desta página são separadas e só para quem quiser ajuda pessoal.' },
  { p: 'Preciso usar o Compass One para fazer a sessão?', r: 'Não. Se você já usa, olhamos os números direto no app.' },
  { p: 'Tem recomendação de investimento?', r: 'Não. O assunto é organizar o dinheiro do mês. As decisões são suas.' },
]

const CSS = `
.fe { --noite: #070c18; --tinta: #0b2545; --tinta2: #475569; --ambar: #f5b942; --linha: #d5deea;
  color: var(--tinta); background: #fff; font-size: 17px; line-height: 1.55; min-height: 100vh; overflow-x: clip; -webkit-font-smoothing: antialiased; }
.fe a { color: inherit; }
.fe a:focus-visible, .fe button:focus-visible, .fe summary:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; border-radius: 6px; }
.fe-topo a:focus-visible { outline-color: var(--ambar); }
.fe h1, .fe h2, .fe h3 { text-wrap: balance; line-height: 1.12; letter-spacing: -.015em; }
.fe p { text-wrap: pretty; }
.fe h2 { font-size: 30px; }
.fe h3 { font-size: 21px; }
.fe-in { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
.fe-sec { padding: 64px 0; }
.fe-claro { background: #f4f7fc; }
.fe-sub { color: var(--tinta2); margin-top: 12px; max-width: 64ch; }

.fe-topo { background: linear-gradient(180deg, #070c18 0%, #111c3f 55%, #1e40af 130%); color: #fff; }
.fe-nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; }
.fe-marca { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font-size: 20px; text-decoration: none; white-space: nowrap; }
.fe-voltar { display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 10px; border: 1px solid rgba(255,255,255,.5);
  font-weight: 600; font-size: 16px; text-decoration: none; white-space: nowrap; }
.fe-voltar:hover { background: rgba(255,255,255,.1); }
.fe-hero { padding: 36px 0 56px; }
.fe-hero h1 { font-size: 38px; max-width: 18ch; }
.fe-hero p { font-size: 18px; color: rgba(255,255,255,.88); margin-top: 18px; max-width: 56ch; }

.fe-opcoes { display: grid; gap: 20px; }
.fe-opcao { display: flex; flex-direction: column; padding: 24px; border: 1px solid var(--linha); border-radius: 16px; background: #fff; }
.fe-opcao > h2 { font-size: 24px; }
.fe-opcao > p { margin-top: 8px; color: var(--tinta2); }
.fe-opcao ul { list-style: none; display: grid; gap: 8px; margin: 18px 0 22px; }
.fe-opcao li { display: flex; gap: 10px; align-items: flex-start; }
.fe-opcao li i { color: #15803d; font-size: 20px; margin-top: 3px; flex-shrink: 0; }
.fe-preco { margin: auto 0 16px; padding-top: 16px; border-top: 1px solid var(--linha); }
.fe-preco b { display: block; font-size: 26px; line-height: 1.2; }
.fe-preco span { font-size: 16px; color: var(--tinta2); }
.fe-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 12px 24px; border-radius: 10px; border: 0; cursor: pointer;
  font: inherit; font-weight: 700; text-align: center; text-decoration: none; background: var(--tinta); color: #fff !important; transition: background .15s; }
.fe-btn:hover { background: #1e40af; }
.fe-btn:disabled { opacity: .7; cursor: default; }

.fe-form { display: grid; gap: 12px; }
.fe-form label { display: grid; gap: 4px; font-size: 16px; font-weight: 600; }
.fe-form label small { font-size: 15px; font-weight: 400; color: var(--tinta2); }
.fe-form input { width: 100%; min-height: 48px; padding: 10px 12px; border-radius: 10px; border: 1px solid #64748b; font: inherit; color: var(--tinta); background: #fff; }
.fe-form input:focus { outline: 3px solid #2563eb; outline-offset: 1px; }
.fe-erro { font-size: 16px; color: #b91c1c; font-weight: 600; }
.fe-ok { display: flex; gap: 10px; align-items: flex-start; padding: 14px; border-radius: 10px; background: #f0fdf4; color: #14532d !important; }
.fe-ok i { font-size: 22px; color: #15803d; flex-shrink: 0; }
.fe-letra { font-size: 15px; color: var(--tinta2); }

.fe-passos { list-style: none; counter-reset: p; display: grid; gap: 28px; margin-top: 32px; }
.fe-passos li { counter-increment: p; padding-top: 18px; border-top: 2px solid var(--tinta); }
.fe-passos h3::before { content: counter(p) '. '; }
.fe-passos p { margin-top: 8px; color: var(--tinta2); }
.fe-foto { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; margin-bottom: 18px; display: block; }
.fe-link { display: inline-block; margin-top: 16px; font-weight: 600; color: #1e40af !important; text-underline-offset: 3px; }

.fe-faq { margin-top: 24px; border-top: 1px solid var(--linha); max-width: 820px; }
.fe-faq details { border-bottom: 1px solid var(--linha); }
.fe-faq summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 60px; padding: 14px 0; font-weight: 600; font-size: 18px; cursor: pointer; list-style: none; }
.fe-faq summary::-webkit-details-marker { display: none; }
.fe-faq summary i { font-size: 20px; flex-shrink: 0; transition: transform .2s; }
.fe-faq details[open] summary i { transform: rotate(180deg); }
.fe-faq details p { padding: 0 36px 20px 0; color: var(--tinta2); }

.fe-rodape { background: #070c18; color: rgba(255,255,255,.8); font-size: 15px; padding: 18px 0; }
.fe-rodape .fe-in { display: flex; flex-wrap: wrap; gap: 6px 24px; align-items: center; }
.fe-rodape a { display: inline-flex; align-items: center; min-height: 44px; text-underline-offset: 3px; }
.fe-rodape span { margin-right: auto; }

@media (min-width: 700px) {
  .fe-opcoes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fe-opcao { padding: 28px; }
  .fe-passos { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (min-width: 960px) {
  .fe-sec { padding: 80px 0; }
  .fe h2 { font-size: 36px; }
  .fe-opcao > h2 { font-size: 26px; }
  .fe-hero h1 { font-size: 52px; }
  .fe-hero p { font-size: 20px; }
}
@media (prefers-reduced-motion: reduce) { .fe * { transition: none !important; } }
`

export default function FaleComEducador() {
  useLayoutEffect(() => { tirarApresentacaoEstatica() }, [])
  useLayoutEffect(() => {
    const antes = document.title
    document.title = 'Fale com o Educador · Compass One'
    return () => { document.title = antes }
  }, [])
  const ano = new Date().getFullYear()

  return (
    <div className="fe">
      <style>{CSS}</style>

      <header className="fe-topo">
        <div className="fe-in">
          <nav className="fe-nav" aria-label="Principal">
            <Link to="/" className="fe-marca" aria-label="Compass One, página inicial"><LogoCompass size={34} /><NomeCompass /></Link>
            <a href={hrefDoApp('/')} className="fe-voltar">Abrir o app</a>
          </nav>
          <div className="fe-hero">
            <h1>Fale com o educador financeiro</h1>
            <p>O app é grátis e você pode usar sozinho. Se quiser ajuda para organizar o seu dinheiro, estas são as opções.</p>
          </div>
        </div>
      </header>

      <main>
        <section className="fe-sec fe-claro" aria-label="Opções">
          <div className="fe-in fe-opcoes">
            {OPCOES.map(o => (
              <section key={o.id} className="fe-opcao" aria-labelledby={`t-${o.id}`}>
                <h2 id={`t-${o.id}`}>{o.nome}</h2>
                <p>{o.texto}</p>
                <ul>{o.itens.map(t => <li key={t}><i className="ti ti-check" aria-hidden />{t}</li>)}</ul>
                <div className="fe-preco"><b>{o.preco}</b><span>{o.precoNota}</span></div>
                {o.href
                  ? <a href={o.href} target="_blank" rel="noreferrer" className="fe-btn">{o.botao}</a>
                  : <ListaDeEspera botao={o.botao} />}
              </section>
            ))}
          </div>
        </section>

        <section className="fe-sec" aria-labelledby="t-como">
          <div className="fe-in">
            <h2 id="t-como">Como funciona a sessão de diagnóstico</h2>
            <ol className="fe-passos">
              {PASSOS.map(p => <li key={p.titulo}><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}
            </ol>
          </div>
        </section>

        <section className="fe-sec fe-claro" aria-labelledby="t-quem">
          <div className="fe-in">
            {EDUCADOR.foto && <img className="fe-foto" src={EDUCADOR.foto} alt={`Foto de ${EDUCADOR.nome}`} width={96} height={96} />}
            <h2 id="t-quem">Quem é o educador</h2>
            <p className="fe-sub">
              {EDUCADOR.nome} é educador financeiro e criador do Compass One. O app nasceu da planilha que ele usava com as pessoas que
              acompanhou, uma a uma.
            </p>
            <a href={whatsapp('Olá! Tenho uma dúvida sobre as opções do Compass One.')} target="_blank" rel="noreferrer" className="fe-link">Tirar uma dúvida pelo WhatsApp</a>
          </div>
        </section>

        <section className="fe-sec" aria-labelledby="t-faq">
          <div className="fe-in">
            <h2 id="t-faq">Dúvidas</h2>
            <div className="fe-faq">
              {PERGUNTAS.map(q => <details key={q.p}><summary>{q.p}<i className="ti ti-chevron-down" aria-hidden /></summary><p>{q.r}</p></details>)}
            </div>
          </div>
        </section>
      </main>

      <footer className="fe-rodape">
        <div className="fe-in">
          <span>© {ano} Compass One</span>
          <Link to="/privacidade">Política de privacidade</Link>
          <Link to="/termos">Termos de uso</Link>
        </div>
      </footer>
    </div>
  )
}

/** O botão do grupo abre o formulário ali mesmo; a inscrição vai para o banco. */
function ListaDeEspera({ botao }: { botao: string }) {
  const [aberto, setAberto] = useState(false)
  const [dados, setDados] = useState<Inscricao>({ nome: '', email: '', whatsapp: '' })
  const [erro, setErro] = useState<string | null>(null)
  const [estado, setEstado] = useState<'editando' | 'enviando' | 'pronto'>('editando')

  if (estado === 'pronto') {
    return (
      <p className="fe-ok" role="status"><i className="ti ti-circle-check" aria-hidden />
        <span>Pronto, {dados.nome.trim().split(' ')[0]}! Você está na lista. Avisamos por e-mail{dados.whatsapp.trim() ? ' ou WhatsApp' : ''} quando o grupo abrir.</span></p>
    )
  }
  if (!aberto) {
    return <button type="button" className="fe-btn" onClick={() => setAberto(true)}>{botao}</button>
  }
  const mudar = (campo: keyof Inscricao) => (e: React.ChangeEvent<HTMLInputElement>) => { setDados(d => ({ ...d, [campo]: e.target.value })); setErro(null) }
  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    const problema = validarInscricao(dados)
    if (problema) { setErro(problema); return }
    setEstado('enviando')
    const r = await entrarNaListaDeEspera('grupo', dados)
    if (r === 'ok') setEstado('pronto')
    else { setEstado('editando'); setErro('Não deu para salvar agora. Tente de novo em instantes.') }
  }
  return (
    <form className="fe-form" id="lista-grupo" onSubmit={enviar} noValidate>
      <label>Nome<input value={dados.nome} onChange={mudar('nome')} autoComplete="name" autoFocus /></label>
      <label>E-mail<input type="email" inputMode="email" value={dados.email} onChange={mudar('email')} autoComplete="email" /></label>
      <label>WhatsApp <small>(opcional, com DDD)</small><input type="tel" inputMode="numeric" value={dados.whatsapp} onChange={mudar('whatsapp')} autoComplete="tel" placeholder="(47) 99999-9999" /></label>
      {erro && <p className="fe-erro" role="alert">{erro}</p>}
      <button type="submit" className="fe-btn" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Quero ser avisado'}</button>
      <p className="fe-letra">Usamos esses dados só para avisar sobre o grupo de estudos. Veja a <Link to="/privacidade">política de privacidade</Link>.</p>
    </form>
  )
}
