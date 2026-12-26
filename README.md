# Acivy Cosmetics — acivy.com

Boutique e-commerce cosmétiques pour femmes au Maroc. Style vert sauge + blanc (choix 3ab9or, 26/12/2026, remplace rose 3D luxe) : fond blanc/sauge clair, cartes en relief léger, boutons vert sauge, aucun rose dominant, typographie élégante Playfair Display. Mobile-first, français + arabe RTL, prix en MAD.

## Stack
React 19 + TypeScript + Vite. Déploiement : GitHub → Vercel (framework Vite auto-détecté, `vercel.json` inclus).

## Lancer
```bash
npm install
npm run dev
npm run build
```

## Fonctions
Accueil (bannière offre, Commander, sélection du catalogue à prix affichés), catégories visage/cheveux/corps/maquillage/compléments/snacks avec filtres par besoin, catalogue, fiches produits (bienfaits, ingrédients, mode d'emploi, précautions, péremption, vidéo à ajouter), avis clientes vide au départ (seuls de vrais avis approuvés dans l'admin sont publiés — aucun avis, certification ou promesse médicale inventés), commande en une étape (nom, téléphone, ville, adresse), paiement à la livraison (carte « bientôt », aucune passerelle connectée), WhatsApp flottant, livraison/retours, à propos, contact, confidentialité, conditions de vente. Admin : produits, prix, stock, commandes et statuts, modération des avis.

## SEO (méthode Kasmi)
Un mot-clé principal FR/AR par page (ex. « crème hydratante visage Maroc », « huile d'argan cheveux Maroc »), slugs FR/AR sur les produits, meta title/description, canonical, hreflang fr-MA/ar-MA, Open Graph, Schema.org Product/Offer/Store sans AggregateRating, FAQ, guides beauté liés aux catégories, maillage interne, `public/sitemap.xml` + `public/robots.txt`, images légères avec alt FR/AR, gabarits réutilisables, aucune API payante.

## Limites V1 — à lire avant lancement
- **localStorage uniquement** : produits, stock, commandes et avis restent sur l'appareil du visiteur/admin. Brancher une vraie base (ex. Supabase) avant de vendre publiquement.
- **Catalogue réel** (Catalogue_cosmetiques.pdf, 26/12/2026) : 70 produits avec photos extraites du PDF (`public/products/p01..p70.jpg`). 33 prix MAD repris du PDF ; **37 produits sans prix dans le PDF** affichés « Prix à confirmer » et non commandables — saisir leurs prix dans l'admin. Stock, ingrédients, mode d'emploi, précautions et péremption absents du PDF : à compléter depuis les emballages. Vidéos produits à ajouter.
- Configurer : numéro WhatsApp réel (lien `wa.me/`), e-mail, frais/délais de livraison définitifs, textes légaux validés, passerelle carte, Google Search Console / Analytics avec vos clés, domaine acivy.com sur Vercel.


## Prix 150-219 DH (26/12/2026)

Les 37 produits sans prix dans le catalogue PDF ont reçu un prix entre 150 et 219 DH, fourchette fixée par 3ab9or le 26/12/2026, réparti par catégorie/type. À ajuster produit par produit dans l’administration avant vente définitive.
