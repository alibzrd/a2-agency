import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Mail, CheckCircle2, CalendarCheck } from 'lucide-react'
import { whatsappLink, mailtoLink, WEB3FORMS_KEY, BOOKING_URL } from '../contact'

// Offre d'appel : « Audit gratuit de votre Instagram en 15 min » (lien #audit depuis le haut de page)
export const AUDIT_NEED = 'Audit Instagram gratuit (15 min)'
const DEFAULT_NEED = 'Contenus & réseaux'
const needs = [AUDIT_NEED, 'Contenus & réseaux', 'Identité & branding', 'Affiches & flyers', 'Site web', 'Plusieurs besoins', 'Autre']
// Lien « /?besoin=site#contact » depuis les pages services : le besoin est déjà choisi
const NEED_PARAM = { audit: AUDIT_NEED, reseaux: 'Contenus & réseaux', branding: 'Identité & branding', affiches: 'Affiches & flyers', site: 'Site web' }
// Exemple affiché dans « Votre projet » selon le besoin choisi, pour aider à se lancer
const EXAMPLES = {
  [AUDIT_NEED]: 'Ex. : @moncompte. Je publie peu et je ne sais pas quoi poster.',
  'Contenus & réseaux': 'Ex. : je tiens un restaurant et je voudrais un Instagram régulier et plus pro.',
  'Identité & branding': 'Ex. : je lance ma marque et j’ai besoin d’un logo et de couleurs.',
  'Affiches & flyers': 'Ex. : une affiche et des flyers pour un événement le mois prochain.',
  'Site web': 'Ex. : un site vitrine pour présenter mon activité et recevoir des demandes.',
  'Plusieurs besoins': 'Ex. : un logo, puis un site et des posts Instagram.',
  Autre: 'Dites-nous en quelques mots ce que vous avez en tête.',
}
const DRAFT_KEY = 'a2-contact-brouillon'
// « Comment nous avez-vous connus ? » : pour savoir d'où viennent les demandes (point mensuel)
const origins = ['Recherche Google', 'Annonce Google', 'Instagram', 'LinkedIn', 'Malt', 'Bouche-à-oreille', 'Autre']
const channels = [
  { id: 'whatsapp', label: 'WhatsApp', Icon: MessageCircle },
  { id: 'email', label: 'Email', Icon: Mail },
]

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', need: DEFAULT_NEED, origin: '', message: '', botcheck: false })
  const [channel, setChannel] = useState('whatsapp')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error | opened (WhatsApp ouvert)
  const current = channels.find(c => c.id === channel)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const formRef = useRef(null)

  // Besoin présélectionné depuis une page service, sinon brouillon gardé d'une visite précédente
  const ready = useRef(false)
  useEffect(() => {
    let draft = null
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null') } catch { /* stockage indisponible */ }
    const fromUrl = NEED_PARAM[new URLSearchParams(window.location.search).get('besoin')]
    if (draft || fromUrl) {
      setForm(f => ({
        ...f,
        ...(draft ? { name: draft.name || '', origin: draft.origin || '', message: draft.message || '', need: draft.need || f.need } : {}),
        ...(fromUrl ? { need: fromUrl } : {}),
      }))
    }
    ready.current = true
  }, [])
  // On garde le brouillon pendant la saisie : rien n'est perdu si le visiteur quitte la page et revient
  useEffect(() => {
    if (!ready.current) return
    try {
      if (form.name || form.message) localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: form.name, need: form.need, origin: form.origin, message: form.message }))
      else localStorage.removeItem(DRAFT_KEY)
    } catch { /* stockage indisponible */ }
  }, [form.name, form.need, form.origin, form.message])

  // Lien #audit : on choisit « Audit Instagram gratuit » et on prépare le début du message
  useEffect(() => {
    const pickAudit = () => {
      if (window.location.hash !== '#audit') return
      setForm(f => ({ ...f, need: AUDIT_NEED, message: f.message || 'Mon compte Instagram : @' }))
    }
    pickAudit()
    window.addEventListener('hashchange', pickAudit)
    return () => window.removeEventListener('hashchange', pickAudit)
  }, [])

  // WhatsApp : ouvre la conversation avec le message prêt. Email : envoi direct via Web3Forms
  // (ou, si la clé n'est pas encore renseignée, ouverture de la messagerie du visiteur).
  const handleSubmit = async (e) => {
    e.preventDefault()
    const name = form.name.trim()
    const text =
      `Bonjour A² Agency, je m'appelle ${name}.\n` +
      `Mon besoin : ${form.need}.\n` +
      (form.origin ? `Je vous ai connus par : ${form.origin}.\n` : '') + '\n' +
      form.message.trim()
    if (channel === 'whatsapp') {
      window.a2Track?.('generate_lead', { method: 'whatsapp', placement: 'formulaire', besoin: form.need })
      // Certains navigateurs mobiles bloquent les nouveaux onglets : on ouvre alors WhatsApp dans la page
      const w = window.open(whatsappLink(text), '_blank', 'noopener,noreferrer')
      if (!w) window.location.href = whatsappLink(text)
      setStatus('opened')
      try { localStorage.removeItem(DRAFT_KEY) } catch { /* stockage indisponible */ }
      return
    }
    if (!WEB3FORMS_KEY) {
      window.location.href = mailtoLink(`Projet : ${form.need} (${name})`, text)
      return
    }
    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Nouveau projet : ${form.need} (${name})`,
          from_name: 'Site A² Agency',
          name,
          email: form.email.trim(),
          besoin: form.need,
          connu_par: form.origin || 'Non précisé',
          message: form.message.trim(),
          botcheck: form.botcheck,
        }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.message)
      setStatus('sent')
      window.a2Track?.('generate_lead', { method: 'formulaire', placement: 'formulaire', besoin: form.need })
      try { localStorage.removeItem(DRAFT_KEY) } catch { /* stockage indisponible */ }
      setForm({ name: '', email: '', need: DEFAULT_NEED, origin: '', message: '', botcheck: false })
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contact" className="contact">
      <div className="grid-bg" />
      <div className="wrap">
        <h2 className="h-section grad">Parlons de votre projet.</h2>
        {BOOKING_URL && (
          <div className="actions contact-cta">
            <a className="btn btn-fill btn-wa" href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
              <CalendarCheck size={20} /> Réserver un appel de 30 min
            </a>
          </div>
        )}

        <div className="form-who">
          <img src="/founders/arthur-mini.webp" alt="" width="56" height="56" loading="lazy" />
          <p><b>C'est Arthur qui vous répond</b>, sous 24&nbsp;h. Fondateur d'A² Agency, il suit votre projet du début à la fin.</p>
        </div>

        <form id="audit" className="form-card" onSubmit={handleSubmit} ref={formRef}>
          <p className="form-intro">Ou décrivez votre projet ici : on prépare le message pour vous.</p>
          <div className="channel-pick">
            <span>Recevoir votre message par</span>
            <div className="segmented segmented-sm" role="radiogroup" aria-label="Canal d'envoi">
              {channels.map(c => (
                <button
                  key={c.id} type="button" role="radio" aria-checked={channel === c.id}
                  className={channel === c.id ? 'is-active' : ''} onClick={() => { setChannel(c.id); setStatus('idle') }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="c-name">Nom</label>
              <input id="c-name" type="text" name="name" value={form.name} onChange={handleChange} required autoComplete="name" placeholder="Prénom et nom" />
            </div>
            <div className="field">
              <label htmlFor="c-need">Votre besoin</label>
              <select id="c-need" name="need" value={form.need} onChange={handleChange}>
                {needs.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="c-origin">Comment nous avez-vous connus ?</label>
            <select id="c-origin" name="origin" value={form.origin} onChange={handleChange}>
              <option value="">Choisir (facultatif)</option>
              {origins.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
          {channel === 'email' && (
            <div className="field">
              <label htmlFor="c-email">Votre email (pour qu'on vous réponde)</label>
              <input id="c-email" type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" />
            </div>
          )}
          <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
            checked={form.botcheck} onChange={e => setForm({ ...form, botcheck: e.target.checked })} />
          <div className="field">
            <label htmlFor="c-msg">Votre projet</label>
            <textarea id="c-msg" name="message" value={form.message} onChange={handleChange} required rows={5} placeholder={EXAMPLES[form.need]} />
          </div>
          {status === 'sent' && channel === 'email' ? (
            <p className="form-success" role="status"><CheckCircle2 size={20} /> Message envoyé ! On vous répond sous 24 h.</p>
          ) : (
            <button type="submit" className="btn btn-fill btn-wa" disabled={status === 'sending'}>
              <current.Icon size={18} /> {channel === 'whatsapp' ? 'Envoyer sur WhatsApp' : status === 'sending' ? 'Envoi en cours…' : 'Envoyer par email'}
            </button>
          )}
          <p className="form-note" role={status === 'error' ? 'alert' : status === 'opened' ? 'status' : undefined}>
            {channel === 'whatsapp'
              ? status === 'opened'
                ? "WhatsApp s'est ouvert avec votre message : il ne reste qu'à appuyer sur envoyer. Rien ne s'est ouvert ? Choisissez « Email » plus haut."
                : "WhatsApp s'ouvre avec votre message pré-rempli. Il ne reste qu'à appuyer sur envoyer."
              : status === 'error'
                ? "L'envoi n'a pas fonctionné. Réessayez dans un instant ou écrivez-nous sur WhatsApp."
                : WEB3FORMS_KEY
                  ? 'Votre message nous est envoyé directement, sans quitter le site.'
                  : "Votre messagerie s'ouvre avec le message pré-rempli. Il ne reste qu'à l'envoyer."}
          </p>
          <p className="form-legal">Vos informations servent uniquement à répondre à votre demande. <a href="#confidentialite">Politique de confidentialité</a></p>
        </form>
      </div>
    </section>
  )
}
