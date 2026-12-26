import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../data/products'

export default function Cart() {
  const { cart, subtotal, deliveryFee, total, updateQuantity, removeFromCart, clearCart, itemCount } = useCart()

  if (cart.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="cart-empty-page">
            <svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <h1>Votre panier est vide</h1>
            <p>Ajoutez des soins formulés par un dermatologue pour commencer votre routine.</p>
            <Link to="/catalog" className="btn btn-primary btn-lg">Découvrir nos soins</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="container">
        <h1>Votre panier ({itemCount} article{itemCount > 1 ? 's' : ''})</h1>

        <div className="cart-layout">
          <div className="cart-items-section">
            <ul className="cart-items-list" role="list" aria-label="Articles du panier">
              {cart.map(item => (
                <li key={item.id} className="cart-item-detail">
                  <img src={item.image} alt="" className="cart-item-img" loading="lazy" width="80" height="80" />
                  <div className="cart-item-details">
                    <Link to={`/product/${item.id}`} className="cart-item-name">{item.name}</Link>
                    <p className="cart-item-volume">{item.volume}</p>
                    <p className="cart-item-unit-price">{formatPrice(item.price)} / unité</p>
                  </div>
                  <div className="cart-item-qty">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label={`Diminuer quantité de ${item.name}`}
                      disabled={item.quantity <= 1}
                    >−</button>
                    <span aria-live="polite">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      aria-label={`Augmenter quantité de ${item.name}`}
                    >+</button>
                  </div>
                  <div className="cart-item-line-price">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                  <button
                    className="cart-item-remove"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Retirer ${item.name} du panier`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>

            <div className="cart-actions">
              <button
                className="btn btn-ghost"
                onClick={clearCart}
              >
                Vider le panier
              </button>
              <Link to="/catalog" className="btn btn-outline">
                Continuer mes achats
              </Link>
            </div>
          </div>

          <aside className="cart-summary-section" aria-labelledby="summary-title">
            <h2 id="summary-title">Résumé de la commande</h2>
            <div className="cart-summary-card">
              <div className="summary-rows">
                <div className="summary-row">
                  <span>Sous-total ({itemCount} article{itemCount > 1 ? 's' : ''})</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>Livraison</span>
                  <span>
                    {deliveryFee === 0 ? (
                      <span className="free-delivery">Offerte ✓</span>
                    ) : (
                      <>
                        {formatPrice(deliveryFee)}
                        <span className="delivery-note"> (Abidjan 24-48h)</span>
                      </>
                    )}
                  </span>
                </div>
                {subtotal > 0 && subtotal < 50000 && (
                  <div className="free-shipping-progress">
                    <p className="progress-text">
                      Ajoutez <strong>{formatPrice(50000 - subtotal)}</strong> pour la livraison offerte
                    </p>
                    <div className="progress-bar" role="progressbar" aria-valuenow={Math.round((subtotal / 50000) * 100)} aria-valuemin="0" aria-valuemax="100" aria-label="Progression vers livraison offerte">
                      <div className="progress-fill" style={{ width: `${Math.min(100, (subtotal / 50000) * 100)}%` }} />
                    </div>
                  </div>
                )}
                <div className="summary-row total">
                  <span>Total à payer</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <div className="summary-trust">
                <div className="trust-row">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <span>Satisfait ou remboursé 14 jours</span>
                </div>
                <div className="trust-row">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="M6 8h12" />
                    <path d="M10 12h8" />
                    <path d="M10 16h4" />
                  </svg>
                  <span>Paiement sécurisé CinetPay</span>
                </div>
                <div className="trust-row">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>Conseil dermatologue inclus</span>
                </div>
              </div>

              <Link to="/checkout" className="btn btn-primary btn-block btn-lg">
                Passer la commande — {formatPrice(total)}
              </Link>

              <p className="checkout-note">
                Vous serez redirigé vers CinetPay pour le paiement Mobile Money / Carte.
                <br />Option « Paiement à la livraison » disponible à l'étape suivante.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}