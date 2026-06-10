# E-Book Controle da Mente - Frontend + Backend PIX Banco Inter

Este projeto inclui:
- site em `index.html` com e-book completo sobre controle da mente e ansiedade
- front-end em HTML/CSS/JS com fluxo de pagamento PIX e acesso ao conteúdo após confirmação
- back-end Node.js em `server.js` para criar pedidos e receber notificações de pagamento
- adaptador `bankinter.js` para integração com Banco Inter (PIX)

## O que foi implementado

1. Criação de cobrança PIX via Banco Inter (quando `PSP=banco_inter`).
2. Verificação de assinatura de webhook HMAC-SHA256.
3. Suporte a fallback local quando o PSP não está configurado.
4. Instruções para usar `ngrok` e expor o webhook publicamente.

## Configuração

1. Copie `.env.example` para `.env`.
2. Preencha as variáveis:
   - `PSP=banco_inter`
   - `BANKINTER_API_URL` - URL da API do Banco Inter (sandbox ou produção)
   - `BANKINTER_API_TOKEN` - token de autenticação do Banco Inter
   - `BANKINTER_PIX_KEY` - chave PIX de recebimento
   - `WEBHOOK_URL` - URL pública para receber notificações de webhook
   - `BANKINTER_WEBHOOK_SECRET` - segredo para verificar assinatura do webhook (se aplicável)
   - `BANKINTER_SIGNATURE_HEADER` - header de assinatura do webhook
   - `BANKINTER_PIX_COB_ENDPOINT` - endpoint de criação de cobrança PIX

## Rodando localmente

Instale dependências:
```bash
cd "c:\Users\joyce\OneDrive\Desktop\TTK"
npm install
```

Inicie o backend:
```bash
npm start
```

Inicie um servidor local para o frontend (opcional):
```bash
python -m http.server 8000
```

Abra no navegador:
```text
http://localhost:8000/index.html
```

## Usando ngrok para webhook

Para receber notificações do Banco Inter, o webhook precisa estar acessível publicamente. Use ngrok:
```bash
ngrok http 3000
```

Copie o URL público gerado pelo ngrok e configure `WEBHOOK_URL` com:
```text
https://<seu-ngrok-id>.ngrok.io/api/webhook
```

Depois, reinicie o backend para carregar a nova URL.

## Como testar

1. Abra o site.
2. Clique em `Pagar R$ 6,90`.
3. O backend cria a cobrança via Banco Inter e retorna o payload PIX.
4. Faça o pagamento no app do banco usando o QR ou chave.
5. Quando o Banco Inter enviar o webhook, o backend atualiza o pedido. O frontend detecta o status `paid` e redireciona para o e-book.

## Caso não tenha as credenciais Banco Inter

O projeto ainda funciona com fallback: se as variáveis do PSP não estiverem configuradas, o backend usa uma chave PIX estática e permite simulação de pagamento via `Já paguei`.

## Observações

- A verificação de webhook usa HMAC-SHA256 com `BANKINTER_WEBHOOK_SECRET`.
- O adaptador `bankinter.js` é um ponto de partida. Ajuste `PIX_COB_ENDPOINT` e o payload conforme a documentação oficial do Banco Inter.
- Se você tiver um exemplo de resposta do Banco Inter ao criar a cobrança, posso adaptar o código para extrair o `txid`, `qrcode`, `payload` ou `loc.id` de forma exata.
- Se o Banco Inter não fornecer callback no payload, configure o webhook no portal deles usando o `WEBHOOK_URL`.
