// prova143 — "Nova receita" só oferece grupo de receita (15/12/2026, relatado
// pelo Guilherme: ao criar a receita "Férias" a caixa sugeria "Outros" e
// listava os grupos de despesa).
import { gruposDisponiveis, previaDe, montarCategoria } from '../src/utils/novaCategoria'

let ok = 0, falhas = 0
const t = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) ok++
  else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : '') }
}
const cat = (nome: string, tipo: 'entrada' | 'saida', grupo: string, ativa = true) =>
  ({ id: nome, nome, tipo, grupo, ativa, fixa: false, tipoMovimento: 'banco', icone: '📁', cor: '#000' }) as any
const cats = [
  cat('Salário', 'entrada', 'Renda'),
  cat('Aluguel recebido', 'entrada', 'Imóveis'),
  cat('Mercado', 'saida', 'Alimentação'),
  cat('Escola', 'saida', 'Filhos'),
]

const rec = gruposDisponiveis(cats, 'entrada')
t('receita tem Renda', rec.includes('Renda'), rec)
t('receita tem grupo próprio de receita', rec.includes('Imóveis'), rec)
t('receita não tem Outros', !rec.includes('Outros'), rec)
t('receita não tem Moradia', !rec.includes('Moradia'), rec)
t('receita não tem grupo próprio de despesa', !rec.includes('Filhos'), rec)

const des = gruposDisponiveis(cats, 'saida')
t('despesa tem Outros e Moradia', des.includes('Outros') && des.includes('Moradia'), des)
t('despesa tem grupo próprio de despesa', des.includes('Filhos'), des)
t('despesa não tem Renda nem Imóveis', !des.includes('Renda') && !des.includes('Imóveis'), des)
t('nunca Cartão de Crédito', !des.includes('Cartão de Crédito') && !rec.includes('Cartão de Crédito'))

t('receita não reconhecida nasce em Renda', previaDe('Férias', 'entrada').grupo === 'Renda')
t('despesa não reconhecida segue em Outros', previaDe('Xpto', 'saida').grupo === 'Outros')
const r = montarCategoria('Férias', { tipo: 'entrada', isDinheiro: false, categorias: cats })
t('montarCategoria receita em Renda', !('erro' in r) && r.grupo === 'Renda', r)

console.log(`prova143: ${ok} ok, ${falhas} falhas`)
if (falhas) process.exit(1)
