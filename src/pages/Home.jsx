import { Link } from 'react-router-dom'
import { getFeaturedProducts, formatPrice } from '../data/products'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const featuredProducts = getFeaturedProducts()

  const benefits = [
    { icon: '🩺', title: 'Formulé par un dermatologue', desc: 'Expertise clinique ivoirienne, pas de marketing vide' },
    { icon: '🧪', title: 'Tests sous contrôle dermato', desc: 'Tolérance validée sur peaux sensibles, atopiques, phototypes IV-VI' },
    { icon: '📋', title: 'INCI 100 % transparents', desc: 'Chaque ingrédient listé, expliqué, justifié — zero secret' },
    { icon: '🇨🇮', title: 'Fabriqué en Côte d\'Ivoire', desc: 'Labos locaux, emplois locaux, circuit court, frais réduits' },
    { icon: '💳', title: 'Paiement Mobile Money', desc: 'Orange Money, Moov Money, Wave, Carte — simple, sécurisé' },
    { icon: '🚚', title: 'Livraison Abidjan & Intérieur', desc: '24-48h Abidjan, relais pharmacies intérieur, offerte dès 50 000 FCFA' },
  ]

  const heroStats = [
    { value: '500+', label: 'Patients conseillés' },
    { value: '6', label: 'Soins experts' },
    { value: '4.8/5', label: 'Note moyenne' },
    { value: '24h', label: 'Livraison Abidjan' },
  ]

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div className="hero-content">
            <span className="hero-badge">🇨🇮 Formulé par un dermatologue à Abidjan</span>
            <h1 id="hero-title">Soins experts pour votre peau,<br /><span className="highlight">sans compromis.</span></h1>
            <p className="hero-subtitle">
              Nettoyants doux, soins réparateurs, protection solaire minérale —
              développés pour les peaux ivoiriennes, testés sous contrôle dermatologique.
            </p>
            <div className="hero-actions">
              <Link to="/catalog" className="btn btn-primary btn-lg">Découvrir nos soins</Link>
              <a href="https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20conseillez-moi%20ma%20routine." className="btn btn-outline btn-lg" target="_blank" rel="noopener noreferrer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
                </svg>
                Conseil routine WhatsApp
              </a>
            </div>

            <div className="hero-stats" role="list" aria-label="Statistiques clés">
              {heroStats.map((stat, i) => (
                <div key={i} className="stat" role="listitem">
                  <span className="stat-value">{stat.value}</span>
                  <span className="stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-product-showcase">
              {featuredProducts.slice(0, 3).map((product, i) => (
                <div key={product.id} className={`showcase-item showcase-${i + 1}`}>
                  <img src={product.image} alt="" loading="lazy" />
                  <span className="showcase-name">{product.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="benefits" aria-labelledby="benefits-title">
        <div className="container">
          <header className="section-header">
            <h2 id="benefits-title">Pourquoi Dr. Dermato ?</h2>
            <p>La différence dermatologue, simplement.</p>
          </header>
          <ul className="benefits-grid" role="list">
            {benefits.map((benefit, i) => (
              <li key={i} className="benefit-card">
                <span className="benefit-icon" aria-hidden="true">{benefit.icon}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="featured-products" aria-labelledby="featured-title">
        <div className="container">
          <header className="section-header">
            <h2 id="featured-title">Nos soins plébiscités</h2>
            <p>Les favoris de nos patients, formulés pour l'efficacité.</p>
          </header>
          <div className="products-grid" role="list">
            {featuredProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="section-cta">
            <Link to="/catalog" className="btn btn-outline">Voir tous les soins ({featuredProducts.length + 2} produits)</Link>
          </div>
        </div>
      </section>

      <section className="cta-whatsapp" aria-labelledby="cta-title">
        <div className="container">
          <div className="cta-card">
            <h2 id="cta-title">Besoin d'un conseil personnalisé ?</h2>
            <p>Écrivez-nous sur WhatsApp : type de peau, préoccupations, routine actuelle. Le Dr. vous répond sous 2h (jours ouvrés).</p>
            <a href="https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20j%27aimerais%20un%20conseil%20pour%20ma%20routine%20visage." className="btn btn-whatsapp btn-lg" target="_blank" rel="noopener noreferrer">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
              </svg>
              Discuter avec le Dr. sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}