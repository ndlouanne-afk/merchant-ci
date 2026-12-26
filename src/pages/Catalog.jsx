import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { products, categories, formatPrice } from '../data/products'
import ProductCard from '../components/ProductCard'

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all')
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'featured')

  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (selectedCategory !== 'all') {
      result = result.filter(p => p.category === selectedCategory)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.tags.some(tag => tag.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
      )
    }

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        result.sort((a, b) => b.price - a.price)
        break
      case 'rating':
        result.sort((a, b) => b.rating - a.rating)
        break
      case 'newest':
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
        break
      case 'featured':
      default:
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
        break
    }

    return result
  }, [selectedCategory, searchQuery, sortBy])

  const handleCategoryChange = (category) => {
    setSelectedCategory(category)
    const params = new URLSearchParams(searchParams)
    if (category === 'all') {
      params.delete('category')
    } else {
      params.set('category', category)
    }
    setSearchParams(params)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams(searchParams)
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim())
    } else {
      params.delete('q')
    }
    setSearchParams(params)
  }

  const handleSortChange = (e) => {
    const value = e.target.value
    setSortBy(value)
    const params = new URLSearchParams(searchParams)
    if (value === 'featured') {
      params.delete('sort')
    } else {
      params.set('sort', value)
    }
    setSearchParams(params)
  }

  const currentCategory = categories.find(c => c.id === selectedCategory)

  return (
    <div className="catalog">
      <section className="catalog-header">
        <div className="container">
          <h1>
            {currentCategory ? `${currentCategory.icon} ${currentCategory.name}` : 'Tous nos soins'}
            {searchQuery && <span className="search-highlight"> — « {searchQuery} »</span>}
          </h1>
          <p className="catalog-subtitle">
            {filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''} trouvé{filteredProducts.length > 1 ? 's' : ''}
            {selectedCategory !== 'all' && ` dans « ${currentCategory?.name} »`}
          </p>
        </div>
      </section>

      <section className="catalog-toolbar">
        <div className="container toolbar-inner">
          <form onSubmit={handleSearch} className="search-form" role="search">
            <label htmlFor="search" className="visually-hidden">Rechercher un soin</label>
            <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              id="search"
              type="search"
              placeholder="Rechercher (ex: karité, taches, solaire...)"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </form>

          <div className="toolbar-right">
            <div className="category-filter" role="group" aria-label="Filtrer par catégorie">
              <button
                className={`filter-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => handleCategoryChange('all')}
                aria-pressed={selectedCategory === 'all'}
              >
                Tout
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  className={`filter-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => handleCategoryChange(cat.id)}
                  aria-pressed={selectedCategory === cat.id}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>

            <div className="sort-select">
              <label htmlFor="sort" className="visually-hidden">Trier par</label>
              <select id="sort" value={sortBy} onChange={handleSortChange} className="sort-input">
                <option value="featured">Recommandés</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="rating">Mieux notés</option>
                <option value="newest">Nouveautés</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="catalog-products" aria-labelledby="products-title">
        <div className="container">
          {filteredProducts.length === 0 ? (
            <div className="no-results">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="8" y1="8" x2="14" y2="14" />
              </svg>
              <h2 id="products-title">Aucun soin ne correspond</h2>
              <p>Essayez d'élargir votre recherche ou de changer de catégorie.</p>
              <button className="btn btn-outline" onClick={() => { setSearchQuery(''); handleCategoryChange('all'); }}>Voir tous les soins</button>
            </div>
          ) : (
            <>
              <div className="products-grid" role="list" aria-label="Liste des soins">
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="catalog-cta">
        <div className="container">
          <div className="cta-card">
            <h2>Vous ne trouvez pas votre soin ?</h2>
            <p>Chaque peau est unique. Décrivez-nous votre type de peau et vos préoccupations sur WhatsApp — le Dr. vous oriente vers la routine adaptée.</p>
            <a href="https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato%2C%20conseillez-moi%20une%20routine%20adapt%C3%A9e." className="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
              </svg>
              Demander un conseil
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}