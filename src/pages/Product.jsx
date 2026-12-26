import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProduct, formatPrice } from '../data/products'
import { useCart } from '../context/CartContext'

export default function Product() {
  const { id } = useParams()
  const product = getProduct(id)
  const { addToCart } = useCart()
  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('description')

  if (!product) {
    return (
      <div className="product-not-found">
        <div className="container">
          <h1>Soin introuvable</h1>
          <p>Ce produit n'existe pas ou a été retiré.</p>
          <Link to="/catalog" className="btn btn-primary">Voir tous nos soins</Link>
        </div>
      </div>
    )
  }

  const handleAddToCart = () => {
    if (product.inStock) {
      addToCart(product, quantity)
    }
  }

  const tabs = [
    { id: 'description', label: 'Description', icon: '📋' },
    { id: 'composition', label: 'Composition (INCI)', icon: '🧪' },
    { id: 'utilisation', label: 'Utilisation', icon: '💡' },
    { id: 'indications', label: 'Indications', icon: '🎯' },
  ]

  return (
    <div className="product-page">
      <nav className="breadcrumb container" aria-label="Fil d'Ariane">
        <ol>
          <li><Link to="/">Accueil</Link></li>
          <li><Link to="/catalog">Nos Soins</Link></li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <section className="product-detail container" aria-labelledby="product-name">
        <div className="product-gallery">
          <div className="main-image">
            <img
              src={product.images[selectedImage]}
              alt={product.name}
              className="product-main-img"
            />
          </div>
          {product.images.length > 1 && (
            <div className="thumbnails" role="list" aria-label="Vues du produit">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  className={`thumbnail ${i === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(i)}
                  aria-label={`Vue ${i + 1}`}
                  aria-current={i === selectedImage ? 'true' : 'false'}
                  role="listitem"
                >
                  <img src={img} alt="" />
                </button>
              ))}
            </div>
          )}

          <div className="product-badges">
            {product.featured && <span className="badge badge-featured">⭐ Favori dermato</span>}
            {product.originalPrice && <span className="badge badge-promo">🔥 Promo</span>}
            {!product.inStock && <span className="badge badge-rupture">⛔ Rupture</span>}
            <span className="badge badge-made-ci">🇨🇮 Fabriqué en CI</span>
            <span className="badge badge-dermato">🩺 Testé dermato</span>
          </div>
        </div>

        <div className="product-info-detail">
          <p className="product-category-detail">{product.category}</p>
          <h1 id="product-name">{product.name}</h1>

          <div className="product-rating-detail" aria-label={`Note ${product.rating}/5 sur ${product.reviews} avis`}>
            <span className="stars" aria-hidden="true">{'★'.repeat(Math.floor(product.rating))}{'☆'.repeat(5 - Math.floor(product.rating))}</span>
            <span className="rating-value">{product.rating}</span>
            <span className="rating-count">({product.reviews} avis)</span>
            <a href="#reviews" className="reviews-link">Voir les avis</a>
          </div>

          <p className="product-short-desc-detail">{product.shortDesc}</p>

          <div className="product-price-detail">
            <span className="product-price-main">{formatPrice(product.price)}</span>
            {product.originalPrice && (
              <span className="product-old-price-detail">{formatPrice(product.originalPrice)}</span>
            )}
            <span className="product-volume-detail">/{product.volume}</span>
          </div>

          {product.originalPrice && (
            <p className="product-savings">Économie : {formatPrice(product.originalPrice - product.price)}</p>
          )}

          <div className="product-meta-detail">
            <div className="meta-item">
              <span className="meta-label">Volume</span>
              <span className="meta-value">{product.volume}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Note</span>
              <span className="meta-value">{product.rating}/5 ({product.reviews} avis)</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Disponibilité</span>
              <span className={`meta-value ${product.inStock ? 'in-stock' : 'out-of-stock'}`}>
                {product.inStock ? '✓ En stock' : '✗ Rupture de stock'}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Livraison</span>
              <span className="meta-value">Offerte dès 50 000 FCFA</span>
            </div>
          </div>

          <div className="product-actions">
            <div className="quantity-selector">
              <label htmlFor="quantity" className="visually-hidden">Quantité</label>
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="Diminuer la quantité"
                disabled={quantity <= 1}
              >−</button>
              <input
                id="quantity"
                type="number"
                value={quantity}
                onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max={99}
                className="quantity-input"
                aria-label="Quantité"
              />
              <button
                onClick={() => setQuantity(quantity + 1)}
                aria-label="Augmenter la quantité"
              >+</button>
            </div>
            <button
              className="btn btn-primary btn-lg btn-add-main"
              onClick={handleAddToCart}
              disabled={!product.inStock}
            >
              {product.inStock ? 'Ajouter au panier' : 'Indisponible'}
            </button>
          </div>

          <div className="product-trust">
            <div className="trust-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>Satisfait ou remboursé 14j</span>
            </div>
            <div className="trust-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M6 8h12" />
                <path d="M10 12h8" />
                <path d="M10 16h4" />
              </svg>
              <span>INCI transparent</span>
            </div>
            <div className="trust-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Paiement sécurisé Mobile Money</span>
            </div>
          </div>

          <div className="whatsapp-cta-product">
            <a href={`https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20j%27h%C3%A9site%20sur%20${encodeURIComponent(product.name)}.%20Pouvez-vous%20me%20conseiller%20%3F`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
              </svg>
              Demander conseil au Dr.
            </a>
          </div>
        </div>
      </section>

      <section className="product-tabs container" aria-labelledby="tabs-title">
        <h2 id="tabs-title" className="visually-hidden">Détails du produit</h2>
        <div className="tabs-nav" role="tablist">
          {tabs.map(tab => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon" aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="tabs-panels">
          <div role="tabpanel" id="panel-description" aria-labelledby="tab-description" hidden={activeTab !== 'description'}>
            <div className="tab-content">
              <h3>Description complète</h3>
              <div className="prose" dangerouslySetInnerHTML={{ __html: product.description.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br />') }} />
            </div>
          </div>

          <div role="tabpanel" id="panel-composition" aria-labelledby="tab-composition" hidden={activeTab !== 'composition'}>
            <div className="tab-content">
              <h3>Composition complète (INCI)</h3>
              <p className="inci-notice">Liste INCI officielle — noms normalisés internationaux. Chaque ingrédient a une fonction précise.</p>
              <div className="inci-list">
                {product.inci.split(', ').map((ingredient, i) => (
                  <span key={i} className="inci-ingredient">{ingredient.trim()}</span>
                ))}
              </div>
              <p className="inci-footer">
                <strong>Sans :</strong> parabens, phénoxyéthanol, SLS/SLES, EDTA, filtres chimiques (solaire), parfum allergène, huiles essentielles.
              </p>
            </div>
          </div>

          <div role="tabpanel" id="panel-utilisation" aria-labelledby="tab-utilisation" hidden={activeTab !== 'utilisation'}>
            <div className="tab-content">
              <h3>Mode d'emploi détaillé</h3>
              <div className="usage-steps">
                <div className="usage-step">
                  <span className="step-number">1</span>
                  <div>
                    <h4>Nettoyez</h4>
                    <p>Peau propre et sèche. Utilisez notre <Link to="/product/gel-nettoyant-doux">Gel Nettoyant Doux</Link> ou <Link to="/product/savon-karite-miel">Savon Surgras</Link>.</p>
                  </div>
                </div>
                <div className="usage-step">
                  <span className="step-number">2</span>
                  <div>
                    <h4>Appliquez</h4>
                    <p>{product.description.split('Conseil d\'utilisation :')[1]?.split('.')[0] || 'Appliquez selon les indications.'}.</p>
                  </div>
                </div>
                <div className="usage-step">
                  <span className="step-number">3</span>
                  <div>
                    <h4>Protégez (jour)</h4>
                    <p>Indispensable : <Link to="/product/ecran-solaire-spf50">Écran Solaire SPF50+</Link> chaque matin, renouvelez toutes 2h.</p>
                  </div>
                </div>
              </div>
              <div className="usage-tips">
                <h4>💡 Astuces du Dr.</h4>
                <ul>
                  <li>Testez sur l'avant-bras 48h avant 1ère utilisation visage</li>
                  <li>Introduisez 1 nouveau soin à la fois (semaine d'intervalle)</li>
                  <li>Routine minimaliste : Nettoyer → Traiter → Hydrater → Protéger</li>
                  <li>Conservez à l'abri de la chaleur, refermez bien après usage</li>
                </ul>
              </div>
            </div>
          </div>

          <div role="tabpanel" id="panel-indications" aria-labelledby="tab-indications" hidden={activeTab !== 'indications'}>
            <div className="tab-content">
              <h3>Indications & Contre-indications</h3>
              <div className="indications-grid">
                <div className="indications-col">
                  <h4>✅ Indiqué pour</h4>
                  <ul>
                    {product.description.split('Indications :')[1]?.split('\n')[0]?.split(', ').map((item, i) => (
                      <li key={i}>{item.trim()}</li>
                    )) || <li>Voir description complète</li>}
                  </ul>
                </div>
                <div className="indications-col">
                  <h4>⚠️ Précautions</h4>
                  <ul>
                    <li>Usage externe uniquement</li>
                    <li>Éviter contact yeux (rincer abondamment si contact)</li>
                    <li>Arrêter si irritation persistante > 48h</li>
                    <li>Conserver hors portée des enfants</li>
                    <li>Ne pas utiliser sur peau lésée/infectée sans avis médical</li>
                  </ul>
                </div>
              </div>
              <div className="phototype-notice">
                <h4>🎨 Testé sur phototypes ivoiriens (IV-VI)</h4>
                <p>Nos formules sont validées sur peaux noires/métissées : pas de film blanc (solaire), pas de rebond pigmentaire, tolérance optimale.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="reviews" className="product-reviews container" aria-labelledby="reviews-title">
        <h2 id="reviews-title">Avis patients</h2>
        <div className="reviews-summary">
          <div className="reviews-score">
            <span className="score-value">{product.rating}</span>
            <span className="score-stars" aria-hidden="true">{'★'.repeat(Math.floor(product.rating))}{'☆'.repeat(5 - Math.floor(product.rating))}</span>
            <span className="score-count">sur 5 • {product.reviews} avis</span>
          </div>
          <div className="reviews-bars">
            {[5,4,3,2,1].map(star => (
              <div key={star} className="review-bar">
                <span className="bar-label">{star}★</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.max(5, 100 - (5-star)*20)}%` }} />
                </div>
                <span className="bar-percent">{Math.max(5, 100 - (5-star)*20)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="reviews-list">
          {[
            { author: 'Aminata K.', location: 'Abidjan - Cocody', date: '12/01/2025', rating: 5, text: 'Enfin un solaire qui ne laisse pas de film blanc sur ma peau ! Le Dr. m\'a conseillé le SPF50 minéral, je le mets tous les matins. Ma peau est protégée, pas grasse, et mes taches ne s\'aggravent plus.' },
            { author: 'Koffi Y.', location: 'Bouaké', date: '08/01/2025', rating: 5, text: 'Le savon karité-miel a sauvé la peau de mon bébé (eczéma atopique). Plus de démangeaisons, peau douce. Livraison en 2 jours via relais pharmacie. Merci Docteur !' },
            { author: 'Fatou M.', location: 'Abidjan - Yopougon', date: '03/01/2025', rating: 4, text: 'Sérum niacinamide efficace sur mes marques d\'acné. J\'ai vu la différence au bout de 6 semaines. Juste le flacon pompe parfois capricieux.' },
            { author: 'Jean-Luc D.', location: 'Daloa', date: '28/12/2024', rating: 5, text: 'Crème corps karité vitamine E = meilleure crème que j\'ai testée. Mes jambes de crocodile sont réparées en 2 semaines. Odeur discrète, pénètre vite. Je recommande.' },
          ].map((review, i) => (
            <article key={i} className="review-card">
              <div className="review-header">
                <div className="review-author">
                  <strong>{review.author}</strong>
                  <span className="review-location">{review.location}</span>
                </div>
                <div className="review-meta">
                  <span className="review-date">{review.date}</span>
                  <span className="review-rating" aria-label={`${review.rating}/5`}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</span>
                </div>
              </div>
              <p className="review-text">{review.text}</p>
            </article>
          ))}
        </div>

        <div className="reviews-cta">
          <p>Vous avez testé ce soin ? Votre avis aide d'autres patients.</p>
          <a href={`https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20je%20laisse%20mon%20avis%20sur%20${encodeURIComponent(product.name)}`} className="btn btn-outline" target="_blank" rel="noopener noreferrer">
            Laisser un avis (WhatsApp)
          </a>
        </div>
      </section>

      <section className="related-products container" aria-labelledby="related-title">
        <h2 id="related-title">Soins complémentaires</h2>
        <div className="products-grid" role="list">
          {product.category === 'nettoyant' && [
            'creme-corps-karite-vitamine-e',
            'ecran-solaire-spf50',
            'baume-levres-karite-miel'
          ].map(id => {
            const p = getProduct(id)
            return p ? <ProductCard key={p.id} product={p} /> : null
          })}
          {product.category === 'soin-corps' && [
            'savon-karite-miel',
            'ecran-solaire-spf50',
            'baume-levres-karite-miel'
          ].map(id => {
            const p = getProduct(id)
            return p ? <ProductCard key={p.id} product={p} /> : null
          })}
          {product.category === 'soin-cible' && [
            'savon-karite-miel',
            'creme-corps-karite-vitamine-e',
            'ecran-solaire-spf50'
          ].map(id => {
            const p = getProduct(id)
            return p ? <ProductCard key={p.id} product={p} /> : null
          })}
          {product.category === 'solaire' && [
            'savon-karite-miel',
            'creme-corps-karite-vitamine-e',
            'serum-anti-taches-niacinamide'
          ].map(id => {
            const p = getProduct(id)
            return p ? <ProductCard key={p.id} product={p} /> : null
          })}
        </div>
      </section>
    </div>
  )
}