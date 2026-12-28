import { useNavigate, Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useLarguraMenorQue } from '../utils/larguraTela'
import { CabecalhoCartao } from '../components/mobile/ui'
import { TINTA, TINTA2, FONTE_SITE } from '../components/mobile/estilo'
import { TelaEntrada } from '../components/entrada/Entrada'
import { botaoPrincipal, botaoClaro } from '../components/entrada/estiloEntrada'

/**
 * A primeira tela de quem abre o app num aparelho em que ninguém entrou ainda
 * (28/12/2026, pedido do Guilherme: a tia dele recebeu o link, caiu no login e
 * não soube o que fazer). Só duas escolhas, sem campo nenhum.
 */
export default function Comecar() {
  const navigate = useNavigate()
  const { user, carregando } = useApp()
  const isMobile = useLarguraMenorQue(640)
  if (!carregando && user) return <Navigate to="/" replace />

  return (
    <TelaEntrada frase="Saiba hoje com quanto o seu mês vai terminar."
      apoio="Você informa o que recebe, as contas e os gastos. O Compass One mostra quanto você tem e o que falta pagar.">
      <div style={{ padding: isMobile ? '22px 20px 22px' : '36px 40px', fontFamily: FONTE_SITE }}>
        <CabecalhoCartao icone="ti-user" rotulo="Boas-vindas">Primeira vez aqui?</CabecalhoCartao>
        <button onClick={() => navigate('/cadastro')} style={{ ...botaoPrincipal(), minHeight: 58, marginTop: 8 }}>
          Criar conta grátis
        </button>
        <div style={{ fontSize: 14, color: TINTA2, lineHeight: 1.5, textAlign: 'center', margin: '10px 0 22px' }}>
          Sem anúncios e sem pedir a senha do banco.
        </div>
        <button onClick={() => navigate('/login')} style={{ ...botaoClaro, minHeight: 58, fontSize: 17, fontWeight: 700, borderColor: TINTA }}>
          Já tenho conta
        </button>
      </div>
    </TelaEntrada>
  )
}
