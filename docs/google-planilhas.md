# Ligar o "Enviar ao Google Planilhas"

A opção só aparece em **Exportar dados** quando o build tem a variável
`VITE_GOOGLE_CLIENT_ID`. O código já está publicado; faltam estes passos, uma
vez só, numa conta Google do projeto (sugestão: projetocompassone@gmail.com).
Leva uns 15 minutos.

## 1. Projeto no Google Cloud

1. Abra <https://console.cloud.google.com> e crie um projeto chamado **Compass One**.
   Se já existe um projeto (por exemplo, o do "Entrar com Google" do Supabase),
   pode usar o mesmo.
2. Em **APIs e serviços › Biblioteca**, ative a **Google Sheets API** e a
   **Google Drive API**.

## 2. Tela de autorização (o que a pessoa vê na janela do Google)

Em **Google Auth Platform**:

1. **Branding:** nome **Compass One**, e-mail de suporte, logo (o
   `public/icone-512.png`), página inicial `https://www.compass-one.com.br`,
   política de privacidade `https://www.compass-one.com.br/privacidade`, termos
   `https://www.compass-one.com.br/termos`, domínio autorizado `compass-one.com.br`.
2. **Público:** Externo. Depois de testar, toque em **Publicar app** (sai de
   "Teste"). Enquanto estiver em "Teste", só os e-mails cadastrados em
   "Usuários de teste" conseguem autorizar.
3. **Acesso a dados:** adicione o escopo
   `https://www.googleapis.com/auth/drive.file` ("ver, editar, criar e excluir
   apenas os arquivos do Google Drive que você usa com este app"). É um
   escopo **não sensível**: o Google não pede a verificação demorada, só a do
   nome e da logo (pode levar alguns dias para o nome aparecer na janela).

## 3. Cliente OAuth

Em **Clientes › Criar cliente**:

- Tipo: **Aplicativo da Web**, nome "Compass One app".
- **Origens JavaScript autorizadas:** `https://app.compass-one.com.br`
  (e `http://localhost:5173`, para testar no computador).
- URIs de redirecionamento: nenhum.

Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`). Ele é
público, não é senha.

## 4. Cloudflare

No Worker **compass-one** › Settings › **Build** › Variables, crie
`VITE_GOOGLE_CLIENT_ID` com o ID do cliente e rode um novo deploy (ou faça
qualquer push no main). Para testar no computador, ponha a mesma linha no `.env`.

## Como funciona (para conferir)

- A janela do Google abre só no primeiro envio, e de novo depois de 1 hora.
- O app guarda só o id da planilha (no login, `user_metadata.planilha_google_id`).
  O acesso ao Google fica na memória do aparelho e nunca vai ao banco.
- Antes de cada envio o app pergunta ao Drive se a planilha existe; apagada, na
  lixeira ou em outra conta Google, ele cria outra ("Compass One · meus dados").
- Planejado × Realizado substitui as abas Resumo, Despesas e Receitas;
  Lançamentos cria uma aba por mês e conta ("Dez 2026 · Todas as contas").
  Outras abas que a pessoa criar ficam intactas.
- Para tirar a autorização: <https://myaccount.google.com/permissions>.
