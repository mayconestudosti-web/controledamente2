require('dotenv').config()
const express = require('express')
const bodyParser = require('body-parser')
const cors = require('cors')
const { v4: uuidv4 } = require('uuid')

const bankinter = require('./bankinter')

const app = express()
app.use(cors())
app.use(bodyParser.json({ verify: (req, res, buf) => {
  if (buf && buf.length) {
    req.rawBody = buf.toString('utf8')
  }
}}))

// In-memory store of orders: { orderId: { pix, amount, status, pspInfo } }
const orders = {}

// Static PIX payload base (from user) used as fallback
const BASE_PIX = process.env.BASE_PIX || '00020101021126940014br.gov.bcb.pix01364a90d6c7-6278-43aa-a2fd-6764393009790232Seguranca e bem resumido o ebook52040000530398654046.905802BR5919MAYCON C DE S SILVA6007JUNDIAI62070503***630445DC'

const PSP = (process.env.PSP || '').toLowerCase()

// Create an order: returns orderId and pix payload
app.post('/api/create-order', async (req, res) => {
  const orderId = uuidv4()
  const amount = 6.90
  orders[orderId] = { amount, status: 'pending', createdAt: Date.now() }

  try{
    if(PSP === 'banco_inter'){
      // create cobrança via Bank Inter
      const callbackUrl = (process.env.WEBHOOK_URL || '')
      const resp = await bankinter.createPixCharge(orderId, amount, callbackUrl)
      orders[orderId].pspInfo = resp.data || resp
      const pixPayload = resp.pixPayload || BASE_PIX + '|' + orderId
      orders[orderId].pix = pixPayload
      return res.json({ orderId, pixPayload, amount })
    }
  }catch(err){
    console.error('PSP create error', err.message || err)
    // fallthrough to fallback
  }

  // Fallback: return static payload plus orderId
  const pixPayload = BASE_PIX + '|' + orderId
  orders[orderId].pix = pixPayload
  res.json({ orderId, pixPayload, amount })
})

// Get order status
app.get('/api/status/:orderId', (req, res) => {
  const { orderId } = req.params
  const ord = orders[orderId]
  if(!ord) return res.status(404).json({ error: 'order_not_found' })
  res.json({ orderId, status: ord.status })
})

// Simulate a payment (for testing) - this would normally be called by PSP/webhook
app.post('/api/simulate/:orderId', (req, res) => {
  const { orderId } = req.params
  const ord = orders[orderId]
  if(!ord) return res.status(404).json({ error: 'order_not_found' })
  ord.status = 'paid'
  ord.paidAt = Date.now()
  res.json({ orderId, status: ord.status })
})

// Webhook endpoint that a PSP could call to notify payment
app.post('/api/webhook', async (req, res) => {
  // Optionally verify signature depending on PSP
  try{
    const valid = bankinter.verifyWebhookSignature(req)
    if(!valid) return res.status(401).json({ error: 'invalid_signature' })
  }catch(e){
    console.warn('Webhook signature verification error', e.message || e)
  }

  // Map PSP webhook payload to orderId and status. Bank Inter webhook
  // format must be inspected; here we try common fields then fallback.
  const body = req.body || {}
  const orderId = body.orderId || (body.infoAdicionais && body.infoAdicionais.find(i=>i.nome==='orderId') && body.infoAdicionais.find(i=>i.nome==='orderId').valor) || body.txid || body.cob_id
  const status = (body.status || body.situacao || 'paid')
  if(!orderId) return res.status(400).json({ error: 'orderId_missing' })
  const ord = orders[orderId]
  if(!ord) return res.status(404).json({ error: 'order_not_found' })
  ord.status = (status === 'paid' || status === 'PAGO' || status === 'CONCLUIDO') ? 'paid' : status
  ord.updatedAt = Date.now()
  res.json({ ok: true })
})

// For debugging: list orders
app.get('/api/orders', (req, res) => {
  res.json(orders)
})

const port = process.env.PORT || 3000
app.listen(port, ()=> console.log(`PIX backend listening on http://localhost:${port}`))
