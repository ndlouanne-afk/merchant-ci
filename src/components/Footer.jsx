import { Link } from 'react-router-dom'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    'Nos Soins': [
      { label: 'Tous les produits', href: '/catalog' },
      { label: 'Nettoyants', href: '/catalog?category=nettoyant' },
      { label: 'Soins Corps', href: '/catalog?category=soin-corps' },
      { label: 'Soins Ciblés', href: '/catalog?category=soin-cible' },
      { label: 'Protection Solaire', href: '/catalog?category=solaire' },
    ],
    'Aide & Infos': [
      { label: 'Conseil routine (WhatsApp)', href: 'https://wa.me/225XXXXXXXX' },
      { label: 'Livraison & Retours', href: '#livraison' },
      { label: 'Paiement Mobile Money', href: '#paiement' },
      { label: 'FAQ', href: '#faq' },
      { label: 'Contact', href: '#contact' },
    ],
    'Expertise Dermato': [
      { label: 'Notre démarche', href: '#demarche' },
      { label: 'Ingrédients & INCI', href: '#inci' },
      { label: 'Tests & Tolérance', href: '#tests' },
      { label: 'Le Dr. Dermato', href: '#doctor' },
    ],
    'Légal': [
      { label: 'Mentions légales', href: '/mentions-legales' },
      { label: 'CGV', href: '/cgv' },
      { label: 'Données personnelles', href: '/politique-confidentialite' },
      { label: 'Agrément MSHP', href: '#agrement' },
    ]
  }

  const socialLinks = [
    { href: 'https://instagram.com', label: 'Instagram', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    )},
    { href: 'https://tiktok.com', label: 'TikTok', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.545.032c-1.737 0-3.324.497-4.654 1.33-.272.17-.53.348-.778.533-.618.458-1.133 1.01-1.532 1.646-.384.613-.635 1.293-.745 2.017-.026.167-.035.337-.035.507v1.573h-3.372c-2.678 0-4.802 1.636-5.198 3.885-.176.997-.382 1.923-.615 2.767-.248.9-.458 1.778-.595 2.589-.043.254-.025.514.066.73.068.165.155.32.266.455.183.227.54.375.977.352.237-.012.47-.047.696-.1.808-.189 1.583-.733 2.207-1.425.32-.356.565-.757.714-1.182.064-.18.123-.36.182-.54.189-.57.476-1.221.728-2.01.063-.197.13-.39.2-.58.13-.348.305-.664.538-.938.21-.245.436-.456.675-.63.481-.346.993-.637 1.53-.861.578-.243 1.195-.363 1.842-.356.173.002.347.007.518.02.902.07 1.775.32 2.586.723.854.424 1.61 1.04 2.206 1.8.57.732.918 1.638 1.034 2.652.027.228.034.457.034.685v1.328c0 2.866 2.123 5.248 4.934 5.392.842.045 1.678-.127 2.479-.488.677-.304 1.282-.736 1.76-1.25.535-.57.912-1.268 1.107-2.052.05-.212.128-.425.213-.624.213-.485.416-.953.583-1.39.066-.17.148-.334.235-.486.203-.354.385-.726.498-1.088.223-.72.261-1.418.09-2.05-.177-.63-.575-1.17-1.123-1.573-.693-.505-1.53-.79-2.47-.816-.37-.01-.742-.01-1.113-.01-.717 0-1.427.014-2.127.047-.415.019-.826.06-1.22.12-.923.14-1.794.51-2.546 1.107-.739.584-1.354 1.357-1.787 2.265-.427.9-.645 1.844-.645 2.81v1.844c0 1.158.262 2.245.74 3.2.507.994 1.225 1.87 2.11 2.57.888.701 1.96 1.215 3.177 1.37 1.055.133 2.09-.088 3.04-.67.952-.58 1.724-1.376 2.25-2.362.543-1.013.807-2.132.807-3.32V7.097c0-.95-.06-1.886-.174-2.795-.122-.955-.41-1.834-.88-2.586-.47-.75-1.094-1.38-1.86-1.85-.803-.49-1.747-.755-2.81-.78-.723-.016-1.443.01-2.14.066-1.182.094-2.25.42-3.145 1.02-.89.594-1.595 1.417-2.077 2.382-.476.957-.73 1.997-.75 3.06v1.607c0 2.525 1.81 4.65 4.278 4.913.244.026.488.036.73.036h1.634v-3.506c0-1.103.344-2.065.965-2.797.725-.84 1.758-1.33 3.01-1.33.91 0 1.79.292 2.53.84.735.547 1.317 1.27 1.722 2.13.18.38.287.776.31 1.17v4.105c-.525-.132-1.07-.232-1.64-.3-.74-.104-1.52-.16-2.32-.16-2.842 0-5.202 1.853-5.525 4.523-.079.663-.105 1.334-.105 2.003v3.614c0 .61.02 1.21.05 1.8.04.843.15 1.67.33 2.47.16.7.41 1.37.76 2.01.36.65.84 1.25 1.43 1.79.57.52 1.26.92 2.04 1.18.25.08.5.14.75.18.75.13 1.52.13 2.28-.03.696-.14 1.37-.4 2.01-.78.63-.38 1.22-.84 1.75-1.38.5-.52.93-1.1.1.27-1.72.47-.98.78-1.44 1.02-.57.3-1.14.5-1.71.58zm-10.45 1.33c0-1.097.78-1.99 1.745-1.99.57 0 1.097.25 1.485.703.282.322.43.717.43 1.123v1.658c0 .503-.22.945-.59 1.26-.44.383-1.047.58-1.68.58-.887 0-1.59-.34-1.883-.89-.27-.5-.41-1.083-.41-1.68v-1.893zm13.52 5.125c-.47 0-.907-.16-1.298-.47-.39-.31-.643-.687-.75-1.094-.105-.407-.16-.823-.16-1.248 0-.525.107-1.02.32-1.485.213-.465.535-.847.965-1.14.43-.29.96-.44 1.6-.44.487 0 .947.07 1.377.21.427.14.797.35 1.09.62.293.27.49.6.59.97.1.37.15.75.15 1.14 0 .57-.08 1.105-.24 1.59-.16.48-.41.92-.76 1.31-.35.39-.8.71-1.34.94-.54.23-1.15.35-1.84.35zm-.59-3.55c.44 0 .827-.13 1.15-.38.32-.25.5-.57.55-.96.05-.39.07-.8.07-1.22 0-.575-.07-1.08-.2-1.5-.13-.42-.35-.78-.66-1.06-.31-.28-.71-.43-1.2-.43-.41 0-.81.08-1.18.23-.36.15-.67.37-.92.66-.25.29-.41.65-.47 1.08-.05.43-.08.88-.08 1.33 0 .52.05.99.14 1.4.09.41.24.78.47 1.1.22.32.53.58.91.77.38.19.81.28 1.29.28z" />
      </svg>
    )},
    { href: 'https://facebook.com', label: 'Facebook', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-3.328V24c6.115-.904 10.125-5.868 10.125-11.854z"/>
      </svg>
    )},
  ]

  return (
    <footer className="footer" role="contentinfo">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="logo footer-logo" aria-label="Dr. Dermato - Accueil">
              <span className="logo-icon" aria-hidden="true">🩺</span>
              <span className="logo-text">
                <strong>Dr. Dermato</strong>
                <span className="logo-sub">Soins Experts CI</span>
              </span>
            </Link>
            <p className="footer-tagline">
              Formulés par un dermatologue en Côte d'Ivoire.<br />
              Efficacité clinique, tolérance optimale, prix justes.
            </p>
            <div className="footer-trust">
              <span className="trust-badge">✓ Agrément MSHP</span>
              <span className="trust-badge">✓ Testés sous contrôle dermato</span>
              <span className="trust-badge">✓ INCI transparents</span>
            </div>
          </div>

          <nav className="footer-nav" aria-label="Liens rapides">
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title} className="footer-col">
                <h4>{title}</h4>
                <ul>
                  {links.map(link => (
                    <li key={link.href}>
                    {link.href.startsWith('http') || link.href.startsWith('#') ? (
                      <a href={link.href} target={link.href.startsWith('http') ? '_blank' : undefined} rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
                        {link.label}
                      </a>
                    ) : (
                      <Link to={link.href}>{link.label}</Link>
                    )}
                  </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="footer-contact">
            <h4>Contact & Suivi</h4>
            <address className="footer-address">
              <p>📍 Abidjan, Cocody - Riviera 3</p>
              <p>📞 +225 XX XX XX XX</p>
              <p>✉️ contact@dermato.ci</p>
            </address>
            <div className="footer-social">
              {socialLinks.map(social => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label} className="social-link">
                  {social.icon}
                </a>
              ))}
            </div>
            <a href="https://wa.me/225XXXXXXXX?text=Bonjour%20Dr.%20Dermato" className="btn btn-whatsapp btn-block footer-whatsapp">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347-.297-.149-1.005-.463-2.535-1.903zm2.18-7.646c-.613-.613-1.607-.613-2.22 0-.613.613-.613 1.607 0 2.22.613.613 1.607.613 2.22 0 .613-.613.613-1.607 0-2.22-.613-.613-1.607-.613-2.22 0zm-4.86 11.46c-.613.613-1.607.613-2.22 0-.613-.613-.613-1.607 0-2.22.613-.613 1.607-.613 2.22 0 .613.613.613 1.607 0 2.22-.614.614-1.608.614-2.22 0z"/>
              </svg>
              Conseils & Commandes WhatsApp
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-legal">
            <p>&copy; {currentYear} Dr. Dermato. Tous droits réservés.</p>
            <p>Site déclaré ARPCE • TVA CI123456789 • Hébergement Côte d'Ivoire</p>
          </div>
          <div className="footer-payments" aria-label="Moyens de paiement acceptés">
            <span className="payment-label">Paiement :</span>
            <div className="payment-icons">
              <span className="payment-icon" title="Orange Money">🟠 OM</span>
              <span className="payment-icon" title="Moov Money">🟡 MM</span>
              <span className="payment-icon" title="Wave">🟣 Wave</span>
              <span className="payment-icon" title="Visa/Mastercard via CinetPay">💳 Carte</span>
              <span className="payment-icon" title="Paiement à la livraison">🚚 À la livraison</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}