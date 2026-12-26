import { Link } from 'react-router-dom'
import { formatPrice } from '../data/products'
import { useCart } from '../context/CartContext'

export default function ProductCard({ product, variant = 'default' }) {
  const { addToCart } = useCart()

  const handleAddClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product)
  }

  const badgeMap = {
    featured: { label: '⭐ Favori dermato', className: 'badge-featured' },
    new: { label: '🆕 Nouveau', className: 'badge-new' },
    promo: { label: '🔥 Promo', className: 'badge-promo' },
    rupture: { label: '⛔ Rupture', className: 'badge-rupture' }
  }

  const badge = product.featured ? badgeMap.featured :
                !product.inStock ? badgeMap.rupture :
                product.originalPrice ? badgeMap.promo : null

  return (
    <article className={`product-card ${variant}`}>
      <Link to={`/product/${product.id}`} className="product-card-link" aria-label={product.name}>
        <div className="product-image-wrapper">
          <img
            src={product.image}
            alt=""
            className="product-image"
            loading="lazy"
            width="300"
            height="300"
          />
          {badge && (
            <span className={`product-badge ${badge.className}`}>{badge.label}</span>
          )}
          {!product.inStock && (
            <div className="product-out-of-stock" aria-label="Rupture de stock">
              <span>Rupture</span>
            </div>
          )}
        </div>

        <div className="product-info">
          <p className="product-category">{product.category}</p>
          <h3 className="product-name">{product.name}</h3>
          <p className="product-short-desc">{product.shortDesc}</p>

          <div className="product-meta">
            <div className="product-rating" aria-label={`Note ${product.rating}/5 sur ${product.reviews} avis`}>
              <span className="stars" aria-hidden="true">{'★'.repeat(Math.floor(product.rating))}{'☆'.repeat(5 - Math.floor(product.rating))}</span>
              <span className="rating-value">{product.rating}</span>
              <span className="rating-count">({product.reviews})</span>
            </div>
            <span className="product-volume">{product.volume}</span>
          </div>

          <div className="product-price-row">
            <div className="product-prices">
              <span className="product-price">{formatPrice(product.price)}</span>
              {product.originalPrice && (
                <span className="product-old-price">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
            <button
              className="btn btn-primary btn-add-cart"
              onClick={handleAddClick}
              disabled={!product.inStock}
              aria-label={product.inStock ? `Ajouter ${product.name} au panier` : 'Produit en rupture'}
            >
              {product.inStock ? 'Ajouter' : 'Indisponible'}
            </button>
          </div>
        </div>
      </Link>
    </article>
  )
}