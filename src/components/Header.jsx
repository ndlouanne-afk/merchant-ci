import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../data/products'

export default function Header() {
  const location = useLocation()
  const { itemCount, isCartOpen, setIsCartOpen, total } = useCart()

  const navLinks = [
    { path: '/', label: 'Accueil' },
    { path: '/catalog', label: 'Nos Soins' },
    { path: '/stock', label: 'Gestion Stock' },
    { path: '/catalog?category=nettoyant', label: 'Nettoyants' },
    { path: '/catalog?category=soin-corps', label: 'Corps' },
  ]

  return (
    <header className="header" role="banner">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="Dr. Dermato - Accueil">
          <span className="logo-icon" aria-hidden="true">🩺</span>
          <span className="logo-text">
            <strong>Dr. Dermato</strong>
            <span className="logo-sub">Soins Experts CI</span>
          </span>
        </Link>

        <nav className="nav-main" aria-label="Navigation principale">
          <ul className="nav-list">
            {navLinks.map(link => (
              <li key={link.path}>
                <Link
                  to={link.path}
                  className={`nav-link ${location.pathname === link.path.split('?')[0] ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <a
            href="https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20j%27aimerais%20des%20conseils%20pour%20ma%20routine."
            className="btn-whatsapp"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Conseil WhatsApp"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
            </svg>
            <span className="btn-text">Conseil</span>
          </a>

          <button
            className="cart-toggle"
            onClick={() => setIsCartOpen(!isCartOpen)}
            aria-label={`Panier${itemCount > 0 ? `, ${itemCount} article${itemCount > 1 ? 's' : ''}` : ' vide'}`}
            aria-expanded={isCartOpen}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {itemCount > 0 && (
              <span className="cart-badge" aria-label={`${itemCount} article${itemCount > 1 ? 's' : ''}`}>{itemCount}</span>
            )}
          </button>
        </div>
      </div>

      {isCartOpen && (
        <div className="cart-sidebar" role="dialog" aria-label="Panier">
          <div className="cart-sidebar-inner">
            <div className="cart-header">
              <h2>Votre panier</h2>
              <button
                className="cart-close"
                onClick={() => setIsCartOpen(false)}
                aria-label="Fermer le panier"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <CartSummary />
          </div>
          <div className="cart-overlay" onClick={() => setIsCartOpen(false)} aria-hidden="true" />
        </div>
      )}
    </header>
  )
}

function CartSummary() {
  const { cart, subtotal, deliveryFee, total, updateQuantity, removeFromCart, clearCart, itemCount } = useCart()
  const { formatPrice } = require('../data/products')

  if (cart.length === 0) {
    return (
      <div className="cart-empty">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
        <p>Votre panier est vide</p>
        <a href="/catalog" className="btn btn-primary" onClick={() => setIsCartOpen(false)}>Découvrir nos soins</a>
      </div>
    )
  }

  return (
    <div className="cart-content">
      <ul className="cart-items" role="list" aria-label="Articles du panier">
        {cart.map(item => (
          <li key={item.id} className="cart-item">
            <img src={item.image} alt="" className="cart-item-img" loading="lazy" />
            <div className="cart-item-info">
              <h4>{item.name}</h4>
              <p className="cart-item-price">{formatPrice(item.price)}</p>
              <div className="cart-item-qty">
                <button
                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  aria-label={`Diminuer quantité de ${item.name}`}
                >−</button>
                <span aria-live="polite">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  aria-label={`Augmenter quantité de ${item.name}`}
                >+</button>
              </div>
            </div>
            <button
              className="cart-item-remove"
              onClick={() => removeFromCart(item.id)}
              aria-label={`Retirer ${item.name} du panier`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <div className="cart-summary">
        <div className="summary-row">
          <span>Sous-total ({itemCount} article{itemCount > 1 ? 's' : ''})</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="summary-row">
          <span>Livraison</span>
          <span>{deliveryFee === 0 ? 'Offerte' : formatPrice(deliveryFee)}</span>
        </div>
        {subtotal > 0 && subtotal < 50000 && (
          <p className="free-shipping-hint">
            Ajoutez {formatPrice(50000 - subtotal)} pour la livraison offerte
          </p>
        )}
        <div className="summary-row total">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <a href="/checkout" className="btn btn-primary btn-block" onClick={() => setIsCartOpen(false)}>
          Commander
        </a>
        <button
          className="btn btn-ghost btn-block"
          onClick={clearCart}
          disabled={cart.length === 0}
        >
          Vider le panier
        </button>
      </div>
    </div>
  )
}