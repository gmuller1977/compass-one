import { Fragment, useEffect, useState } from 'react'
import type { Categoria } from '../../context/AppContext'
import type { CatReal } from './AcShared'
import TabelaPlano from './TabelaPlano'
import { buildAllCats, pickReal, cadastroDaLinha, fixasEVariaveis, categoriasParaListar, type PlanCat } from './evolucaoCalcs'
import { useForaDoMes } from './foraDoMesContexto'
import { tresValoresDoGrupo, tresValoresDaCategoria, type TresValores, type EstadoSimples } from './radarSimples'

/**
 * O "Radar 2" (15/12/2026, pedido do Guilherme): cards de grupo com o nome no
 * cabeçalho e, embaixo, Planejado · Realizado · Disponível. Tocar abre as
 * categorias, cada uma num card com o mesmo desenho. Borda pela cor de
 * alerta (verde, laranja, vermelho) e ícone de atenção no que passou do
 * plano. O mesmo componente no computador e no celular (a grade vira uma
 * coluna). Regras em radarSimples.ts.
 */

export type CartaoDoRadar = {
  tipo: 'entrada' | 'saida'
  grupo: string
  planCats: PlanCat[]
  realMap: Record<string, CatReal>
}

const BORDA: Record<EstadoSimples, string> = {
  ok: '2px solid #15803d', perto: '2px solid #c2410c', passou: '2px solid #b91c1c', neutro: '1px solid var(--cx-borda)',
}
const COR_VALOR: Record<EstadoSimples, string> = { ok: '#15803d', perto: '#c2410c', passou: '#b91c1c', neutro: '#0f172a' }

/** Ícone de atenção desenhado (triângulo com "!"), sem emoji. */
function IconeAtencao({ tamanho = 22 }: { tamanho?: number }) {
  return (
    <svg role="img" aria-label="Atenção: passou do plano" width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d="M12 2.8 22.2 20.5H1.8Z" fill="#b91c1c" stroke="#b91c1c" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 9v5.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="17.6" r="1.4" fill="#fff" />
    </svg>
  )
}

function CartaoSimples({ titulo, selo, tv, aberto, onClick, grande = false }: {
  titulo: string; selo?: string; tv: TresValores; aberto?: boolean; onClick?: () => void; grande?: boolean
}) {
  const clicavel = !!onClick
  const conteudo = (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {tv.estado === 'passou' && <IconeAtencao tamanho={grande ? 22 : 20} />}
        <span style={{ flex: 1, minWidth: 0, fontSize: grande ? 17 : 15, fontWeight: 700, color: '#0b2545', lineHeight: 1.25,
          overflowWrap: 'anywhere' }}>{titulo}</span>
        {selo && <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', background: '#eef2f8', borderRadius: 999,
          padding: '2px 8px', flexShrink: 0 }}>{selo}</span>}
        {clicavel && <i className={`ti ${aberto ? 'ti-chevron-up' : 'ti-chevron-down'}`} aria-hidden
          style={{ fontSize: 18, color: '#475569', flexShrink: 0 }} />}
      </div>
      <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 10, paddingTop: 10 }}>
        {tv.vazio ? (
          <div style={{ fontSize: 14, color: '#475569' }}>{tv.vazio}</div>
        ) : (
          <TabelaPlano tamanho={grande ? 18 : 16}
            colunas={tv.valores.map((v, i) => ({ ...v, cor: i === 2 ? COR_VALOR[tv.estado] : undefined }))} />
        )}
      </div>
    </>
  )
  const estilo = {
    background: '#fff', borderRadius: 18, border: BORDA[tv.estado], padding: grande ? '16px 18px' : '12px 14px',
    boxShadow: aberto ? '0 4px 18px rgba(15,40,120,.16)' : '0 2px 14px rgba(15,40,120,.07)', minWidth: 0,
    textAlign: 'left' as const, fontFamily: 'inherit', width: '100%', display: 'block',
  }
  return clicavel ? (
    <button type="button" onClick={onClick} aria-expanded={aberto} style={{ ...estilo, cursor: 'pointer' }}>{conteudo}</button>
  ) : (
    <div style={estilo}>{conteudo}</div>
  )
}

/** Uma seção (Receitas ou Despesas): grade de cards; o aberto puxa as categorias logo depois da linha dele. */
export function GradeSimples({ titulo, cartoes, categorias, cartaoNomes, mes }: {
  titulo: string; cartoes: CartaoDoRadar[]; categorias: Categoria[]; cartaoNomes: Set<string>; mes: number
}) {
  const foraDoMesIds = useForaDoMes()
  const [aberto, setAberto] = useState<string | null>(null)
  const [grade, setGrade] = useState<HTMLDivElement | null>(null)
  const [colunas, setColunas] = useState(1)
  useEffect(() => {
    if (!grade) return
    const medir = () => setColunas(Math.max(1, Math.floor((grade.clientWidth + 16) / (280 + 16))))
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
  const fimDaLinha = idxAberto < 0 ? -1 : Math.min(lista.length, Math.floor(idxAberto / colunas) * colunas + colunas) - 1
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
      <h2 style={{ margin: '4px 4px 0', fontSize: 19, fontWeight: 800, color: '#0b2545' }}>{titulo}</h2>
      <div ref={setGrade} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {lista.map((c, i) => {
          const isEntrada = c.tipo === 'entrada'
          const nome = c.grupo === '__sem_grupo__' ? 'Outras' : c.grupo
          const tv = tresValoresDoGrupo(c.cats.map(cat => linhaDe(c, cat)), isEntrada)
          const estaAberto = c.grupo === aberto
          const ab = idxAberto >= 0 ? lista[idxAberto] : null
          const cats = ab ? categoriasParaListar(ab.cats, ab.realMap, categorias, mes) : []
          return (
            <Fragment key={c.grupo}>
              <CartaoSimples grande titulo={nome} tv={tv} aberto={estaAberto}
                onClick={() => setAberto(v => v === c.grupo ? null : c.grupo)} />
              {i === fimDaLinha && ab && (
                <div style={{ gridColumn: '1 / -1', background: '#eaf1fd', borderRadius: 18, padding: '12px 12px 14px',
                  border: '1px solid #c7d7f3' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#1e3a8a', letterSpacing: '.04em', textTransform: 'uppercase', margin: '0 4px' }}>
                    {ab.grupo === '__sem_grupo__' ? 'Outras' : ab.grupo} · {cats.length === 0 ? 'nenhuma categoria com plano ou lançamento neste mês'
                      : `${cats.length} ${cats.length === 1 ? 'categoria' : 'categorias'}`}
                  </div>
                  {fixasEVariaveis(cats, categorias).map(parte => (
                    <div key={parte.rotulo} style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#475569', margin: '0 4px 6px' }}>{parte.rotulo} · {parte.cats.length}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                        {parte.cats.map((cat, k) => {
                          const l = linhaDe(ab, cat)
                          return (
                            <CartaoSimples key={`${cat.nome}-${cat.descricao}-${k}`}
                              titulo={cat.descricao ? `${cat.nome} · ${cat.descricao}` : cat.nome}
                              tv={tresValoresDaCategoria(l.prev, l.real, ab.tipo === 'entrada', { fixa: l.fixa, naoOcorre: l.naoOcorre })} />
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}
