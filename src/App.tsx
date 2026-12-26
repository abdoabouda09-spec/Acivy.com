import { useEffect, useMemo, useState } from 'react'
import { catalogProducts, categoryLabels, DELIVERY_MAD, guides as catalogGuides } from './data'
import type { Category, Guide, Lang, Order, Product, Review } from './types'
import { productImages } from './productImages'

const imgSrc = (src?: string) => src ? (productImages[src] ?? src) : src

const load = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem('acivy-' + key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } }
const save = (key: string, value: unknown) => localStorage.setItem('acivy-' + key, JSON.stringify(value))

export default function App() {
  const [lang, setLang] = useState<Lang>('fr')
  const [view, setView] = useState<'home'|'catalog'|'product'|'checkout'|'admin'|'page'|'guide'>('home')
  const [products, setProducts] = useState<Product[]>(() => load('products-v2-catalogue-reel', catalogProducts))
  const [orders, setOrders] = useState<Order[]>(() => load('orders', []))
  const [reviews, setReviews] = useState<Review[]>(() => load('reviews', []))
  const [guides] = useState<Guide[]>(catalogGuides)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [cat, setCat] = useState<Category | 'all'>('all')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<Product | null>(null)
  const [page, setPage] = useState('livraison')
  const [guide, setGuide] = useState<Guide | null>(null)
  const [form, setForm] = useState({ name:'', phone:'', city:'', address:'', payment:'cod' as 'cod'|'card' })
  const [done, setDone] = useState('')
  const ar = lang === 'ar'
  const t = (fr: string, a: string) => ar ? a : fr

  useEffect(() => { save('products-v2-catalogue-reel', products) }, [products])
  useEffect(() => { save('orders', orders) }, [orders])
  useEffect(() => { save('reviews', reviews) }, [reviews])
  useEffect(() => {
    document.documentElement.lang = ar ? 'ar' : 'fr'
    document.documentElement.dir = ar ? 'rtl' : 'ltr'
    document.title = ar ? 'Acivy Cosmetics — مستحضرات تجميل بالمغرب' : 'Acivy Cosmetics — Cosmétiques pour femmes au Maroc'
    const ld = document.createElement('script'); ld.type = 'application/ld+json'
    ld.textContent = JSON.stringify({ '@context':'https://schema.org', '@type':'Store', name:'Acivy Cosmetics', url:'https://acivy.com', currenciesAccepted:'MAD' })
    document.head.appendChild(ld); return () => { ld.remove() }
  }, [ar])

  const filtered = useMemo(() => products.filter(p =>
    (cat === 'all' || p.category === cat) &&
    (!filter || [p.skinType, p.hairType, p.needFr, p.needAr].join(' ').toLowerCase().includes(filter.toLowerCase()))
  ), [products, cat, filter])
  const cartItems = Object.entries(cart).map(([id, qty]) => ({ p: products.find(x => x.id === id)!, qty })).filter(x => x.p)
  const subtotal = cartItems.reduce((s, x) => s + (x.p.priceMad ?? 0) * x.qty, 0)
  const add = (p: Product) => setCart(c => ({ ...c, [p.id]: (c[p.id] || 0) + 1 }))
  const openProduct = (p: Product) => { setSelected(p); setView('product'); window.scrollTo(0, 0) }

  const submitOrder = () => {
    if (!form.name || !form.phone || !form.city || !form.address || !cartItems.length) { alert(t('Complétez nom, téléphone, ville et adresse.', 'أكملي الاسم والهاتف والمدينة والعنوان.')); return }
    const order: Order = { id: 'AC' + Date.now(), createdAt: new Date().toISOString(), ...form,
      items: cartItems.map(x => ({ productId: x.p.id, name: x.p.nameFr, qty: x.qty, priceMad: x.p.priceMad ?? 0 })),
      deliveryMad: DELIVERY_MAD, totalMad: subtotal + DELIVERY_MAD, status: 'nouvelle' }
    setOrders(o => [order, ...o])
    setProducts(ps => ps.map(p => cart[p.id] && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - cart[p.id]) } : p))
    setCart({}); setDone(order.id); setView('home')
  }

  const priceLabel = (p: Product) => p.priceMad !== null ? p.priceMad + ' MAD' : t('Prix à confirmer','الثمن يحدد قريباً')
  const Card = ({ p }: { p: Product }) => (
    <article className="card">
      <div className="thumb">{p.image ? <img src={imgSrc(p.image)} alt={ar ? p.imageAltAr : p.imageAltFr} loading="lazy" /> : p.emoji}</div>
      <h3>{ar ? p.nameAr : p.nameFr}</h3><p className="muted">{p.size} · {ar ? p.needAr : p.needFr}</p>
      <p className="price">{priceLabel(p)}</p>
      <div className="row"><button onClick={() => openProduct(p)}>{t('Détails','التفاصيل')}</button>
      <button className="primary" disabled={p.priceMad === null || p.stock === 0} onClick={() => add(p)}>{p.priceMad === null ? t('Prix à confirmer','الثمن قريباً') : p.stock === 0 ? t('Rupture','نفد') : t('Acheter','اشتري')}</button></div>
    </article>
  )

  const pages: Record<string, [string, string]> = {
    livraison: ['Livraison et retours', `Frais de livraison : ${DELIVERY_MAD} MAD (à confirmer dans les réglages). Délais et conditions de retour à compléter par la boutique avant lancement.`],
    apropos: ['À propos', 'Acivy Cosmetics — boutique de cosmétiques pour femmes au Maroc. Texte de présentation à compléter.'],
    contact: ['Contact', 'WhatsApp et e-mail à configurer dans l’administration.'],
    confidentialite: ['Politique de confidentialité', 'Les données de commande (nom, téléphone, ville, adresse) servent uniquement au traitement et à la livraison. Texte légal à valider avant lancement.'],
    conditions: ['Conditions de vente', 'Prix en MAD. Paiement à la livraison disponible ; carte bientôt. Conditions complètes à valider avant lancement.'],
  }

  return (
    <div dir={ar ? 'rtl' : 'ltr'}>
      <header>
        <button className="logo" onClick={() => setView('home')}>Acivy <span>Cosmetics</span></button>
        <nav>
          <button onClick={() => { setCat('all'); setView('catalog') }}>{t('Catalogue','المنتجات')}</button>
          {(Object.keys(categoryLabels) as Category[]).map(c => <button key={c} onClick={() => { setCat(c); setView('catalog') }}>{ar ? categoryLabels[c].ar : categoryLabels[c].fr}</button>)}
          <button onClick={() => setView('admin')}>Admin</button>
          <button onClick={() => setLang(ar ? 'fr' : 'ar')}>{ar ? 'Français' : 'العربية'}</button>
          <button className="primary" onClick={() => setView('checkout')}>{t('Commander','اطلبي')} ({cartItems.reduce((s,x)=>s+x.qty,0)})</button>
        </nav>
      </header>

      {done && <p className="ok">{t('Commande reçue','تم استلام الطلب')} : {done} — {t('paiement à la livraison.','الدفع عند الاستلام.')}</p>}

      {view === 'home' && <>
        <section className="hero">
          <h1>{t('Cosmétiques pour femmes au Maroc','مستحضرات تجميل للنساء بالمغرب')}</h1>
          <p>{t('Offre principale à configurer — paiement à la livraison, prix en MAD.','العرض الرئيسي — الدفع عند الاستلام، الأسعار بالدرهم.')}</p>
          <button className="primary big" onClick={() => setView('catalog')}>{t('Commander','اطلبي الآن')}</button>
        </section>
        <h2>{t('Sélection du catalogue — prix affichés','مختارات من الكتالوج — أثمنة معروضة')}</h2>
        <section className="grid">{products.filter(p => p.priceMad !== null).slice(0,8).map(p => <Card key={p.id} p={p} />)}</section>
        <h2>{t('Guides beauté','أدلة الجمال')}</h2>
        <section className="grid">{guides.map(g => <article className="card" key={g.id}><h3>{ar ? g.titleAr : g.titleFr}</h3>
          <button onClick={() => { setGuide(g); setView('guide') }}>{t('Lire','اقرئي')}</button></article>)}</section>
        <h2>{t('Avis clientes','آراء الزبونات')}</h2>
        {reviews.filter(r => r.approved).length === 0
          ? <p className="muted">{t('Aucun avis pour le moment — seuls de vrais avis approuvés seront publiés.','لا توجد آراء بعد — تنشر فقط الآراء الحقيقية المعتمدة.')}</p>
          : reviews.filter(r => r.approved).map(r => <blockquote key={r.id}>{r.text} — {r.author}</blockquote>)}
      </>}

      {view === 'catalog' && <>
        <h1>{cat === 'all' ? t('Catalogue','المنتجات') : (ar ? categoryLabels[cat].ar : categoryLabels[cat].keywordFr)}</h1>
        <div className="row wrap">
          <input placeholder={t('Filtre : type de peau, cheveux, besoin…','فلتر: نوع البشرة، الشعر، الحاجة…')} value={filter} onChange={e => setFilter(e.target.value)} />
          {[...new Set(products.filter(p => cat==='all' || p.category===cat).map(p => p.needFr))].slice(0,10).map(f => <button key={f} onClick={() => setFilter(f)}>{f}</button>)}
          <button onClick={() => setFilter('')}>{t('Tout','الكل')}</button>
        </div>
        <section className="grid">{filtered.map(p => <Card key={p.id} p={p} />)}</section>
        <details><summary>FAQ</summary><p>{t('Paiement à la livraison disponible. Livraison : ' + DELIVERY_MAD + ' MAD.','الدفع عند الاستلام متوفر.')}</p></details>
      </>}

      {view === 'product' && selected && <article className="detail">
        {selected.image ? <img className="detail-img" src={imgSrc(selected.image)} alt={ar ? selected.imageAltAr : selected.imageAltFr} /> : <div className="thumb large">{selected.emoji}</div>}
        <h1>{ar ? selected.nameAr : selected.nameFr}</h1>
        <p className="price">{priceLabel(selected)} · {selected.size} · {selected.stock === null ? t('Stock à confirmer','المخزون يؤكد عند الطلب') : t('Stock','المخزون') + ' ' + selected.stock}</p>
        <p className="muted">{t('Vidéo produit : à ajouter par la boutique.','فيديو المنتج: يضاف من طرف المتجر.')}</p>
        <h3>{t('Bienfaits','الفوائد')}</h3><p>{ar ? selected.benefitsAr : selected.benefitsFr}</p>
        <h3>{t('Ingrédients','المكونات')}</h3><p>{selected.ingredients}</p>
        <h3>{t("Mode d'emploi",'طريقة الاستعمال')}</h3><p>{ar ? selected.usageAr : selected.usageFr}</p>
        <h3>{t('Précautions','احتياطات')}</h3><p>{ar ? selected.precautionsAr : selected.precautionsFr}</p>
        <p>{t('Date de péremption','تاريخ الانتهاء')} : {selected.expiry}</p>
        <button className="primary big" disabled={selected.priceMad === null || selected.stock === 0} onClick={() => { add(selected); setView('checkout') }}>{selected.priceMad === null ? t('Prix à confirmer — demandez sur WhatsApp','الثمن يحدد قريباً — اسألي عبر واتساب') : t('Commander','اطلبي')}</button>
        <h3>{t('Avis clientes','آراء الزبونات')}</h3>
        {reviews.filter(r => r.approved && r.productId === selected.id).length === 0
          ? <p className="muted">{t('Aucun avis vérifié pour ce produit.','لا توجد آراء موثقة لهذا المنتج.')}</p>
          : reviews.filter(r => r.approved && r.productId === selected.id).map(r => <blockquote key={r.id}>{r.text} — {r.author}</blockquote>)}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context':'https://schema.org', '@type':'Product', name:selected.nameFr, offers:selected.priceMad!==null?{ '@type':'Offer', price:selected.priceMad, priceCurrency:'MAD', availability:selected.stock===0?'https://schema.org/OutOfStock':'https://schema.org/InStock' }:undefined }) }} />
      </article>}

      {view === 'guide' && guide && <article className="detail"><h1>{ar ? guide.titleAr : guide.titleFr}</h1><p>{ar ? guide.bodyAr : guide.bodyFr}</p>
        <button className="primary" onClick={() => { setCat(guide.category); setView('catalog') }}>{t('Voir les produits','شاهدي المنتجات')}</button></article>}

      {view === 'checkout' && <section className="detail">
        <h1>{t('Commande en une étape','طلب في خطوة واحدة')}</h1>
        {cartItems.map(x => <p key={x.p.id}>{ar ? x.p.nameAr : x.p.nameFr} × {x.qty} — {(x.p.priceMad ?? 0) * x.qty} MAD</p>)}
        <p>{t('Livraison','التوصيل')} : {DELIVERY_MAD} MAD · <strong>Total : {subtotal + DELIVERY_MAD} MAD</strong></p>
        <label>{t('Nom','الاسم')}<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <label>{t('Téléphone','الهاتف')}<input inputMode="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
        <label>{t('Ville','المدينة')}<input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></label>
        <label>{t('Adresse','العنوان')}<input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></label>
        <label><input type="radio" checked={form.payment === 'cod'} onChange={() => setForm({ ...form, payment: 'cod' })} /> {t('Paiement à la livraison','الدفع عند الاستلام')}</label>
        <label><input type="radio" disabled /> {t('Carte — bientôt','البطاقة — قريباً')}</label>
        <button className="primary big" onClick={submitOrder}>{t('Confirmer la commande','تأكيد الطلب')}</button>
      </section>}

      {view === 'page' && <article className="detail"><h1>{pages[page][0]}</h1><p>{pages[page][1]}</p></article>}

      {view === 'admin' && <section className="detail">
        <h1>Administration</h1>
        <p className="muted">V1 locale (localStorage) : produits, stock, commandes et avis restent sur cet appareil. Brancher une vraie base avant lancement public.</p>
        <h2>Produits et stock</h2>
        {products.map(p => <div className="row wrap" key={p.id}><span>{p.nameFr}</span>
          <label>Prix MAD <input type="number" placeholder="à confirmer" value={p.priceMad ?? ''} onChange={e => setProducts(ps => ps.map(x => x.id === p.id ? { ...x, priceMad: e.target.value === '' ? null : Number(e.target.value) } : x))} /></label>
          <label>Stock <input type="number" placeholder="à confirmer" value={p.stock ?? ''} onChange={e => setProducts(ps => ps.map(x => x.id === p.id ? { ...x, stock: e.target.value === '' ? null : Number(e.target.value) } : x))} /></label>
          <button onClick={() => setProducts(ps => ps.filter(x => x.id !== p.id))}>Supprimer</button></div>)}
        <button onClick={() => setProducts(catalogProducts)}>Réinitialiser le catalogue réel (PDF)</button>
        <h2>Commandes ({orders.length})</h2>
        {orders.map(o => <div className="row wrap" key={o.id}><span>{o.id} · {o.name} · {o.city} · {o.totalMad} MAD</span>
          <select value={o.status} onChange={e => setOrders(os => os.map(x => x.id === o.id ? { ...x, status: e.target.value as Order['status'] } : x))}>
            {['nouvelle','confirmée','expédiée','livrée','annulée'].map(s => <option key={s}>{s}</option>)}</select></div>)}
        <h2>Avis à modérer ({reviews.filter(r => !r.approved).length})</h2>
        {reviews.map(r => <div className="row wrap" key={r.id}><span>{r.author} : {r.text}</span>
          {!r.approved && <button onClick={() => setReviews(rs => rs.map(x => x.id === r.id ? { ...x, approved: true } : x))}>Approuver</button>}</div>)}
        <h2>SEO</h2><p>Slugs FR/AR, meta, hreflang, Schema Product/FAQ sans AggregateRating. Sitemap : <a href="/sitemap.xml">sitemap.xml</a> · <a href="/robots.txt">robots.txt</a>. Search Console / Analytics : à brancher avec vos propres clés.</p>
      </section>}

      <footer>
        {Object.keys(pages).map(k => <button key={k} onClick={() => { setPage(k); setView('page') }}>{pages[k][0]}</button>)}
        <p>Acivy Cosmetics · acivy.com · MAD</p>
      </footer>
      <a className="whatsapp" href="https://wa.me/" target="_blank" rel="noreferrer" aria-label="WhatsApp">WhatsApp</a>
    </div>
  )
}
