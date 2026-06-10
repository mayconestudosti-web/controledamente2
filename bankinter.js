const axios = require('axios')
const crypto = require('crypto')

// Generic adapter for Banco Inter PIX operations.
// This file provides example functions to create uma cobrança PIX e para validar
// notificações de webhook do Banco Inter usando HMAC.

const API_BASE = process.env.BANKINTER_API_URL || '' // e.g. https://api-h.sandbox.bancointer.com.br
const TOKEN = process.env.BANKINTER_API_TOKEN || ''  // Bearer token
const WEBHOOK_SECRET = process.env.BANKINTER_WEBHOOK_SECRET || '' // optional
const SIGNATURE_HEADER = process.env.BANKINTER_SIGNATURE_HEADER || 'x-bankinter-signature'
const PIX_KEY = process.env.BANKINTER_PIX_KEY || ''
const PIX_COB_ENDPOINT = process.env.BANKINTER_PIX_COB_ENDPOINT || `${API_BASE}/pix/cob`

async function createPixCharge(orderId, amount, callbackUrl) {
  if(!API_BASE || !TOKEN) throw new Error('Bank Inter API not configured')
  if(!PIX_KEY) throw new Error('Bank Inter PIX key not configured')

  const payload = {
    txid: orderId,
    calendario: { expiracao: 3600 },
    devedor: { nome: 'Cliente E-Book' },
    valor: { original: amount.toFixed(2) },
    chave: PIX_KEY,
    solicitacaoPagador: 'Pagamento do E-Book Controle da Mente',
    infoAdicionais: [ { nome: 'orderId', valor: orderId } ]
  }

  if(callbackUrl){
    // Se o Banco Inter aceitar callback direto no corpo, mantenha aqui.
    // Caso contrário, use o endpoint webhook configurado no portal do PSP.
    payload.callbackUrl = callbackUrl
  }

  const headers = {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json'
  }

  const resp = await axios.post(PIX_COB_ENDPOINT, payload, { headers })
  const data = resp.data || {}

  // Tenta extrair um payload visível para QR ou txid.
  const pixPayload = data.txid || data.txidCob || data.qrCode || data.qrcode || data.payload || (data.loc && data.loc.id) || JSON.stringify(data)
  return { data, pixPayload }
}

function verifyWebhookSignature(req) {
  if(!WEBHOOK_SECRET) return true
  const signature = req.headers[SIGNATURE_HEADER] || req.headers[SIGNATURE_HEADER.toLowerCase()]
  if(!signature) return false
  const rawBody = req.rawBody || JSON.stringify(req.body || {})
  const computed = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody, 'utf8').digest('hex')
  return computed === signature
}

module.exports = { createPixCharge, verifyWebhookSignature }
