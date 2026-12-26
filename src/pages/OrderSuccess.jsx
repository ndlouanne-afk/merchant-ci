import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { formatPrice } from '../data/products'

export default function OrderSuccess() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('orderId') || 'DRM-XXXXXXXX'
  const status = searchParams.get('status') || 'pending'
  const [order, setOrder] = useState(null)

  useEffect(() => {
    // Récupérer commande depuis localStorage
    try {
      const orders = JSON.parse(localStorage.getItem('dermato_ci_orders') || '[]')
      const found = orders.find(o => o.orderId === orderId)
      if (found) setOrder(found)
    } catch (e) {
      console.warn('Impossible de lire commande:', e)
    }
  }, [orderId])

  const getStatusConfig = (status) => {
    switch (status) {
      case 'cinetpay_pending':
        return {
          icon: '⏳',
          title: 'Paiement en cours',
          message: 'Vous avez été redirigé vers CinetPay. Finalisez le paiement Mobile Money / Carte. La commande sera confirmée automatiquement.',
          action: null,
          color: 'warning'
        }
      case 'cinetpay_success':
        return {
          icon: '✅',
          title: 'Paiement confirmé !',
          message: 'Votre commande est payée et confirmée. Nos dermatologues la préparent pour l\'expédition.',
          action: { label: 'Suivre ma commande', href: `/order-success/${orderId}?status=cinetpay_success` },
          color: 'success'
        }
      case 'cinetpay_failed':
        return {
          icon: '❌',
          title: 'Paiement échoué',
          message: 'Le paiement n\'a pas abouti. Réessayez ou contactez-nous sur WhatsApp.',
          action: { label: 'Réessayer', href: '/checkout' },
          color: 'error'
        }
      case 'cod_pending':
        return {
          icon: '📦',
          title: 'Commande confirmée (paiement à la livraison)',
          message: 'Notre équipe vous appellera sous 2h pour confirmer. Préparez le montant exact (espèces ou Mobile Money).',
          action: { label: 'Contacter WhatsApp', href: 'https://wa.me/225XXXXXXXX' },
          color: 'success'
        }
      case 'whatsapp_pending':
        return {
          icon: '💬',
          title: 'Commande envoyée sur WhatsApp',
          message: 'Votre récapitulatif a été ouvert dans WhatsApp. Un conseiller vous rappellera pour valider le paiement Mobile Money.',
          action: { label: 'Ouvrir WhatsApp', href: 'https://wa.me/225XXXXXXXX' },
          color: 'success'
        }
      default:
        return {
          icon: '📋',
          title: 'Commande reçue',
          message: 'Votre commande a bien été enregistrée. Un conseiller vous contactera sous peu.',
          action: null,
          color: 'info'
        }
    }
  }

  const statusConfig = getStatusConfig(status)

  const whatsappMessage = order ? `Bonjour, je confirme ma commande ${order.orderId} :\n${order.items.map(i => `• ${i.name} x${i.quantity}`).join('\n')}\nTotal : ${formatPrice(order.total)}\nNom : ${order.customer.fullName}\nTél : ${order.customer.phone}\nAdresse : ${order.customer.address}, ${order.customer.commune}\nMerci !` : ''

  return (
    <div className="order-success-page">
      <div className="container">
        <div className={`order-status-card ${statusConfig.color}`}>
          <div className="order-status-icon" aria-hidden="true">{statusConfig.icon}</div>
          <h1>{statusConfig.title}</h1>
          <p className="order-status-message">{statusConfig.message}</p>

          {order && (
            <div className="order-details">
              <h2>Détails de la commande <span className="order-id">{order.orderId}</span></h2>

              <div className="order-items">
                {order.items.map(item => (
                  <div key={item.id} className="order-item">
                    <div className="order-item-info">
                      <span className="order-item-name">{item.name}</span>
                      <span className="order-item-qty">×{item.quantity}</span>
                    </div>
                    <span className="order-item-price">{formatPrice(item.total)}</span>
                  </div>
                ))}
              </div>

              <div className="order-totals">
                <div className="total-row">
                  <span>Sous-total</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                <div className="total-row">
                  <span>Livraison ({order.customer.zone === 'abidjan' ? 'Abidjan' : order.customer.zone === 'interieur' ? 'Intérieur' : 'Diaspora'})</span>
                  <span>{formatPrice(order.deliveryFee)}</span>
                </div>
                {order.paymentMethod === 'cod' && (
                  <div className="total-row">
                    <span>Frais service</span>
                    <span>{formatPrice(500)}</span>
                  </div>
                )}
                <div className="total-row grand-total">
                  <span>Total payé</span>
                  <span>{formatPrice(order.total + (order.paymentMethod === 'cod' ? 500 : 0))}</span>
                </div>
              </div>

              <div className="order-delivery-info">
                <h3>📦 Livraison</h3>
                <address>
                  <strong>{order.customer.fullName}</strong><br />
                  {order.customer.phone}<br />
                  {order.customer.email && `${order.customer.email}<br />`}{order.customer.address}<br />
                  {order.customer.commune && `${order.customer.commune}, `}{order.customer.zone === 'abidjan' ? 'Abidjan' : order.customer.zone === 'interieur' ? 'Côte d\'Ivoire (Intérieur)' : 'International'}<br />
                  {order.customer.landmark && `Repère : ${order.customer.landmark}`}
                </address>
              </div>

              <div className="order-payment-info">
                <h3>💳 Paiement</h3>
                <p>
                  {order.paymentMethod === 'cinetpay' && 'Paiement sécurisé via CinetPay (Mobile Money / Carte)'}
                  {order.paymentMethod === 'cod' && 'Paiement à la livraison (espèces ou Mobile Money au livreur)'}
                  {order.paymentMethod === 'whatsapp' && 'Paiement Mobile Money validé via WhatsApp'}
                </p>
                <p className="order-date">Commandée le {new Date(order.createdAt).toLocaleDateString('fr-CI', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          )}

          <div className="order-actions">
            {statusConfig.action && (
              <a href={statusConfig.action.href} className="btn btn-primary" target={statusConfig.action.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
                {statusConfig.action.label}
              </a>
            )}

            {status !== 'cinetpay_success' && status !== 'cod_pending' && status !== 'whatsapp_pending' && (
              <a href={`https://wa.me/225XXXXXXXX?text=${encodeURIComponent(whatsappMessage || `Bonjour, je souhaite suivre ma commande ${orderId}`)}`} className="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.466-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378 9.86 9.86 0 01-.473-.288 10.52 10.52 0 01-.42-.384.48.48 0 00-.615-.063A17.57 17.57 0 002.117 12c0-4.963 3.64-9.743 9.438-10.007a15.75 15.75 0 014.991.527 20.3 20.3 0 015.72 3.08.48.48 0 00.622-.03 12.67 12.67 0 001.787-1.886.48.48 0 00-.072-.81 27.34 27.34 0 00-1.893-1.584.48.48 0 00-.79-.047c-2.733.637-6.484 3.17-9.098 7.168a13.14 13.14 0 00-.07 1.414c0 .37.198.792.472 1.01.273.22.67.393 1.062.393.272 0 .67-.05.893-.223.348-.265 1.794-1.32 3.204-3.692 1.435-2.403 1.416-2.448 1.416-2.503v-.062c0-.448-.197-.96-.472-1.237-.272-.272-.695-.369-1.13-.223-.434.149-1.573.965-2.572 2.897-.756 1.457-1.33 2.872-1.378 3.02-.047.149-.079.347-.079.52v.569l.03.118c0 .123.02.247.05.372.074.297.695 1.165 1.585 2.277.749.93 1.293 1.64 1.416 1.76.123.124.247.198.42.198.149 0 .297-.025.42-.074z"/>
                </svg>
                Discuter sur WhatsApp
              </a>
            )}

            <Link to="/catalog" className="btn btn-outline">
              Continuer mes achats
            </Link>
          </div>

          <div className="order-trust-badges">
            <span className="trust-badge">🔒 Paiement sécurisé CinetPay</span>
            <span className="trust-badge">🏥 Produits dermato-testés</span>
            <span className="trust-badge">📦 Livraison suivie</span>
            <span className="trust-badge">✅ Agrément MSHP</span>
          </div>
        </div>

        <div className="order-support">
          <h3>Besoin d'aide ?</h3>
          <p>Notre équipe dermatologique répond sous 2h ouvrées.</p>
          <div className="support-links">
            <a href="https://wa.me/225XXXXXXXX" target="_blank" rel="noopener noreferrer" className="support-link">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.466-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378 9.86 9.86 0 01-.473-.288 10.52 10.52 0 01-.42-.384.48.48 0 00-.615-.063A17.57 17.57 0 002.117 12c0-4.963 3.64-9.743 9.438-10.007a15.75 15.75 0 014.991.527 20.3 20.3 0 015.72 3.08.48.48 0 00.622-.03 12.67 12.67 0 001.787-1.886.48.48 0 00-.072-.81 27.34 27.34 0 00-1.893-1.584.48.48 0 00-.79-.047c-2.733.637-6.484 3.17-9.098 7.168a13.14 13.14 0 00-.07 1.414c0 .37.198.792.472 1.01.273.22.67.393 1.062.393.272 0 .67-.05.893-.223.348-.265 1.794-1.32 3.204-3.692 1.435-2.403 1.416-2.448 1.416-2.503v-.062c0-.448-.197-.96-.472-1.237-.272-.272-.695-.369-1.13-.223-.434.149-1.573.965-2.572 2.897-.756 1.457-1.33 2.872-1.378 3.02-.047.149-.079.347-.079.52v.569l.03.118c0 .123.02.247.05.372.074.297.695 1.165 1.585 2.277.749.93 1.293 1.64 1.416 1.76.123.124.247.198.42.198.149 0 .297-.025.42-.074z"/></svg>
              WhatsApp : +225 XX XX XX XX
            </a>
            <a href="mailto:contact@dermato.ci" className="support-link">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
              contact@dermato.ci
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}