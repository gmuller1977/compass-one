import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp, type Categoria, type Conta } from '../../context/AppContext'
import EditarLancamentoDialog from './EditarLancamentoDialog'
import { buildAllCats, pickReal, cadastroDaLinha, fixasEVariaveis, categoriasParaListar, type PlanCat } from './evolucaoCalcs'
import { useForaDoMes } from './foraDoMesContexto'
import { destaqueDoGrupo } from './radarCores'
import { tresValoresDoGrupo, tresValoresDaParte, tresValoresDaCategoria, gastoSemPlano, type TresValores, type EstadoSimples } from './radarSimples'
import { fmt, type CatReal, type Lanc, type RefLancamento } from './AcShared'

/**
 * O "Radar 3: painel de instrumentos" (15/12/2026, Guilherme: "me surpreenda,
 * faça algo novo"). Cada grupo é um MOSTRADOR, como os instrumentos de um
 * avião: o ponteiro mostra quanto do plano já foi usado, sobre as faixas
 * verde (até 90%), laranja (90 a 100%) e vermelha (passou). Embaixo, a mesma
 * frase do Radar 2 (Disponível / Passou do plano / A receber). Tocar abre o
 * grupo em azul com dois mostradores, Fixas e Variáveis (23/12/2026), e tocar
 * num deles abre as categorias dele, cada uma numa RÉGUA (barra do plano com o
 * realizado por cima). Tocar na categoria abre os lançamentos dela, e tocar num
 * lançamento abre a edição (29/12/2026). Nenhuma conta nova: os números são os de
 * tresValoresDoGrupo / tresValoresDaCategoria (radarSimples.ts).
 */

export type CartaoDoRadar = {
  tipo: 'entrada' | 'saida'
  grupo: string
  planCats: PlanCat[]
  realMap: Record<string, CatReal>
}

const MAX = 1.25 // a escala vai até 125% do plano
const COR: Record<EstadoSimples, string> = { ok: '#15803d', perto: '#c2410c', passou: '#b91c1c', neutro: '#64748b' }
const BORDA: Record<EstadoSimples, string> = {
  ok: '2px solid #15803d', perto: '2px solid #c2410c', passou: '2px solid #b91c1c', neutro: '1px solid var(--cx-borda)',
}

function ponto(p: number, r: number) {
  const a = Math.PI * (1 - Math.min(MAX, Math.max(0, p)) / MAX)
  return [100 + r * Math.cos(a), 100 - r * Math.sin(a)]
}
function arco(de: number, ate: number, r: number) {
  const [x1, y1] = ponto(de, r)
  const [x2, y2] = ponto(ate, r)
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

/** O mostrador: meia-lua com as faixas, o preenchimento e o ponteiro. */
function Mostrador({ perc, estado, entrada, azul, julgado, semPlano }: {
  perc: number; estado: EstadoSimples; entrada: boolean; azul: boolean; julgado: boolean; semPlano: boolean
}) {
  const trilho = azul ? 'rgba(255,255,255,0.18)' : '#e2e8f0'
  const tinta = azul ? '#ffffff' : '#0b2545'
  const cor = azul ? '#ffffff' : entrada && estado === 'neutro' ? '#1d4ed8' : COR[estado]
  const [nx, ny] = ponto(perc, 62)
  return (
    <svg viewBox="0 0 200 118" style={{ width: '100%', maxWidth: 240, display: 'block', margin: '0 auto' }} aria-hidden>
      {/* faixas de referência por fora */}
      {julgado && !entrada && <>
        <path d={arco(0, 0.9, 92)} stroke={azul ? '#86efac' : '#15803d'} strokeWidth="4" fill="none" />
        <path d={arco(0.9, 1, 92)} stroke={azul ? '#fdba74' : '#c2410c'} strokeWidth="4" fill="none" />
        <path d={arco(1, MAX, 92)} stroke={azul ? '#fca5a5' : '#b91c1c'} strokeWidth="4" fill="none" />
      </>}
      {julgado && entrada && <path d={arco(1, MAX, 92)} stroke={azul ? '#86efac' : '#15803d'} strokeWidth="4" fill="none" />}
      <path d={arco(0, MAX, 78)} stroke={trilho} strokeWidth="14" fill="none" strokeLinecap="round" />
      {julgado && perc > 0.001 && <path d={arco(0, perc, 78)} stroke={cor} strokeWidth="14" fill="none" strokeLinecap="round" />}
      {/* gasto sem plano: tudo vermelho, sem ponteiro nem marca, porque não há plano a medir */}
      {semPlano && <path d={arco(0, MAX, 78)} stroke={azul ? '#ffffff' : COR.passou} strokeWidth="14" fill="none" strokeLinecap="round" />}
      {/* marca dos 100% */}
      {julgado && (() => { const [a, b] = ponto(1, 70); const [c, d] = ponto(1, 96); return <line x1={a} y1={b} x2={c} y2={d} stroke={tinta} strokeWidth="2.5" /> })()}
      {julgado && <>
        <line x1="100" y1="100" x2={nx} y2={ny} stroke={tinta} strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="100" r="7" fill={tinta} />
      </>}
    </svg>
  )
}

function IconeAtencao() {
  return (
    <svg role="img" aria-label="Atenção: passou do plano" width={20} height={20} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d="M12 2.8 22.2 20.5H1.8Z" fill="#b91c1c" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 9v5.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="17.6" r="1.4" fill="#fff" />
    </svg>
  )
}

/** A régua da categoria: o plano é o trilho; o realizado, a barra. */
// Valor em reais (o rótulo vai em cima); "✓ pago" e "não vai ocorrer" já se explicam.
const ehValor = (v: string) => /R\$/.test(v)

function Regua({ titulo, tv, prev, real, isEntrada, aberta, aoTocar, children }: {
  titulo: string; tv: TresValores; prev: number; real: number; isEntrada: boolean; aberta: boolean; aoTocar: () => void; children: ReactNode
}) {
  const caixa = useRef<HTMLDivElement | null>(null)
  useEffect(() => { if (aberta) enquadrar(caixa.current) }, [aberta])
  const julgado = prev > 0.005
  const perc = julgado ? real / prev : 0
  const largura = Math.max(0, Math.min(100, perc / MAX * 100))
  const terceiro = tv.valores[2]
  return (
    <div ref={caixa} style={{ scrollMarginTop: 12, background: '#fff', borderRadius: 14, border: aberta ? '2px solid #0b2545' : '1px solid #dbe3ef', minWidth: 0, overflow: 'hidden' }}>
      <button type="button" onClick={aoTocar} aria-expanded={aberta}
        style={{ all: 'unset', boxSizing: 'border-box', display: 'block', width: '100%', padding: '10px 12px', cursor: 'pointer' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
        {tv.estado === 'passou' && <IconeAtencao />}
        <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: '#0b2545', overflowWrap: 'anywhere' }}>{titulo}</span>
        {terceiro && <span style={{ fontSize: 14, fontWeight: 800, color: tv.estado === 'neutro' ? '#334155' : COR[tv.estado],
          whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
          {ehValor(terceiro.valor) && <span style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .3 }}>{terceiro.rotulo}</span>}
          {terceiro.valor}</span>}
        <i className={`ti ${aberta ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden style={{ fontSize: 17, color: '#475569', flexShrink: 0 }} />
      </div>
      <div style={{ position: 'relative', height: 12, borderRadius: 6, background: '#e2e8f0', marginTop: 8, overflow: 'hidden' }}>
        {julgado && <div style={{ position: 'absolute', inset: 0, width: `${largura}%`, background: COR[tv.estado], borderRadius: 6 }} />}
        {gastoSemPlano(prev, real, isEntrada) && <div style={{ position: 'absolute', inset: 0, background: COR.passou, borderRadius: 6 }} />}
        {/* marca dos 100% */}
        {julgado && <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${100 / MAX}%`, width: 2, background: '#0b2545' }} />}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, fontSize: 12.5, color: '#475569',
        fontVariantNumeric: 'tabular-nums', flexWrap: 'wrap' }}>
        <span>{tv.valores[1] ? `${tv.valores[1].rotulo} ${tv.valores[1].valor}` : tv.vazio}</span>
        {tv.valores[0] && <span>Planejado {tv.valores[0].valor}</span>}
      </div>
      </button>
      {aberta && children}
    </div>
  )
}

/** Os lançamentos da categoria, do mais recente para o mais antigo; tocar abre a edição. */
function LancamentosDaCategoria({ lancamentos, mes, contas, aoEditar }: {
  lancamentos: Lanc[]; mes: number; contas: Conta[]; aoEditar: (ref: RefLancamento) => void
}) {
  if (lancamentos.length === 0) {
    return <div style={{ borderTop: '1px solid #dbe3ef', padding: '12px', fontSize: 13, color: '#475569' }}>Sem lançamentos neste mês</div>
  }
  const dois = (n: number) => String(n).padStart(2, '0')
  return (
    <div style={{ borderTop: '1px solid #dbe3ef', background: '#f8fafc' }}>
      {lancamentos.slice().reverse().map((l, i) => {
        const conta = contas.find(c => c.id === l.ref?.contaId)
        const onde = l.fonte === 'cartao' ? `Cartão ${l.sub}` : l.ref?.contaId === 'dinheiro' ? 'Dinheiro' : conta?.apelido || conta?.banco || 'Banco'
        const { ref } = l
        const detalhe = [`${dois(l.dia)}/${dois((l.mesFatura ?? mes) + 1)}`, onde, l.parcela && `${l.parcela.atual} de ${l.parcela.total}`, l.variante]
          .filter(Boolean).join(' · ')
        return (
          <button key={`${ref?.id ?? ref?.fixaId ?? ''}-${i}`} type="button" disabled={!ref} onClick={() => ref && aoEditar(ref)}
            aria-label={`Editar ${l.descricao}`}
            style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 52,
              padding: '8px 12px', cursor: ref ? 'pointer' : 'default', borderTop: i ? '1px solid #e2e8f0' : undefined }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#0b2545', overflowWrap: 'anywhere' }}>{l.descricao}</span>
              <span style={{ display: 'block', fontSize: 12.5, color: '#475569', marginTop: 1 }}>{detalhe}</span>
            </span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#0b2545', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{fmt(l.valor)}</span>
            {ref && <i className="ti ti-pencil" aria-hidden style={{ fontSize: 17, color: '#1d4ed8', flexShrink: 0 }} />}
          </button>
        )
      })}
    </div>
  )
}

type LinhaDoPainel = { prev: number; real: number; fixa: boolean; naoOcorre: boolean }

/** O mostrador das Fixas ou das Variáveis do grupo aberto; tocar abre as categorias. */
function MostradorDaParte({ rotulo, linhas, isEntrada, aberta, aoTocar }: {
  rotulo: string; linhas: LinhaDoPainel[]; isEntrada: boolean; aberta: boolean; aoTocar: () => void
}) {
  const tv = tresValoresDaParte(linhas, isEntrada, rotulo === 'Fixas')
  const d = destaqueDoGrupo(linhas, isEntrada)
  const julgado = d.julgado && d.prev > 0.005
  const perc = julgado ? d.real / d.prev : 0
  const terceiro = tv.valores[2]
  return (
    <button type="button" onClick={aoTocar} aria-expanded={aberta}
      style={{ all: 'unset', boxSizing: 'border-box', display: 'block', minWidth: 0, cursor: 'pointer', background: '#fff', borderRadius: 14,
        border: BORDA[tv.estado], padding: '10px 8px 12px', boxShadow: aberta ? '0 0 0 3px #0b2545' : undefined }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, padding: '0 4px' }}>
        {tv.estado === 'passou' && <IconeAtencao />}
        <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: '#0b2545' }}>{rotulo}</span>
        <i className={`ti ${aberta ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden style={{ fontSize: 17, color: '#475569' }} />
      </div>
      <div style={{ maxWidth: 170, margin: '6px auto 0' }}>
        <Mostrador perc={perc} estado={tv.estado} entrada={isEntrada} azul={false} julgado={julgado} semPlano={!julgado && gastoSemPlano(d.prev, d.fora, isEntrada)} />
      </div>
      <div style={{ textAlign: 'center', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
        {julgado && <div style={{ fontSize: 20, fontWeight: 800, color: '#0b2545', lineHeight: 1.1, marginBottom: 4 }}>
          {perc > 9.99 ? '+999%' : `${Math.round(perc * 100)}%`}
          <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}> do plano</span>
        </div>}
        {tv.vazio ? <div style={{ fontSize: 13, color: '#475569' }}>{tv.vazio}</div> : <>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase', color: '#475569' }}>{terceiro && !terceiro.valor.startsWith('✓') && terceiro.rotulo}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: tv.estado === 'neutro' ? '#0f172a' : COR[tv.estado], whiteSpace: 'nowrap' }}>{terceiro?.valor}</div>
          <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2 }}>
            {julgado ? `${tv.valores[1]?.valor} de ${tv.valores[0]?.valor}` : `${tv.valores[1]?.rotulo} ${tv.valores[1]?.valor} · sem plano`}
          </div>
        </>}
      </div>
    </button>
  )
}

/**
 * Enquadra o que acabou de abrir: se não cabe inteiro na tela, o começo dele
 * vai para o topo. Sem isso, o grupo aberto antes, ao se fechar, puxava a
 * página e o nome do novo ficava fora da tela (23/12/2026).
 */
const PE_DA_TELA = 100 // a barra de baixo do celular, com o "+"
function enquadrar(el: HTMLElement | null) {
  if (!el) return
  const { top, bottom } = el.getBoundingClientRect()
  if (top < 12 || bottom > window.innerHeight - PE_DA_TELA) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

export function GradePainel({ titulo, cartoes, categorias, cartaoNomes, mes }: {
  titulo: string; cartoes: CartaoDoRadar[]; categorias: Categoria[]; cartaoNomes: Set<string>; mes: number
}) {
  const foraDoMesIds = useForaDoMes()
  const [aberto, setAberto] = useState<string | null>(null)
  // Fixas ou Variáveis do grupo aberto; ao trocar de grupo, volta a fechar.
  const [parteAberta, setParteAberta] = useState<string | null>(null)
  // A categoria aberta nos lançamentos (uma por vez) e o lançamento em edição.
  const [catAberta, setCatAberta] = useState<string | null>(null)
  const [editando, setEditando] = useState<RefLancamento | null>(null)
  const { contas } = useApp()
  const cartaoAberto = useRef<HTMLDivElement | null>(null)
  const partesDoAberto = useRef<HTMLDivElement | null>(null)
  useEffect(() => { if (aberto) enquadrar(cartaoAberto.current) }, [aberto])
  useEffect(() => { if (parteAberta) enquadrar(partesDoAberto.current) }, [parteAberta])
  const [grade, setGrade] = useState<HTMLDivElement | null>(null)
  const [colunas, setColunas] = useState(2)
  const MIN = 160
  useEffect(() => {
    if (!grade) return
    const medir = () => setColunas(Math.max(1, Math.floor((grade.clientWidth + 12) / (MIN + 12))))
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(grade)
    return () => ro.disconnect()
  }, [grade])

  const lista = cartoes
    .map(c => ({ ...c, cats: buildAllCats(c.tipo, c.grupo, c.planCats, c.realMap, categorias, cartaoNomes) }))
    .filter(c => c.cats.length > 0)
  if (lista.length === 0) return null
  const idxAberto = lista.findIndex(c => c.grupo === aberto)
  const inicioDaLinha = idxAberto < 0 ? -1 : Math.floor(idxAberto / colunas) * colunas
  const linhaDe = (c: typeof lista[number], cat: PlanCat) => {
    const cad = cadastroDaLinha({ nome: cat.nome, descricao: cat.descricao }, categorias)
    return {
      prev: cat.v[mes] ?? 0,
      real: pickReal(c.realMap, cat.nome, cat.descricao, categorias)?.total ?? 0,
      fixa: !!cad?.fixa, naoOcorre: foraDoMesIds.has(cad?.id ?? ''),
    }
  }

  return (
    <section style={{ display: 'grid', gap: 10 }}>
      <h2 style={{ margin: '4px 4px 0', fontSize: 19, fontWeight: 800, color: '#fff' }}>{titulo}</h2>
      <div ref={setGrade} style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${MIN}px, 1fr))`, gap: 12 }}>
        {lista.map((c, i) => {
          const isEntrada = c.tipo === 'entrada'
          const nome = c.grupo === '__sem_grupo__' ? 'Outras' : c.grupo
          const linhas = c.cats.map(cat => linhaDe(c, cat))
          const tv = tresValoresDoGrupo(linhas, isEntrada)
          const d = destaqueDoGrupo(linhas, isEntrada)
          const julgado = d.julgado && d.prev > 0.005
          const perc = julgado ? d.real / d.prev : 0
          const est = estaAberto(c.grupo)
          const terceiro = tv.valores[2]
          const cats = est ? categoriasParaListar(c.cats, c.realMap, categorias, mes) : []
          const partes = fixasEVariaveis(cats, categorias)
          const tinta = est ? '#ffffff' : '#0b2545'
          const suave = est ? 'rgba(255,255,255,0.78)' : '#475569'
          return (
            <div key={c.grupo} ref={est ? cartaoAberto : undefined} style={{ scrollMarginTop: 12, order: est ? inicioDaLinha * 2 - 1 : i * 2, gridColumn: est ? '1 / -1' : undefined, minWidth: 0,
              background: est ? 'var(--cx-azul)' : '#fff', borderRadius: 18, border: est ? '1px solid rgba(255,255,255,.35)' : BORDA[tv.estado], overflow: 'hidden',
              boxShadow: est ? '0 4px 18px rgba(15,40,120,.22)' : '0 2px 14px rgba(15,40,120,.08)' }}>
              <button type="button" onClick={() => { setAberto(v => v === c.grupo ? null : c.grupo); setParteAberta(null); setCatAberta(null) }} aria-expanded={est}
                style={{ all: 'unset', boxSizing: 'border-box', display: 'block', width: '100%', padding: '12px 12px 14px', cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  {tv.estado === 'passou' && <IconeAtencao />}
                  <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: tinta, overflowWrap: 'anywhere' }}>{nome}</span>
                  <i className={`ti ${est ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden style={{ fontSize: 17, color: suave }} />
                </div>
                <div style={{ maxWidth: est ? 260 : undefined, margin: '6px auto 0' }}>
                  <Mostrador perc={perc} estado={tv.estado} entrada={isEntrada} azul={est} julgado={julgado} semPlano={!julgado && gastoSemPlano(d.prev, d.fora, isEntrada)} />
                </div>
                <div style={{ textAlign: 'center', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                  {julgado && <div style={{ fontSize: 22, fontWeight: 800, color: tinta, lineHeight: 1.1, marginBottom: 4 }}>
                    {perc > 9.99 ? '+999%' : `${Math.round(perc * 100)}%`}
                    <span style={{ fontSize: 12, fontWeight: 600, color: suave }}> do plano</span>
                  </div>}
                  {tv.vazio ? (
                    <div style={{ fontSize: 13, color: suave }}>{tv.vazio}</div>
                  ) : <>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase', color: suave }}>{terceiro && !terceiro.valor.startsWith('✓') && terceiro.rotulo}</div>
                    <div style={{ fontSize: 17, fontWeight: 800, color: est ? '#fff' : tv.estado === 'neutro' ? '#0f172a' : COR[tv.estado], whiteSpace: 'nowrap' }}>
                      {terceiro?.valor}
                    </div>
                    <div style={{ fontSize: 12.5, color: suave, marginTop: 2 }}>
                      {julgado ? `${tv.valores[1]?.valor} de ${tv.valores[0]?.valor}` : `${tv.valores[1]?.rotulo} ${tv.valores[1]?.valor} · sem plano`}
                    </div>
                  </>}
                </div>
              </button>
              {est && (
                <div ref={partesDoAberto} style={{ scrollMarginTop: 12, background: '#eaf1fd', margin: '0 10px 10px', borderRadius: 14, padding: '10px 10px 12px' }}>
                  {partes.length === 0 && (
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1e3a8a', letterSpacing: '.04em', textTransform: 'uppercase', margin: '0 4px' }}>
                      Nenhuma categoria com plano ou lançamento neste mês
                    </div>
                  )}
                  {/* Com uma parte só, o mostrador dela repetiria o do grupo: as categorias vêm direto. */}
                  {partes.length > 1 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, maxWidth: 520, margin: '0 auto' }}>
                      {partes.map(parte => (
                        <MostradorDaParte key={parte.rotulo} rotulo={parte.rotulo} isEntrada={isEntrada}
                          linhas={parte.cats.map(cat => linhaDe(c, cat))} aberta={parteAberta === parte.rotulo}
                          aoTocar={() => { setParteAberta(v => v === parte.rotulo ? null : parte.rotulo); setCatAberta(null) }} />
                      ))}
                    </div>
                  )}
                  {partes.filter(parte => partes.length === 1 || parte.rotulo === parteAberta).map(parte => (
                    <div key={parte.rotulo} style={{ marginTop: partes.length === 1 ? 0 : 14 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: '0 4px 6px' }}>{parte.rotulo} · {parte.cats.length}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8, alignItems: 'start' }}>
                        {parte.cats.map((cat, k) => {
                          const l = linhaDe(c, cat)
                          const chave = `${cat.nome}|${cat.descricao ?? ''}`
                          return (
                            <Regua key={`${cat.nome}-${cat.descricao}-${k}`} prev={l.prev} real={l.real} isEntrada={isEntrada}
                              titulo={cat.descricao ? `${cat.nome} · ${cat.descricao}` : cat.nome}
                              tv={tresValoresDaCategoria(l.prev, l.real, isEntrada, { fixa: l.fixa, naoOcorre: l.naoOcorre })}
                              aberta={catAberta === chave} aoTocar={() => setCatAberta(v => v === chave ? null : chave)}>
                              <LancamentosDaCategoria mes={mes} contas={contas} aoEditar={setEditando}
                                lancamentos={pickReal(c.realMap, cat.nome, cat.descricao, categorias)?.lancamentos ?? []} />
                            </Regua>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {editando && <EditarLancamentoDialog alvo={editando} onFim={() => setEditando(null)} />}
    </section>
  )

  function estaAberto(g: string) { return g === aberto }
}
