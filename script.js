document.addEventListener('DOMContentLoaded', ()=>{
  const payBtn = document.getElementById('payBtn')
  const paymentScreen = document.getElementById('paymentScreen')
  const welcomeScreen = document.getElementById('welcomeScreen')
  const ebookScreen = document.getElementById('ebookScreen')
  const copyPixBtn = document.getElementById('copyPixBtn')
  const openQrBtn = document.getElementById('openQrBtn')
  const paidBtn = document.getElementById('paidBtn')
  const backToWelcomeBtn = document.getElementById('backToWelcomeBtn')

  const pixPayloadEl = document.getElementById('pixPayload')
  let pixPayload = pixPayloadEl ? pixPayloadEl.textContent.trim() : ''
  let currentOrderId = null
  let pollHandle = null
  const BACKEND = (window.location.hostname === 'localhost') ? 'http://localhost:3000' : ''

  function show(el){ el.style.display = 'block'; window.scrollTo(0,0) }
  function hide(el){ el.style.display = 'none' }

  payBtn.addEventListener('click', ()=>{
    // Create order on backend
    fetch(BACKEND + '/api/create-order', { method: 'POST', headers: {'Content-Type':'application/json'} })
      .then(r=>r.json())
      .then(data=>{
        currentOrderId = data.orderId
        pixPayload = data.pixPayload
        if(pixPayload && pixPayloadEl) pixPayloadEl.textContent = pixPayload
        hide(welcomeScreen)
        show(paymentScreen)
        startPolling(currentOrderId)
      }).catch(err=>{
        alert('Erro ao criar pedido. Tente novamente.')
        console.error(err)
      })
  })

  copyPixBtn.addEventListener('click', async ()=>{
    try{
      await navigator.clipboard.writeText(pixPayload)
      copyPixBtn.textContent = 'Chave copiada'
      setTimeout(()=>copyPixBtn.textContent = 'Copiar chave PIX', 2000)
    }catch(e){
      alert('Não foi possível copiar automaticamente. Selecione e copie manualmente.')
    }
  })

  openQrBtn.addEventListener('click', ()=>{
    // Usar Google Charts API para abrir QR em nova aba
    const url = 'https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=' + encodeURIComponent(pixPayload)
    window.open(url, '_blank')
  })

  paidBtn.addEventListener('click', ()=>{
    // For testing: call backend simulate endpoint to mark order paid
    if(!currentOrderId){
      alert('Nenhum pedido ativo para simular pagamento.')
      return
    }
    fetch(BACKEND + '/api/simulate/' + encodeURIComponent(currentOrderId), { method:'POST' })
      .then(r=>r.json())
      .then(()=>{
        // polling will detect status change and redirect
      }).catch(err=>{ alert('Falha ao simular pagamento'); console.error(err) })
  })

  backToWelcomeBtn.addEventListener('click', ()=>{
    hide(ebookScreen)
    show(welcomeScreen)
  })

  // Smooth anchor navigation for TOC (aplica-se ao ebookScreen links)
  function initToc(){
    document.querySelectorAll('a.toc-link').forEach(a=>{
      a.addEventListener('click', (e)=>{
        e.preventDefault()
        const id = a.getAttribute('href').slice(1)
        const el = document.getElementById(id)
        if(el) el.scrollIntoView({behavior:'smooth', block:'start'})
      })
    })
  }

  function startPolling(orderId){
    if(pollHandle) clearInterval(pollHandle)
    pollHandle = setInterval(()=>{
      fetch(BACKEND + '/api/status/' + encodeURIComponent(orderId)).then(r=>r.json()).then(data=>{
        if(data.status === 'paid'){
          clearInterval(pollHandle)
          hide(paymentScreen)
          show(ebookScreen)
        }
      }).catch(err=>{ console.error('poll error', err) })
    }, 3000)
  }

  initToc()
})
