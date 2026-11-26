import { whatsappLink, INSTAGRAM_URL, LINKEDIN_URL, MALT_URL } from '../contact'

const cols = [
  { title: 'Expertises', links: [['Réseaux sociaux', '/gestion-reseaux-sociaux/'], ['Logo & identité visuelle', '/creation-logo-identite-visuelle/'], ['Affiches, flyers & enseignes', '/creation-affiches-flyers/'], ['Création de site internet', '/creation-site-internet/'], ['Audit Instagram gratuit', '/audit-instagram-gratuit/']] },
  { title: 'Secteurs', links: [['Restaurants et bars', '/communication-restaurant/'], ['Beauté et barbiers', '/communication-beaute-barbier/'], ['Garages et location de voitures', '/communication-automobile/']] },
  { title: "L'agence", links: [['Agence de communication digitale', '/agence-communication-digitale/'], ['Agence de communication à Vernon', '/agence-communication-vernon/'], ['Études de cas', '/realisations/'], ['Blog', '/blog/'], ['Feed Instagram', '#feed'], ['Notre histoire', '#agence'], ['Questions fréquentes', '#faq']] },
  { title: 'Contact', links: [['WhatsApp', whatsappLink()], ['Email', '#contact'], ['Instagram', INSTAGRAM_URL], ['LinkedIn', LINKEDIN_URL], ['Malt', MALT_URL], ['Demander un devis', '#contact']] },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-cols">
          <div><img src="/logo-mark.png" alt="A² Agency" /></div>
          {cols.map(c => (
            <nav key={c.title} aria-label={c.title}>
              <h4>{c.title}</h4>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} A² Agency · Agence de communication digitale, partout en France.</p>
          <p className="footer-legal"><a href="#mentions-legales">Mentions légales</a><a href="#confidentialite">Politique de confidentialité</a><a href="#cookies" data-cookie-settings>Cookies</a></p>
        </div>
      </div>
    </footer>
  )
}
