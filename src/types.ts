export type Lang = 'fr' | 'ar'
export type Category = 'visage' | 'cheveux' | 'corps' | 'maquillage' | 'complements' | 'snacks'
export interface Product {
  id: string; slugFr: string; slugAr: string; nameFr: string; nameAr: string;
  category: Category; priceMad: number | null; size: string; stock: number | null; brand?: string; image?: string;
  skinType?: string; hairType?: string; needFr: string; needAr: string;
  benefitsFr: string; benefitsAr: string; ingredients: string;
  usageFr: string; usageAr: string; precautionsFr: string; precautionsAr: string;
  expiry: string; imageAltFr: string; imageAltAr: string; emoji: string;
}
export interface Order {
  id: string; createdAt: string; name: string; phone: string; city: string; address: string;
  items: { productId: string; name: string; qty: number; priceMad: number }[];
  deliveryMad: number; totalMad: number; payment: 'cod' | 'card'; status: 'nouvelle' | 'confirmée' | 'expédiée' | 'livrée' | 'annulée';
}
export interface Review { id: string; productId: string; author: string; text: string; approved: boolean }
export interface Guide { id: string; slug: string; titleFr: string; titleAr: string; bodyFr: string; bodyAr: string; category: Category }
