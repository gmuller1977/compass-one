// prova151 (28/12/2026): a primeira tela sem login. Aparelho em que ninguém
// entrou vê "Criar conta" ou "Já tenho conta"; os outros vão direto ao login.
const caixa = () => { const m = new Map<string, string>(); return {
  getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } } }
Object.assign(globalThis, { localStorage: caixa(), sessionStorage: caixa() })
const { telaDeEntrada, marcarQueEntrouAqui, jaEntrouAqui, pulaApresentacao } = await import('../src/utils/acessoRapido')
let ok = 0, falha = 0
const t = (n: string, c: boolean) => { if (c) ok++; else { falha++; console.log('FALHA', n) } }

t('aparelho novo: as duas escolhas', telaDeEntrada() === '/comecar' && !jaEntrouAqui() && !pulaApresentacao())
marcarQueEntrouAqui()
t('quem já entrou aqui: login', telaDeEntrada() === '/login' && jaEntrouAqui() && pulaApresentacao())
Object.assign(globalThis, { localStorage: { getItem() { throw new Error('bloqueado') } } })
t('sem armazenamento: as duas escolhas', telaDeEntrada() === '/comecar')

console.log(`prova151: ${ok} ok, ${falha} falhas`)
if (falha) process.exit(1)
