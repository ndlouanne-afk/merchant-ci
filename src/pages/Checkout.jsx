import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../data/products'

const CINETPAY_CONFIG = {
  siteId: import.meta.env.VITE_CINETPAY_SITE_ID || 'DEMO_SITE_ID',
  apiKey: import.meta.env.VITE_CINETPAY_API_KEY || 'DEMO_API_KEY',
  notifyUrl: `${window.location.origin}/api/cinetpay/notify`,
  returnUrl: `${window.location.origin}/order-success/`,
  // En production : remplacer par vos vraies clés CinetPay
}

const DELIVERY_ZONES = [
  { id: 'abidjan', name: 'Abidjan (toutes communes)', fee: 2500, delay: '24-48h', freeFrom: 50000 },
  { id: 'interieur', name: 'Intérieur du pays (via relais pharmacie)', fee: 3500, delay: '3-5 jours', freeFrom: 75000 },
  { id: 'diaspora', name: 'Diaspora (Europe/US/Canada)', fee: 15000, delay: '7-14 jours', freeFrom: 200000 },
]

const PAYMENT_METHODS = [
  { id: 'cinetpay', name: 'Mobile Money / Carte (CinetPay)', desc: 'Orange Money, Moov Money, Wave, Visa, Mastercard', icon: '💳', recommended: true },
  { id: 'cod', name: 'Paiement à la livraison', desc: 'Espèces ou Mobile Money au livreur (Abidjan uniquement)', icon: '🚚', recommended: false },
  { id: 'whatsapp', name: 'Commande via WhatsApp', desc: 'On vous rappelle pour valider + paiement Mobile Money direct', icon: '💬', recommended: false },
]

export default function Checkout() {
  const { cart, subtotal, deliveryFee, total, clearCart } = useCart()
  const navigate = useNavigate()

  const [step, setStep] = useState('delivery') // delivery -> payment -> confirm
  const [formData, setFormData] = useState({
    // Livraison
    zone: 'abidjan',
    fullName: '',
    phone: '',
    email: '',
    address: '',
    commune: '',
    landmark: '',
    instructions: '',
    // Paiement
    paymentMethod: 'cinetpay',
    // WhatsApp
    whatsappConfirmed: false,
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orderId, setOrderId] = useState(null)

  const selectedZone = DELIVERY_ZONES.find(z => z.id === formData.zone)
  const currentDeliveryFee = selectedZone?.fee || 0
  const currentTotal = subtotal + currentDeliveryFee
  const isFreeDelivery = subtotal >= (selectedZone?.freeFrom || 50000)

  // Validation
  const validateDelivery = () => {
    const newErrors = {}
    if (!formData.fullName.trim()) newErrors.fullName = 'Nom complet requis'
    if (!formData.phone.trim()) newErrors.phone = 'Numéro WhatsApp requis'
    if (!/^(\+225|225|0)[0-9]{8,9}$/.test(formData.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Format : +225 XX XX XX XX ou 0X XX XX XX XX'
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email invalide'
    }
    if (!formData.address.trim()) newErrors.address = 'Adresse précise requise'
    if (formData.zone === 'abidjan' && !formData.commune.trim()) newErrors.commune = 'Commune requise'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validatePayment = () => {
    if (formData.paymentMethod === 'whatsapp' && !formData.whatsappConfirmed) {
      setErrors({ whatsapp: 'Cochez pour confirmer la commande WhatsApp' })
      return false
    }
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (step === 'delivery') {
      if (!validateDelivery()) return
      setStep('payment')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (step === 'payment') {
      if (!validatePayment()) return
      setIsSubmitting(true)

      // Générer ID commande
      const newOrderId = `DRM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`
      setOrderId(newOrderId)

      const orderData = {
        orderId: newOrderId,
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          total: item.price * item.quantity
        })),
        subtotal,
        deliveryFee: currentDeliveryFee,
        total: currentTotal,
        customer: {
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          zone: formData.zone,
          address: formData.address,
          commune: formData.commune,
          landmark: formData.landmark,
          instructions: formData.instructions
        },
        paymentMethod: formData.paymentMethod,
        status: 'pending',
        createdAt: new Date().toISOString()
      }

      // Sauvegarder commande localStorage (backup)
      try {
        const orders = JSON.parse(localStorage.getItem('dermato_ci_orders') || '[]')
        orders.push(orderData)
        localStorage.setItem('dermato_ci_orders', JSON.stringify(orders))
      } catch (e) {
        console.warn('Impossible de sauvegarder commande:', e)
      }

      if (formData.paymentMethod === 'cinetpay') {
        // Redirection CinetPay (simulation en mode DEMO)
        await simulateCinetPayRedirect(orderData)
      } else if (formData.paymentMethod === 'cod') {
        // Paiement à la livraison -> confirmation directe
        completeOrder(newOrderId, 'cod_pending')
      } else if (formData.paymentMethod === 'whatsapp') {
        // Ouverture WhatsApp avec résumé commande
        openWhatsAppOrder(orderData)
        completeOrder(newOrderId, 'whatsapp_pending')
      }

      setIsSubmitting(false)
      return
    }
  }

  const simulateCinetPayRedirect = async (orderData) => {
    // EN PRODUCTION : vraie intégration CinetPay
    // const response = await fetch('https://api.cinetpay.com/v2/payment', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     apikey: CINETPAY_CONFIG.apiKey,
    //     site_id: CINETPAY_CONFIG.siteId,
    //     transaction_id: orderData.orderId,
    //     amount: orderData.total,
    //     currency: 'XOF',
    //     description: `Commande Dr. Dermato - ${orderData.items.length} article(s)`,
    //     notify_url: CINETPAY_CONFIG.notifyUrl,
    //     return_url: `${CINETPAY_CONFIG.returnUrl}${orderData.orderId}`,
    //     customer_name: orderData.customer.fullName,
    //     customer_surname: '',
    //     customer_email: orderData.customer.email || 'client@dermato.ci',
    //     customer_phone_number: orderData.customer.phone,
    //     customer_address: orderData.customer.address,
    //     customer_city: orderData.customer.commune,
    //     customer_country: 'CI',
    //     channels: 'ALL',
    //     metadata: JSON.stringify(orderData)
    //   })
    // })
    // const data = await response.json()
    // if (data.code === '201') window.location.href = data.data.payment_url

    // MODE DÉMO : simulation
    await new Promise(r => setTimeout(r, 1500))
    completeOrder(orderData.orderId, 'cinetpay_pending')
  }

  const openWhatsAppOrder = (orderData) => {
    const itemsText = orderData.items.map(i => `• ${i.name} x${i.quantity} (${formatPrice(i.total)})`).join('\n')
    const message = `Bonjour Dr. Dermato, je confirme ma commande :\n\n${itemsText}\n\nLivraison : ${formatPrice(orderData.deliveryFee)}\nTotal : ${formatPrice(orderData.total)}\n\nNom : ${orderData.customer.fullName}\nTél : ${orderData.customer.phone}\nAdresse : ${orderData.customer.address}, ${orderData.customer.commune}\n${orderData.customer.landmark ? `Repère : ${orderData.customer.landmark}` : ''}\n\nPaiement : Mobile Money (Orange/Moov/Wave)\n\nMerci !`
    const url = `https://wa.me/225XXXXXXXX?text=${encodeURIComponent(message)}`
    window.open(url, '_blank')
  }

  const completeOrder = (id, status) => {
    clearCart()
    navigate(`/order-success/${id}?status=${status}`)
  }

  const formatPhone = (value) => {
    const digits = value.replace(/\D/g, '')
    if (digits.startsWith('225')) return `+225 ${digits.slice(3,5)} ${digits.slice(5,7)} ${digits.slice(7,9)} ${digits.slice(9)}`
    if (digits.startsWith('0')) return `${digits.slice(0,2)} ${digits.slice(2,4)} ${digits.slice(4,6)} ${digits.slice(6,8)} ${digits.slice(8)}`
    return value
  }

  if (cart.length === 0) {
    return (
      <div className="checkout-page">
        <div className="container">
          <div className="checkout-empty">
            <h1>Panier vide</h1>
            <Link to="/catalog" className="btn btn-primary">Choisir mes soins</Link>
          </div>
        </div>
      </div>
    )
  }

  const progressSteps = [
    { id: 'delivery', label: 'Livraison', icon: '📦' },
    { id: 'payment', label: 'Paiement', icon: '💳' },
    { id: 'confirm', label: 'Confirmation', icon: '✅' },
  ]

  return (
    <div className="checkout-page">
      <div className="container">
        {/* Progress indicator */}
        <nav className="checkout-progress" aria-label="Étapes de la commande">
          <ol>
            {progressSteps.map((s, i) => (
              <li key={s.id} className={`${step === s.id ? 'active' : ''} ${['delivery', 'payment'].includes(step) && progressSteps.indexOf(s) < progressSteps.indexOf(progressSteps.find(p => p.id === step)) ? 'completed' : ''}`}>
                <span className="step-icon" aria-hidden="true">{s.icon}</span>
                <span className="step-label">{s.label}</span>
                {i < progressSteps.length - 1 && <span className="step-connector" aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </nav>

        <form onSubmit={handleSubmit} className="checkout-form" noValidate>
          {/* Étape 1 : Livraison */}
          {step === 'delivery' && (
            <section className="checkout-step" aria-labelledby="step1-title">
              <header className="step-header">
                <h2 id="step1-title">📦 Informations de livraison</h2>
                <p>Où expédier vos soins ? Livraison offerte dès 50 000 FCFA (Abidjan).</p>
              </header>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="zone">Zone de livraison *</label>
                  <select
                    id="zone"
                    value={formData.zone}
                    onChange={e => setFormData(prev => ({ ...prev, zone: e.target.value }))}
                    className="form-select"
                  >
                    {DELIVERY_ZONES.map(z => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {isFreeDelivery && z.id === formData.zone ? 'Offerte' : formatPrice(z.fee)} ({z.delay})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label htmlFor="fullName">Nom complet *</label>
                  <input
                    id="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={e => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                    className={`form-input ${errors.fullName ? 'error' : ''}`}
                    placeholder="Koffi Jean-Marc"
                    autoComplete="name"
                    required
                  />
                  {errors.fullName && <span className="error-text">{errors.fullName}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="phone">WhatsApp / Mobile Money *</label>
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData(prev => ({ ...prev, phone: formatPhone(e.target.value) }))}
                    className={`form-input ${errors.phone ? 'error' : ''}`}
                    placeholder="+225 07 XX XX XX XX"
                    autoComplete="tel"
                    required
                  />
                  {errors.phone && <span className="error-text">{errors.phone}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email (confirmation commande)</label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className={`form-input ${errors.email ? 'error' : ''}`}
                    placeholder="vous@email.com"
                    autoComplete="email"
                  />
                  {errors.email && <span className="error-text">{errors.email}</span>}
                </div>

                <div className="form-group full-width">
                  <label htmlFor="address">Adresse précise *</label>
                  <input
                    id="address"
                    type="text"
                    value={formData.address}
                    onChange={e => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    className={`form-input ${errors.address ? 'error' : ''}`}
                    placeholder="Ex: Rue des Jardins, entre Pharmacie CI et Station Shell"
                    autoComplete="street-address"
                    required
                  />
                  {errors.address && <span className="error-text">{errors.address}</span>}
                </div>

                {formData.zone === 'abidjan' && (
                  <div className="form-group">
                    <label htmlFor="commune">Commune *</label>
                    <select
                      id="commune"
                      value={formData.commune}
                      onChange={e => setFormData(prev => ({ ...prev, commune: e.target.value }))}
                      className={`form-select ${errors.commune ? 'error' : ''}`}
                      required
                    >
                      <option value="">Sélectionner</option>
                      {['Cocody', 'Marcory', 'Treichville', 'Koumassi', 'Port-Bouët', 'Yopougon', 'Abobo', 'Adjamé', 'Plateau', 'Attécoubé', 'Anyama', 'Bingerville', 'Songon'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    {errors.commune && <span className="error-text">{errors.commune}</span>}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="landmark">Repère visible (facultatif)</label>
                  <input
                    id="landmark"
                    type="text"
                    value={formData.landmark}
                    onChange={e => setFormData(prev => ({ ...prev, landmark: e.target.value }))}
                    className="form-input"
                    placeholder="Ex: Portail bleu, grand manguier, en face École Primaire..."
                    autoComplete="address-line2"
                  />
                </div>

                <div className="form-group full-width">
                  <label htmlFor="instructions">Instructions livreur (facultatif)</label>
                  <textarea
                    id="instructions"
                    value={formData.instructions}
                    onChange={e => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                    className="form-textarea"
                    placeholder="Ex: Appeler à l'arrivée, laisser au gardien, code portillon 1234..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="delivery-summary">
                <h4>Récapitulatif livraison</h4>
                <div className="delivery-summary-row">
                  <span>Zone : {selectedZone?.name}</span>
                  <span>{isFreeDelivery ? 'Livraison offerte ✓' : formatPrice(currentDeliveryFee)}</span>
                </div>
                <div className="delivery-summary-row">
                  <span>Délai estimé</span>
                  <span>{selectedZone?.delay}</span>
                </div>
              </div>

              <div className="step-actions">
                <button type="submit" className="btn btn-primary btn-lg btn-block">
                  Continuer vers le paiement
                </button>
              </div>
            </section>
          )}

          {/* Étape 2 : Paiement */}
          {step === 'payment' && (
            <section className="checkout-step" aria-labelledby="step2-title">
              <header className="step-header">
                <h2 id="step2-title">💳 Mode de paiement</h2>
                <p>Choisissez votre moyen de paiement sécurisé.</p>
              </header>

              <div className="payment-methods" role="radiogroup" aria-label="Méthode de paiement">
                {PAYMENT_METHODS.map(method => (
                  <label key={method.id} className={`payment-method ${formData.paymentMethod === method.id ? 'selected' : ''} ${method.recommended ? 'recommended' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={formData.paymentMethod === method.id}
                      onChange={e => setFormData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                      className="payment-radio"
                    />
                    <div className="payment-method-content">
                      <div className="payment-method-header">
                        <span className="payment-icon" aria-hidden="true">{method.icon}</span>
                        <div>
                          <strong>{method.name}</strong>
                          {method.recommended && <span className="recommended-badge">Recommandé</span>}
                        </div>
                      </div>
                      <p className="payment-desc">{method.desc}</p>
                    </div>
                    <svg className="payment-check" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </label>
                ))}
              </div>

              {formData.paymentMethod === 'whatsapp' && (
                <div className="whatsapp-confirm">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.whatsappConfirmed}
                      onChange={e => setFormData(prev => ({ ...prev, whatsappConfirmed: e.target.checked }))}
                      className="checkbox-input"
                    />
                    <span className="checkbox-custom" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <span>Je confirme vouloir passer commande via WhatsApp — on m'appellera pour valider le paiement Mobile Money</span>
                  </label>
                  {errors.whatsapp && <span className="error-text">{errors.whatsapp}</span>}
                </div>
              )}

              {formData.paymentMethod === 'cod' && (
                <div className="cod-notice">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <div>
                    <strong>Disponible Abidjan uniquement.</strong> Le livreur encaisse espèces ou Mobile Money à la remise.
                    <br />Frais de service +500 FCFA appliqués au total.
                  </div>
                </div>
              )}

              <div className="order-summary-payment">
                <h4>Total à payer</h4>
                <div className="summary-rows">
                  <div className="summary-row">
                    <span>Sous-total</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Livraison ({selectedZone?.name})</span>
                    <span>{isFreeDelivery ? 'Offerte' : formatPrice(currentDeliveryFee)}</span>
                  </div>
                  {formData.paymentMethod === 'cod' && (
                    <div className="summary-row">
                      <span>Frais service paiement livraison</span>
                      <span>{formatPrice(500)}</span>
                    </div>
                  )}
                  <div className="summary-row total">
                    <span>Total</span>
                    <span>{formatPrice(formData.paymentMethod === 'cod' ? currentTotal + 500 : currentTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="step-actions">
                <button type="button" className="btn btn-ghost btn-lg" onClick={() => setStep('delivery')}>
                  ← Modifier la livraison
                </button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting}>
                  {isSubmitting ? 'Traitement...' : formData.paymentMethod === 'cinetpay' ? 'Payer sur CinetPay' : formData.paymentMethod === 'cod' ? 'Confirmer commande (paiement à la livraison)' : 'Ouvrir WhatsApp pour commander'}
                </button>
              </div>
            </section>
          )}

          {/* Étape 3 : Confirmation (redirigée vers OrderSuccess) */}
        </form>
      </div>
    </div>
  )
}