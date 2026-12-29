import { useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LogoCompass, NomeCompass } from '../components/LogoCompass'
import { tirarApresentacaoEstatica } from '../utils/apresentacaoEstatica'
import { PERGUNTAS_FREQUENTES } from '../utils/perguntasFrequentes'
import { hrefDoApp } from '../utils/site'
import { codigoRecebido } from '../utils/indicacaoLocal'

/**
 * A apresentação direta (24/12/2026, pedido do Guilherme: "sem analogias,
 * algo direto, simples, que a pessoa se interesse em usar; como será
 * gratuito, não necessita de analogia ou persuasão"). Diz o que o app faz,
 * mostra as telas e deixa criar a conta. Substitui a página do voo
 * (LandingPageV2, arquivada em /v2).
 *
 * Nada de metáfora de viagem, de lista de dores nem de promessa de
 * resultado. As telas são capturas reais do app com uma conta de exemplo; ao
 * mudar o desenho do app, refazer as imagens de public/landing/app-*.webp.
 * Só CSS, sem medir a tela: a página sai pronta no HTML (prerender.tsx).
 */

const CSS = `
.ap { --noite: #070c18; --tinta: #0b2545; --tinta2: #475569; --ambar: #f5b942; --linha: #d5deea;
  color: var(--tinta); background: #fff; font-size: 17px; line-height: 1.55; overflow-x: clip; -webkit-font-smoothing: antialiased; }
.ap a { color: inherit; }
.ap a:focus-visible, .ap summary:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; border-radius: 6px; }
.ap-topo a:focus-visible { outline-color: var(--ambar); }
.ap h1, .ap h2, .ap h3 { text-wrap: balance; line-height: 1.12; letter-spacing: -.015em; }
.ap p { text-wrap: pretty; }
.ap img { display: block; width: 100%; height: auto; }
.ap-in { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
.ap-sec { padding: 72px 0; }
.ap h2 { font-size: 30px; }
.ap-sub { color: var(--tinta2); margin-top: 12px; max-width: 60ch; }
.ap-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 12px 28px; border-radius: 10px;
  background: var(--ambar); color: var(--noite) !important; font-weight: 700; text-decoration: none; transition: background .15s; }
.ap-btn:hover { background: #ffcd63; }

.ap-topo { background: linear-gradient(180deg, #070c18 0%, #111c3f 55%, #1e40af 130%); color: #fff; }
.ap-nav { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0; }
.ap-marca { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font-size: 20px; text-decoration: none; white-space: nowrap; }
.ap-entrar { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border-radius: 10px; border: 1px solid rgba(255,255,255,.5);
  font-weight: 600; font-size: 16px; text-decoration: none; }
.ap-entrar:hover { background: rgba(255,255,255,.1); }
.ap-hero { display: grid; gap: 40px; padding: 32px 0 0; }
.ap-hero h1 { font-size: 38px; }
.ap-hero-p { font-size: 18px; color: rgba(255,255,255,.88); margin: 18px 0 26px; max-width: 52ch; }
.ap-hero .ap-btn { width: 100%; }
.ap-fatos { margin-top: 16px; font-size: 16px; color: rgba(255,255,255,.85); }
.ap-cel { overflow: hidden; width: min(300px, 80%); margin: 0 auto; border: 8px solid #02040a; border-bottom: 0; border-radius: 40px 40px 0 0;
  box-shadow: 0 0 0 1px rgba(255,255,255,.22); max-height: 500px; }

.ap-telas { list-style: none; display: grid; gap: 20px; margin-top: 36px; }
.ap-tela { display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--linha); border-radius: 16px; background: #eef3fb; }
.ap-tela-t { padding: 24px 24px 22px; }
.ap h3 { font-size: 21px; }
.ap-tela-t p { margin-top: 8px; color: var(--tinta2); }
.ap-corte { margin: auto auto 0; width: min(270px, 78%); height: 350px; overflow: hidden; border: 6px solid var(--noite); border-bottom: 0; border-radius: 30px 30px 0 0; }
.ap-larga .ap-corte { width: auto; height: auto; margin: 0 0 0 24px; border-width: 5px 0 0 5px; border-radius: 12px 0 0 0; }
.ap-larga .ap-corte img { width: 150%; max-width: none; }
.ap-nota { margin-top: 16px; font-size: 15px; color: var(--tinta2); }

.ap-comecar { background: #f4f7fc; }
.ap-passos { list-style: none; counter-reset: p; display: grid; gap: 28px; margin-top: 36px; }
.ap-passos li { counter-increment: p; padding-top: 18px; border-top: 2px solid var(--tinta); }
.ap-passos h3::before { content: counter(p) '. '; }
.ap-passos p { margin-top: 8px; color: var(--tinta2); }

.ap-gratis { display: grid; gap: 28px; }
.ap-gratis ul { list-style: none; display: grid; }
.ap-gratis li { display: flex; gap: 12px; align-items: center; padding: 13px 0; border-bottom: 1px solid var(--linha); }
.ap-gratis li:first-child { border-top: 1px solid var(--linha); }
.ap-gratis li i { color: #15803d; font-size: 21px; }
.ap-link { font-weight: 600; color: #1e40af !important; text-underline-offset: 3px; }

.ap-duvidas { background: #f4f7fc; }
.ap-faq { margin-top: 28px; border-top: 1px solid var(--linha); }
.ap-faq details { border-bottom: 1px solid var(--linha); }
.ap-faq summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 60px; padding: 14px 0; font-weight: 600; font-size: 18px; cursor: pointer; list-style: none; }
.ap-faq summary::-webkit-details-marker { display: none; }
.ap-faq summary i { font-size: 20px; flex-shrink: 0; transition: transform .2s; }
.ap-faq details[open] summary i { transform: rotate(180deg); }
.ap-faq details p { padding: 0 36px 20px 0; color: var(--tinta2); max-width: 68ch; }

.ap-fim { background: linear-gradient(180deg, #111c3f, #070c18); color: #fff; padding: 64px 0 28px; }
.ap-fim-in { display: grid; gap: 24px; }
.ap-rodape { display: flex; flex-wrap: wrap; gap: 6px 24px; align-items: center; margin-top: 56px; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.18); font-size: 15px; color: rgba(255,255,255,.8); }
.ap-rodape a { display: inline-flex; align-items: center; min-height: 44px; text-underline-offset: 3px; }
.ap-rodape span { margin-right: auto; }

@media (min-width: 700px) {
  .ap-hero .ap-btn { width: auto; }
  .ap-telas { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ap-larga { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); align-items: center; }
  .ap-larga .ap-corte { margin: 28px 0 0; }
  .ap-larga .ap-corte img { width: 100%; }
  .ap-passos { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ap-fim-in { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
}
@media (min-width: 960px) {
  .ap-sec { padding: 96px 0; }
  .ap h2 { font-size: 38px; }
  .ap-hero { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 56px; padding-top: 24px; align-items: center; }
  .ap-hero h1 { font-size: 56px; }
  .ap-hero-p { font-size: 20px; }
  .ap-hero-txt { padding-bottom: 48px; }
  .ap-cel { width: 330px; max-height: 590px; }
  .ap-gratis { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 72px; }
  .ap-duvidas .ap-in { max-width: 860px; }
}
@media (prefers-reduced-motion: reduce) { .ap * { transition: none !important; } }
`

const TELAS = [
  { titulo: 'Anote um gasto em segundos', texto: 'Toque na categoria e digite o valor, ou fale: “45 no mercado”.', img: 'app-lancar', w: 640, h: 1099,
    alt: 'Tela Lançar no celular: lançar por voz e atalhos das categorias, como mercado, farmácia e combustível' },
  { titulo: 'Acompanhe cada tipo de gasto', texto: 'Veja quanto do seu plano já foi usado e quanto está disponível em cada grupo.', img: 'app-radar', w: 640, h: 1099,
    alt: 'Tela Radar no celular: quanto do plano já foi usado em alimentação, lazer, moradia e saúde' },
  { titulo: 'Simule uma compra antes de fazer', texto: 'Informe o valor e as parcelas. O app mostra como ficam os seus próximos meses.', img: 'app-simulador', w: 640, h: 1099,
    alt: 'Tela Simulador no celular: a resposta para uma geladeira em 12 vezes e o saldo dos próximos meses' },
]

const INCLUSO = ['Todas as funções liberadas', 'Sem anúncios', 'Sem pedir cartão de crédito', 'Sem pedir a senha do seu banco', 'No celular e no computador', 'Pode ser usado com a família']

export default function Apresentacao() {
  // Em /apresentacao a logo fica na própria página: a "/" leva ao app quem tem conta.
  const inicio = useLocation().pathname === '/apresentacao' ? '/apresentacao' : '/'
  const cadastro = hrefDoApp('/cadastro', codigoRecebido())
  const login = hrefDoApp('/login', codigoRecebido())

  // O index.html traz esta página pré-renderizada; o React a substitui.
  useLayoutEffect(() => { tirarApresentacaoEstatica() }, [])

  return (
    <div className="ap">
      <style>{CSS}</style>

      <header className="ap-topo">
        <div className="ap-in">
          <nav className="ap-nav" aria-label="Principal">
            <Link to={inicio} className="ap-marca" aria-label="Compass One, página inicial"><LogoCompass size={34} /><NomeCompass /></Link>
            <a href={login} className="ap-entrar">Entrar</a>
          </nav>
          <div className="ap-hero">
            <div className="ap-hero-txt">
              <h1>Saiba hoje com quanto o seu mês vai terminar.</h1>
              <p className="ap-hero-p">
                O Compass One é um app gratuito para organizar o seu dinheiro. Você informa o que recebe, as contas e os gastos.
                Ele mostra quanto você tem, o que falta pagar e com quanto o mês termina.
              </p>
              <a href={cadastro} className="ap-btn">Criar conta grátis</a>
              <p className="ap-fatos">Sem anúncios e sem pedir a senha do banco.</p>
            </div>
            <div className="ap-cel">
              <img src="/landing/app-resumo.webp" width={640} height={1385}
                alt="Tela Resumo do Compass One no celular: saldo atual, o que falta receber e pagar, e com quanto novembro termina" />
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="ap-sec" aria-labelledby="ap-t-telas">
          <div className="ap-in">
            <h2 id="ap-t-telas">O que você faz no app</h2>
            <ul className="ap-telas">
              {TELAS.map(t => (
                <li key={t.img} className="ap-tela">
                  <div className="ap-tela-t"><h3>{t.titulo}</h3><p>{t.texto}</p></div>
                  <div className="ap-corte"><img src={`/landing/${t.img}.webp`} width={t.w} height={t.h} alt={t.alt} loading="lazy" /></div>
                </li>
              ))}
              <li className="ap-tela ap-larga">
                <div className="ap-tela-t">
                  <h3>Planeje o ano inteiro</h3>
                  <p>Defina quanto quer gastar e quanto quer guardar. O app mostra com quanto cada mês termina, até dezembro.</p>
                </div>
                <div className="ap-corte">
                  <img src="/landing/app-planejamento.webp" width={1600} height={1000} loading="lazy"
                    alt="Tela Planejamento no computador: gráfico com quanto cada mês do ano termina" />
                </div>
              </li>
            </ul>
            <p className="ap-nota">Telas reais do app, com uma conta de exemplo.</p>
          </div>
        </section>

        <section className="ap-sec ap-comecar" aria-labelledby="ap-t-comecar">
          <div className="ap-in">
            <h2 id="ap-t-comecar">Como começar</h2>
            <ol className="ap-passos">
              <li><h3>Crie a sua conta</h3><p>Com e-mail e senha ou com a conta do Google.</p></li>
              <li><h3>Responda seis perguntas</h3><p>Banco, quanto recebe, cartões e contas do mês. Os valores podem ser aproximados.</p></li>
              <li><h3>Receba o seu plano</h3><p>O app monta um plano inicial de 12 meses. Você ajusta quando quiser.</p></li>
            </ol>
          </div>
        </section>

        <section className="ap-sec" aria-labelledby="ap-t-gratis">
          <div className="ap-in ap-gratis">
            <div>
              <h2 id="ap-t-gratis">O app é grátis</h2>
              <p className="ap-sub">
                O Compass One foi criado pelo educador financeiro Guilherme Müller, para qualquer pessoa conseguir organizar o próprio
                dinheiro. Não há mensalidade nem versão paga.
              </p>
              <p className="ap-sub">
                Quem quiser ajuda pessoal pode contratar o educador à parte. <Link to="/educador" className="ap-link">Conhecer as opções</Link>
              </p>
            </div>
            <ul>{INCLUSO.map(t => <li key={t}><i className="ti ti-check" aria-hidden />{t}</li>)}</ul>
          </div>
        </section>

        <section className="ap-sec ap-duvidas" aria-labelledby="ap-t-faq">
          <div className="ap-in">
            <h2 id="ap-t-faq">Dúvidas</h2>
            <div className="ap-faq">
              {PERGUNTAS_FREQUENTES.map(p => (
                <details key={p.pergunta}><summary>{p.pergunta}<i className="ti ti-chevron-down" aria-hidden /></summary><p>{p.resposta}</p></details>
              ))}
            </div>
            <p className="ap-sub">Outra dúvida? Escreva para <a className="ap-link" href="mailto:suporte@compass-one.com.br">suporte@compass-one.com.br</a>.</p>
          </div>
        </section>
      </main>

      <footer className="ap-fim">
        <div className="ap-in">
          <div className="ap-fim-in">
            <h2>Comece agora. É grátis.</h2>
            <a href={cadastro} className="ap-btn">Criar conta grátis</a>
          </div>
          <div className="ap-rodape">
            <span>© {new Date().getFullYear()} Compass One</span>
            <Link to="/privacidade">Política de privacidade</Link>
            <Link to="/termos">Termos de uso</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
