import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { NORTE_ATIVO } from '../utils/norteAtivo'
import { useApp } from '../context/AppContext'
import { LogoCompass, NomeCompass } from './LogoCompass'
import { useMensagensNaoLidas } from './mensagens/useMensagensNaoLidas'
import { textoDoSelo } from '../utils/mensagens'
import { urlDoSite } from '../utils/site'

export const SIDEBAR_W = 220

type SubLeaf    = { label: string; path: string }
type SubDivider = { divider: string }
type SubItem    = SubLeaf | SubDivider

type NavItem = {
  icon: string
  label: string
  path: string
  exact: boolean
  sub?: SubItem[]
  badge?: string
  disabled?: boolean
  excludeIfSearch?: string
  /** Com subitens, o clique ABRE a tela e mostra os subitens — em vez de só
   *  expandir. O Planejamento perdeu Grade/Painel/Lista (06/10/2026) e ficou
   *  só com "Planejamento do Zero" (que saiu em 19/10/2026): sem isto, o
   *  clique não levava à tela. */
  abreTela?: boolean
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Todo dia',
    items: [
      { icon: 'ti-layout-dashboard', label: 'Resumo',      path: '/dashboard',       exact: true  },
      { icon: 'ti-list-details', label: 'Lançamentos', path: '/novo-lancamento', exact: false },
      { icon: 'ti-radar-2', label: 'Radar financeiro', path: '/radar',         exact: true  },
      // Nova versão para comparar (15/12/2026, pedido do Guilherme).
      { icon: 'ti-radar', label: 'Radar 2', path: '/radar2',         exact: true  },
      { icon: 'ti-gauge', label: 'Radar 3', path: '/radar3',         exact: true  },
    ],
  },
  {
    label: 'Todo mês',
    items: [
      { icon: 'ti-calculator', label: 'Simulador',      path: '/simulacao',     exact: false },
      // O passado por categoria (09/12/2026): Planejamento é o futuro, Radar o presente.
      { icon: 'ti-history', label: 'Histórico',         path: '/historico',     exact: true  },
    ],
  },
  {
    label: 'Todo ano',
    items: [
      {
        // "Planejamento do Zero" saiu do menu em 19/10/2026 (pedido do
        // Guilherme): zerar um mês ou o ano é a ferramenta "Zerar" do
        // próprio Planejamento.
        icon: 'ti-calendar-stats', label: 'Planejamento', path: '/planejamento', exact: false,
      },
    ],
  },
  {
    // Menu próprio dos investimentos (21/10/2026); a tela chegou em 28/10/2026.
    label: 'Investimentos',
    items: [
      { icon: 'ti-pig-money', label: 'Investimentos', path: '/investimentos', exact: false },
    ],
  },
  {
    label: 'Minha conta',
    items: [
      {
        icon: 'ti-settings', label: 'Configurações', path: '/configuracoes', exact: false,
        sub: [
          { label: 'Minhas Contas', path: '/configuracoes?aba=bancos'      },
          { label: 'Cartões',      path: '/configuracoes?aba=cartoes'      },
          { label: 'Categorias',   path: '/configuracoes?aba=categorias'   },
          { label: 'Grupos',       path: '/configuracoes?aba=grupos'       },
          { label: 'Perfil',       path: '/configuracoes?aba=perfil'       },
          { label: 'Preferências', path: '/configuracoes?aba=preferencias' },
        ],
      },
      { icon: 'ti-file-export', label: 'Exportar dados', path: '/exportar', exact: true },
      { icon: 'ti-gift', label: 'Indicar amigos', path: '/indicar', exact: false },
      // A página fica no site público (18/11/2026): abre em outra aba.
      { icon: 'ti-school', label: 'Fale com o Educador', path: '/educador', exact: true },
    ],
  },
]

function NavItemRow({
  icon, label, active, isSair = false, expanded, hasSub, badge, disabled, onClick,
}: {
  icon: string; label: string; active: boolean
  isSair?: boolean; expanded?: boolean; hasSub?: boolean
  badge?: string; disabled?: boolean; onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => !disabled && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 9,
        width: '100%', padding: '8px 10px', marginBottom: 1,
        border: 'none', borderRadius: 10,
        cursor: disabled ? 'default' : 'pointer',
        fontFamily: 'inherit', textAlign: 'left',
        background: active
          ? '#ffffff'
          : hovered
            ? 'rgba(255,255,255,0.08)'
            : 'transparent',
        color: isSair
          ? (hovered ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.5)')
          : active
            ? '#1a56db'
            : disabled
              ? 'rgba(255,255,255,0.3)'
              : 'rgba(255,255,255,0.65)',
        fontSize: 13,
        fontWeight: active ? 700 : 500,
        boxShadow: active ? '0 2px 8px rgba(0,0,0,.15)' : 'none',
        transition: 'background .12s, color .12s, box-shadow .12s',
        opacity: disabled ? 0.7 : 1,
      }}
    >
      <i aria-hidden className={`ti ${icon}`} style={{ fontSize: 17, width: 18, textAlign: 'center', flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{label}</span>
      {badge && (
        <span style={{
          fontSize: 9, fontWeight: 700, letterSpacing: '.4px',
          padding: '2px 5px', borderRadius: 6,
          background: active ? 'rgba(26,86,219,.12)' : 'rgba(255,255,255,0.12)',
          color: active ? '#1a56db' : 'rgba(255,255,255,0.5)',
          border: `1px solid ${active ? 'rgba(26,86,219,.2)' : 'rgba(255,255,255,0.15)'}`,
          flexShrink: 0, textTransform: 'uppercase',
        }}>{badge}</span>
      )}
      {!badge && hasSub && (
        <span style={{
          fontSize: 10,
          color: active ? 'rgba(26,86,219,.5)' : 'rgba(255,255,255,0.35)',
          transition: 'transform .2s, color .12s',
          transform: expanded ? 'rotate(90deg)' : 'none',
          display: 'inline-block', flexShrink: 0,
        }}>›</span>
      )}
    </button>
  )
}

function SubItemRow({
  label, icon, active, expanded, hasSub, onClick,
}: {
  label: string; icon?: string; active: boolean
  expanded?: boolean; hasSub?: boolean; onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        width: '100%', padding: '7px 10px 7px 18px', marginBottom: 1,
        border: 'none', borderRadius: 8, cursor: 'pointer',
        fontFamily: 'inherit', textAlign: 'left',
        background: active
          ? 'rgba(255,255,255,.9)'
          : hovered ? 'rgba(255,255,255,.06)' : 'transparent',
        color: active ? '#1a56db' : hovered ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.5)',
        fontSize: 12,
        fontWeight: active ? 700 : 400,
        boxShadow: active ? '0 1px 4px rgba(0,0,0,.1)' : 'none',
        transition: 'background .12s, color .12s',
      }}
    >
      {icon
        ? <i aria-hidden className={`ti ${icon}`} style={{ fontSize: 15, flexShrink: 0, lineHeight: 1 }} />
        : <span style={{
            width: 5, height: 5, borderRadius: '50%', flexShrink: 0,
            background: active ? '#1a56db' : hovered ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.25)',
            transition: 'background .1s',
          }}/>
      }
      <span style={{ flex: 1 }}>{label}</span>
      {hasSub && (
        <span style={{
          fontSize: 10,
          color: active ? 'rgba(26,86,219,.5)' : 'rgba(255,255,255,.3)',
          transition: 'transform .2s',
          transform: expanded ? 'rotate(90deg)' : 'none',
          display: 'inline-block', flexShrink: 0,
        }}>›</span>
      )}
    </button>
  )
}

function SubDividerRow({ label }: { label: string }) {
  return (
    <div style={{
      padding: '8px 8px 3px 18px',
      fontSize: 10, fontWeight: 700,
      color: 'rgba(255,255,255,0.35)',
      letterSpacing: '.8px', textTransform: 'uppercase',
    }}>
      {label}
    </div>
  )
}

export default function Sidebar() {
  const navigate              = useNavigate()
  const { pathname, search }  = useLocation()
  const { perfil, user, sairDaConta, contas } = useApp()
  const naoLidas = useMensagensNaoLidas()

  const nome    = perfil.apelido || perfil.nome.split(' ')[0] || user?.email?.split('@')[0] || 'Usuário'
  const email   = user?.email ?? ''

  const cartoes = contas.filter(c => c.tipo === 'cartao')

  const params     = new URLSearchParams(search)
  const tipoParam  = params.get('tipo')
  const lancActive      = pathname.startsWith('/novo-lancamento')
  const cartaoSubActive = lancActive && tipoParam === 'cartao'

  function isParentActive(path: string, exact: boolean, excludeIfSearch?: string) {
    if (excludeIfSearch && search === excludeIfSearch) return false
    if (path.includes('?')) {
      const [basePath, query] = path.split('?', 2)
      return pathname === basePath && search === `?${query}`
    }
    return exact ? pathname === path : pathname.startsWith(path)
  }
  function isSubActive(subPath: string) {
    return (pathname + search) === subPath
  }

  const [expandedItem, setExpandedItem] = useState<string|null>(() => {
    if (pathname.startsWith('/novo-lancamento')) return 'Lançamentos'
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (!item.disabled && !item.path.includes('?') && item.sub &&
            pathname.startsWith(item.path) && item.path !== '/dashboard') {
          if (item.excludeIfSearch && search === item.excludeIfSearch) continue
          return item.label
        }
      }
    }
    return null
  })

  useEffect(() => {
    if (pathname.startsWith('/novo-lancamento')) {
      setExpandedItem('Lançamentos')
    }
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  function toggleExpand(label: string) {
    setExpandedItem(prev => prev === label ? null : label)
  }

  // O Norte virou tela própria (/norte) em 10/10/2026; antes abria um painel.
  function abrirNorth() {
    navigate('/norte')
  }

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, bottom: 0, width: SIDEBAR_W,
      background: 'var(--cx-azul)', boxShadow: 'inset -1px 0 0 var(--cx-neon)',
      display: 'flex', flexDirection: 'column', zIndex: 100,
      fontFamily: "'Compass Texto', -apple-system, sans-serif",
    }}>

      {/* ── Logo ── */}
      <div style={{
        padding: '20px 14px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        flexShrink: 0,
      }}>
        <div onClick={() => navigate('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: 'rgba(255,255,255,0.15)',
            border: '1px solid rgba(255,255,255,.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <LogoCompass size={24} />
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', letterSpacing: '-.3px', lineHeight: 1.1 }}>
              <NomeCompass />
            </div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,.35)', marginTop: 2 }}>
              Sua bússola financeira
            </div>
          </div>
        </div>
      </div>

      {/* ── Nav ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 10px 4px', scrollbarWidth: 'none' as never }}>
        <style>{`
          @keyframes subExpand {
            from { opacity: 0; transform: translateY(-4px); }
            to   { opacity: 1; transform: translateY(0);    }
          }
        `}</style>
        {NAV_GROUPS.map(group => (
          // Sem os títulos "Todo dia", "Todo mês"... (19/10/2026, pedido do
          // Guilherme); os grupos só ordenam o menu.
          <div key={group.label}>
            {group.items.map(item => {
              const sub = item.sub ?? []
              const parentActive = !item.disabled && isParentActive(item.path, item.exact, item.excludeIfSearch)
              const hasSub = sub.length > 0
              const isExpanded = expandedItem === item.label

              // Special 3-level Lançamentos
              if (item.label === 'Lançamentos') {
                return (
                  <div key="lancamentos">
                    <NavItemRow
                      icon="ti-list-details"
                      label="Lançamentos"
                      active={lancActive}
                      hasSub
                      expanded={isExpanded}
                      onClick={() => {
                        toggleExpand('Lançamentos')
                      }}
                    />
                    {isExpanded && (
                      <div style={{ animation: 'subExpand .18s ease' }}>

                        <SubItemRow
                          label="Banco" icon="ti-building-bank"
                          active={lancActive && tipoParam === 'banco'}
                          onClick={() => navigate('/novo-lancamento?tipo=banco')}
                        />

                        {cartoes.length > 0 && (
                          <SubItemRow
                            label="Cartão"
                            icon="ti-credit-card"
                            active={cartaoSubActive}
                            onClick={() => navigate('/novo-lancamento?tipo=cartao')}
                          />
                        )}

                        <SubItemRow
                          label="Dinheiro" icon="ti-cash"
                          active={lancActive && tipoParam === 'dinheiro'}
                          onClick={() => navigate('/novo-lancamento?tipo=dinheiro')}
                        />
                      </div>
                    )}
                  </div>
                )
              }

              // Regular item
              return (
                <div key={item.label}>
                  <NavItemRow
                    icon={item.icon} label={item.label}
                    active={parentActive} hasSub={hasSub} expanded={isExpanded}
                    badge={item.badge} disabled={item.disabled}
                    onClick={() => {
                      if (item.path === '/educador') { window.open(urlDoSite('/educador'), '_blank', 'noopener'); return }
                      if (!hasSub) return navigate(item.path)
                      if (!item.abreTela) return toggleExpand(item.label)
                      navigate(item.path)
                      setExpandedItem(item.label)
                    }}
                  />
                  {hasSub && isExpanded && (
                    <div style={{ animation: 'subExpand .18s ease' }}>
                      {sub.map((s, i) => {
                        if ('divider' in s) return <SubDividerRow key={i} label={s.divider} />
                        return (
                          <SubItemRow
                            key={s.path} label={s.label}
                            active={isSubActive(s.path)}
                            onClick={() => navigate(s.path)}
                          />
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* ── Footer: Norte + User + Sair ── */}
      <div style={{
        padding: '10px 10px 14px',
        borderTop: '1px solid rgba(255,255,255,0.08)',
        flexShrink: 0,
      }}>

        {/* North card */}
        {NORTE_ATIVO && <div
          onClick={abrirNorth}
          style={{
            display: 'flex', alignItems: 'center', gap: 9,
            padding: '9px 10px', borderRadius: 10, cursor: 'pointer',
            marginBottom: 8,
            background: 'rgba(255,255,255,.08)',
            border: '1px solid rgba(255,255,255,.12)',
            transition: 'background .15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,.13)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,.08)')}
        >
          <div style={{
            width: 28, height: 28, borderRadius: 8, flexShrink: 0,
            background: 'linear-gradient(135deg,#1a56db,#2563eb)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
          }}><i aria-hidden className="ti ti-compass" style={{ color: '#fff', fontSize: 17 }} /></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>Norte</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,.45)', marginTop: 1 }}>Assistente financeiro</div>
          </div>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: '#16a34a', boxShadow: '0 0 6px rgba(22,163,74,.7)', flexShrink: 0,
          }}/>
        </div>}

        {/* Mensagens (18/11/2026, pedido do Guilherme: "não pode ficar
            escondido"): logo acima do nome, com o selo de não lidas. */}
        <button
          onClick={() => navigate('/mensagens')}
          aria-label={naoLidas ? `Mensagens, ${naoLidas} não lidas` : 'Mensagens'}
          style={{
            display: 'flex', alignItems: 'center', gap: 9, width: '100%', textAlign: 'left',
            padding: '9px 10px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit',
            marginBottom: 8, color: '#fff',
            background: pathname === '/mensagens' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.08)',
            border: '1px solid rgba(255,255,255,.18)',
            transition: 'background .15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,.13)')}
          onMouseLeave={e => (e.currentTarget.style.background = pathname === '/mensagens' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.08)')}
        >
          <div style={{
            width: 28, height: 28, borderRadius: 8, flexShrink: 0,
            background: 'linear-gradient(135deg,#1a56db,#2563eb)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><i aria-hidden className="ti ti-mail" style={{ color: '#fff', fontSize: 16 }} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700 }}>Mensagens</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,.7)', marginTop: 1 }}>Comunicados e suporte</div>
          </div>
          {naoLidas > 0 && <span style={{
            background: '#22d3ee', color: '#0b1460', borderRadius: 999, fontSize: 11, fontWeight: 800,
            padding: '1px 7px', flexShrink: 0,
          }}>{textoDoSelo(naoLidas)}</span>}
        </button>

        {/* User info */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '7px 10px', marginBottom: 2, borderRadius: 8,
          background: 'rgba(255,255,255,0.08)',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 11, fontWeight: 700, color: '#ffffff',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{nome}</div>
            <div style={{
              fontSize: 9, color: 'rgba(255,255,255,0.35)',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{email}</div>
          </div>
        </div>

        <button
          onClick={sairDaConta}
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            width: '100%', padding: '5px 10px', border: 'none',
            borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit',
            background: 'transparent',
            fontSize: 10, color: 'rgba(255,255,255,.35)',
            transition: 'background .15s, color .15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.06)'; e.currentTarget.style.color = 'rgba(255,255,255,.65)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,.35)' }}
        >
          <i aria-hidden className="ti ti-logout" style={{ fontSize: 12 }} /> Sair
        </button>
      </div>

    </div>
  )
}
