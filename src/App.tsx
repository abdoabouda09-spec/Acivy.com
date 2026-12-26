import { useEffect, useMemo, useState } from 'react'
import { catalogProducts, categoryLabels, DELIVERY_MAD, guides as catalogGuides } from './data'
import type { Category, Guide, Lang, Order, Product, Review } from './types'
import { productImages } from './productImages'

const imgSrc = (src?: string) => src ? (productImages[src] ?? src) : src

const load = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem('acivy-' + key); return v ? JSON.parse(v) as T : fallback } catch { return fallback } }
const save = (key: string, value: unknown) => localStorage.setItem('acivy-' + key, JSON.stringify(value))

type View = 'home' | 'catalog' | 'product' | 'checkout' | 'admin' | 'page' | 'guide'

/* ---- Routes réelles par produit (SEO) ----
   FR : /produit/<slugFr>        AR : /ar/produit/<slugAr>
   Accueil / catalogue / catégories / commande / guides ont aussi leur URL,
   pour que partage, refresh et boutons retour/avant du navigateur marchent. */
const productPath = (p: Product, lang: Lang) => lang === 'ar' ? `/ar/produit/${p.slugAr}` : `/produit/${p.slugFr}`
const homePath = (lang: Lang) => lang === 'ar' ? '/ar/' : '/'
const catalogPath = (lang: Lang, cat: Category | 'all') =>
  cat === 'all' ? (lang === 'ar' ? '/ar/catalogue' : '/catalogue')
    : (lang === 'ar' ? `/ar/categorie/${cat}` : `/categorie/${cat}`)
const checkoutPath = (lang: Lang) => lang === 'ar' ? '/ar/commande' : '/commande'

interface Route { lang: Lang; view: View; cat: Category | 'all'; slug: string; page: string }
function parseRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  let lang: Lang = 'fr'
  if (parts[0] === 'ar') { lang = 'ar'; parts.shift() }
  const base: Route = { lang, view: 'home', cat: 'all', slug: '', page: 'livraison' }
  if (!parts.length) return base
  if (parts[0] === 'produit' && parts[1]) return { ...base, view: 'product', slug: parts[1] }
  if (parts[0] === 'catalogue') return { ...base, view: 'catalog' }
  if (parts[0] === 'categorie' && parts[1] in categoryLabels) return { ...base, view: 'catalog', cat: parts[1] as Category }
  if (parts[0] === 'commande') return { ...base, view: 'checkout' }
  if (parts[0] === 'admin') return { ...base, view: 'admin' }
  if (parts[0] === 'guide' && parts[1]) return { ...base, view: 'guide', slug: parts[1] }
  if (['livraison', 'apropos', 'contact', 'confidentialite', 'conditions'].includes(parts[0]))
    return { ...base, view: 'page', page: parts[0] }
  return base
}

/* ---- SEO par page : title, meta, canonical, hreflang, OG, JSON-LD ---- */
const SITE = 'https://acivy.com'
function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', content)
}
function upsertLink(rel: string, href: string, hreflang?: string) {
  const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`
  let el = document.head.querySelector<HTMLLinkElement>(sel)
  if (!el) { el = document.createElement('link'); el.rel = rel; if (hreflang) el.hreflang = hreflang; document.head.appendChild(el) }
  el.href = href
}

export default function App() {
  const initial = parseRoute(window.location.pathname)
  const [lang, setLang] = useState<Lang>(initial.lang)
  const [view, setView] = useState<View>(initial.view)
  const [products, setProducts] = useState<Product[]>(() => load('products-v2-catalogue-reel', catalogProducts))
  const [orders, setOrders] = useState<Order[]>(() => load('orders', []))
  const [reviews, setReviews] = useState<Review[]>(() => load('reviews', []))
  const [guides] = useState<Guide[]>(catalogGuides)
  const [cart, setCart] = useState<Record<string, number>>({})
  const [cat, setCat] = useState<Category | 'all'>(initial.cat)
  const [filter, setFilter] = useState('')
  const [routeSlug, setRouteSlug] = useState(initial.slug)
  const [page, setPage] = useState(initial.page)
  const [form, setForm] = useState({ name:'', phone:'', city:'', address:'', payment:'cod' as 'cod'|'card' })
  const [done, setDone] = useState('')
  const ar = lang === 'ar'
  const t = (fr: string, a: string) => ar ? a : fr

  const selected = view === 'product'
    ? products.find(p => p.slugFr === routeSlug || p.slugAr === routeSlug) ?? null
    : null
  const guide = view === 'guide' ? guides.find(g => g.slug === routeSlug) ?? null : null

  const applyRoute = (pathname: string) => {
    const r = parseRoute(pathname)
    setLang(r.lang); setView(r.view); setCat(r.cat); setRouteSlug(r.slug); setPage(r.page)
  }
  const navigate = (path: string) => {
    if (path !== window.location.pathname) window.history.pushState(null, '', path)
    applyRoute(path); window.scrollTo(0, 0)
  }
  useEffect(() => {
    const onPop = () => { applyRoute(window.location.pathname); window.scrollTo(0, 0) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const openProduct = (p: Product) => navigate(productPath(p, lang))
  const toggleLang = () => {
    const next: Lang = ar ? 'fr' : 'ar'
    if (view === 'product' && selected) navigate(productPath(selected, next))
    else if (view === 'catalog') navigate(catalogPath(next, cat))
    else if (view === 'checkout') navigate(checkoutPath(next))
    else if (view === 'guide' && guide) navigate((next === 'ar' ? '/ar/guide/' : '/guide/') + guide.slug)
    else if (view === 'page') navigate((next === 'ar' ? '/ar/' : '/') + page)
    else navigate(homePath(next))
  }

  useEffect(() => { save('products-v2-catalogue-reel', products) }, [products])
  useEffect(() => { save('orders', orders) }, [orders])
  useEffect(() => { save('reviews', reviews) }, [reviews])

  useEffect(() => {
    document.documentElement.lang = ar ? 'ar' : 'fr'
    document.documentElement.dir = ar ? 'rtl' : 'ltr'
    let title = ar ? 'Acivy Cosmetics — مستحضرات تجميل بالمغرب' : 'Acivy Cosmetics — Cosmétiques pour femmes au Maroc'
    let description = ar
      ? 'Acivy Cosmetics: العناية بالوجه والشعر والجسم والمكياج للنساء بالمغرب. الدفع عند الاستلام، الأسعار بالدرهم.'
      : 'Acivy Cosmetics : soins visage, cheveux, corps et maquillage pour femmes au Maroc. Paiement à la livraison, prix en MAD.'
    let frPath = '/'; let arPath = '/ar/'
    let jsonLd: unknown = { '@context':'https://schema.org', '@type':'Store', name:'Acivy Cosmetics', url:SITE, currenciesAccepted:'MAD' }

    if (view === 'product' && selected) {
      const name = ar ? selected.nameAr : selected.nameFr
      const price = selected.priceMad !== null ? `${selected.priceMad} MAD` : t('prix à confirmer', 'الثمن يؤكد عند الطلب')
      title = `${name} ${selected.size} — ${price} | Acivy Cosmetics Maroc`
      description = ar
        ? `${name} ${selected.size} بـ ${price} بالمغرب. ${selected.benefitsAr} الدفع عند الاستلام عند Acivy Cosmetics.`
        : `${name} ${selected.size} à ${price} au Maroc. ${selected.benefitsFr} Paiement à la livraison chez Acivy Cosmetics.`
      frPath = productPath(selected, 'fr'); arPath = productPath(selected, 'ar')
      jsonLd = [
        { '@context':'https://schema.org', '@type':'Product', name, sku:selected.id,
          ...(selected.brand ? { brand:{ '@type':'Brand', name:selected.brand } } : {}),
          description: ar ? selected.benefitsAr : selected.benefitsFr,
          category: categoryLabels[selected.category]?.fr,
          ...(selected.priceMad !== null ? { offers:{ '@type':'Offer', url:SITE + (ar ? arPath : frPath),
            price:selected.priceMad, priceCurrency:'MAD',
            availability: selected.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } } : {}) },
        { '@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement:[
          { '@type':'ListItem', position:1, name: ar ? 'الرئيسية' : 'Accueil', item:SITE + homePath(lang) },
          { '@type':'ListItem', position:2, name: ar ? categoryLabels[selected.category]?.ar : categoryLabels[selected.category]?.fr,
            item:SITE + catalogPath(lang, selected.category) },
          { '@type':'ListItem', position:3, name, item:SITE + (ar ? arPath : frPath) } ] },
      ]
    } else if (view === 'catalog') {
      const label = cat === 'all' ? t('Catalogue', 'المنتجات') : (ar ? categoryLabels[cat].ar : categoryLabels[cat].keywordFr)
      title = `${label} | Acivy Cosmetics Maroc`
      frPath = catalogPath('fr', cat); arPath = catalogPath('ar', cat)
    } else if (view === 'guide' && guide) {
      title = `${ar ? guide.titleAr : guide.titleFr} | Acivy Cosmetics`
      frPath = '/guide/' + guide.slug; arPath = '/ar/guide/' + guide.slug
    } else if (view === 'checkout') {
      title = t('Commande | Acivy Cosmetics', 'الطلب | Acivy Cosmetics')
      frPath = checkoutPath('fr'); arPath = checkoutPath('ar')
    } else if (view === 'page') {
      frPath = '/' + page; arPath = '/ar/' + page
    }

    document.title = title
    upsertMeta('name', 'description', description)
    upsertMeta('name', 'robots', view === 'admin' || view === 'checkout' ? 'noindex' : 'index,follow')
    upsertLink('canonical', SITE + (ar ? arPath : frPath))
    upsertLink('alternate', SITE + frPath, 'fr-MA')
    upsertLink('alternate', SITE + arPath, 'ar-MA')
    upsertMeta('property', 'og:title', title)
    upsertMeta('property', 'og:description', description)
    upsertMeta('property', 'og:type', view === 'product' ? 'product' : 'website')
    upsertMeta('property', 'og:url', SITE + (ar ? arPath : frPath))
    let ld = document.getElementById('acivy-jsonld') as HTMLScriptElement | null
    if (!ld) { ld = document.createElement('script'); ld.id = 'acivy-jsonld'; ld.type = 'application/ld+json'; document.head.appendChild(ld) }
    ld.textContent = JSON.stringify(jsonLd)
  }, [ar, view, selected, cat, guide, page])

  const filtered = useMemo(() => products.filter(p =>
    (cat === 'all' || p.category === cat) &&
    (!filter || [p.skinType, p.hairType, p.needFr, p.needAr].join(' ').toLowerCase().includes(filter.toLowerCase()))
  ), [products, cat, filter])
  const cartItems = Object.entries(cart).map(([id, qty]) => ({ p: products.find(x => x.id === id)!, qty })).filter(x => x.p)
  const subtotal = cartItems.reduce((s, x) => s + (x.p.priceMad ?? 0) * x.qty, 0)
  const add = (p: Product) => setCart(c => ({ ...c, [p.id]: (c[p.id] || 0) + 1 }))

  const submitOrder = () => {
    if (!form.name || !form.phone || !form.city || !form.address || !cartItems.length) { alert(t('Complétez nom, téléphone, ville et adresse.', 'أكملي الاسم والهاتف والمدينة والعنوان.')); return }
    const order: Order = { id: 'AC' + Date.now(), createdAt: new Date().toISOString(), ...form,
      items: cartItems.map(x => ({ productId: x.p.id, name: x.p.nameFr, qty: x.qty, priceMad: x.p.priceMad ?? 0 })),
      deliveryMad: DELIVERY_MAD, totalMad: subtotal + DELIVERY_MAD, status: 'nouvelle' }
    setOrders(o => [order, ...o])
    setProducts(ps => ps.map(p => cart[p.id] && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - cart[p.id]) } : p))
    setCart({}); setDone(order.id); navigate(homePath(lang))
  }

  const priceLabel = (p: Product) => p.priceMad !== null ? p.priceMad + ' MAD' : t('Prix à confirmer','الثمن يحدد قريباً')
  const Card = ({ p }: { p: Product }) => (
    <article className="card">
      <a className="card-link" href={productPath(p, lang)} onClick={e => { e.preventDefault(); openProduct(p) }}>
        <div className="thumb">{p.image ? <img src={imgSrc(p.image)} alt={ar ? p.imageAltAr : p.imageAltFr} loading="lazy" /> : p.emoji}</div>
        <h3>{ar ? p.nameAr : p.nameFr}</h3>
      </a>
      <p className="muted">{p.size} · {ar ? p.needAr : p.needFr}</p>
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

  const related = selected
    ? products.filter(p => p.category === selected.category && p.id !== selected.id).slice(0, 4)
    : []

  return (
    <div dir={ar ? 'rtl' : 'ltr'}>
      <header>
        <button className="logo" onClick={() => navigate(homePath(lang))}>Acivy <span>Cosmetics</span></button>
        <nav>
          <button onClick={() => navigate(catalogPath(lang, 'all'))}>{t('Catalogue','المنتجات')}</button>
          {(Object.keys(categoryLabels) as Category[]).map(c => <button key={c} onClick={() => navigate(catalogPath(lang, c))}>{ar ? categoryLabels[c].ar : categoryLabels[c].fr}</button>)}
          <button onClick={() => navigate('/admin')}>Admin</button>
          <button onClick={toggleLang}>{ar ? 'Français' : 'العربية'}</button>
          <button className="primary" onClick={() => navigate(checkoutPath(lang))}>{t('Commander','اطلبي')} ({cartItems.reduce((s,x)=>s+x.qty,0)})</button>
        </nav>
      </header>

      {done && <p className="ok">{t('Commande reçue','تم استلام الطلب')} : {done} — {t('paiement à la livraison.','الدفع عند الاستلام.')}</p>}

      {view === 'home' && <>
        <section className="hero">
          <h1>{t('Cosmétiques pour femmes au Maroc','مستحضرات تجميل للنساء بالمغرب')}</h1>
          <p>{t('Offre principale à configurer — paiement à la livraison, prix en MAD.','العرض الرئيسي — الدفع عند الاستلام، الأسعار بالدرهم.')}</p>
          <button className="primary big" onClick={() => navigate(catalogPath(lang, 'all'))}>{t('Commander','اطلبي الآن')}</button>
        </section>
        <h2>{t('Sélection du catalogue — prix affichés','مختارات من الكتالوج — أثمنة معروضة')}</h2>
        <section className="grid">{products.filter(p => p.priceMad !== null).slice(0,8).map(p => <Card key={p.id} p={p} />)}</section>
        <h2>{t('Guides beauté','أدلة الجمال')}</h2>
        <section className="grid">{guides.map(g => <article className="card" key={g.id}><h3>{ar ? g.titleAr : g.titleFr}</h3>
          <button onClick={() => navigate((ar ? '/ar/guide/' : '/guide/') + g.slug)}>{t('Lire','اقرئي')}</button></article>)}</section>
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

      {view === 'product' && !selected && <article className="detail">
        <h1>{t('Produit introuvable','المنتج غير موجود')}</h1>
        <p className="muted">{t('Ce produit n’existe plus ou le lien est incorrect.','هذا المنتج لم يعد موجوداً أو الرابط غير صحيح.')}</p>
        <button className="primary big" onClick={() => navigate(catalogPath(lang, 'all'))}>{t('Voir le catalogue','شاهدي المنتجات')}</button>
      </article>}

      {view === 'product' && selected && <>
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href={homePath(lang)} onClick={e => { e.preventDefault(); navigate(homePath(lang)) }}>{t('Accueil','الرئيسية')}</a>
          <span aria-hidden="true"> / </span>
          <a href={catalogPath(lang, selected.category)} onClick={e => { e.preventDefault(); navigate(catalogPath(lang, selected.category)) }}>
            {ar ? categoryLabels[selected.category]?.ar : categoryLabels[selected.category]?.fr}</a>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{ar ? selected.nameAr : selected.nameFr}</span>
        </nav>
        <article className="detail">
          {selected.image ? <img className="detail-img" src={imgSrc(selected.image)} alt={ar ? selected.imageAltAr : selected.imageAltFr} /> : <div className="thumb large">{selected.emoji}</div>}
          <h1>{ar ? selected.nameAr : selected.nameFr}</h1>
          <p className="price">{priceLabel(selected)} · {selected.size} · {selected.stock === null ? t('Stock à confirmer','المخزون يؤكد عند الطلب') : selected.stock === 0 ? t('Rupture de stock','نفد المخزون') : t('En stock','متوفر') + ' (' + selected.stock + ')'}</p>
          <p className="muted">{t('Vidéo produit : à ajouter par la boutique.','فيديو المنتج: يضاف من طرف المتجر.')}</p>
          <h3>{t('Bienfaits','الفوائد')}</h3><p>{ar ? selected.benefitsAr : selected.benefitsFr}</p>
          <h3>{t('Ingrédients','المكونات')}</h3><p>{selected.ingredients}</p>
          <h3>{t("Mode d'emploi",'طريقة الاستعمال')}</h3><p>{ar ? selected.usageAr : selected.usageFr}</p>
          <h3>{t('Précautions','احتياطات')}</h3><p>{ar ? selected.precautionsAr : selected.precautionsFr}</p>
          <p>{t('Date de péremption','تاريخ الانتهاء')} : {selected.expiry}</p>
          <button className="primary big" disabled={selected.priceMad === null || selected.stock === 0} onClick={() => { add(selected); navigate(checkoutPath(lang)) }}>{selected.priceMad === null ? t('Prix à confirmer — demandez sur WhatsApp','الثمن يحدد قريباً — اسألي عبر واتساب') : t('Commander','اطلبي')}</button>
          <h3>{t('Avis clientes','آراء الزبونات')}</h3>
          {reviews.filter(r => r.approved && r.productId === selected.id).length === 0
            ? <p className="muted">{t('Aucun avis vérifié pour ce produit.','لا توجد آراء موثقة لهذا المنتج.')}</p>
            : reviews.filter(r => r.approved && r.productId === selected.id).map(r => <blockquote key={r.id}>{r.text} — {r.author}</blockquote>)}
        </article>
        {related.length > 0 && <>
          <h2>{t('Produits similaires','منتجات مشابهة')}</h2>
          <section className="grid">{related.map(p => <Card key={p.id} p={p} />)}</section>
        </>}
      </>}

      {view === 'guide' && guide && <article className="detail"><h1>{ar ? guide.titleAr : guide.titleFr}</h1><p>{ar ? guide.bodyAr : guide.bodyFr}</p>
        <button className="primary" onClick={() => navigate(catalogPath(lang, guide.category))}>{t('Voir les produits','شاهدي المنتجات')}</button></article>}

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
        <h2>SEO</h2><p>Page dédiée par produit : /produit/slug (FR) et /ar/produit/slug (AR), title/meta uniques, canonical, hreflang fr-MA/ar-MA, Schema Product/Offer/BreadcrumbList sans AggregateRating. Sitemap : <a href="/sitemap.xml">sitemap.xml</a> · <a href="/robots.txt">robots.txt</a>. Search Console / Analytics : à brancher avec vos propres clés.</p>
      </section>}

      <footer>
        {Object.keys(pages).map(k => <button key={k} onClick={() => navigate((ar ? '/ar/' : '/') + k)}>{pages[k][0]}</button>)}
        <p>Acivy Cosmetics · acivy.com · MAD</p>
      </footer>
      <a className="whatsapp" href="https://wa.me/" target="_blank" rel="noreferrer" aria-label="WhatsApp">WhatsApp</a>
    </div>
  )
}
