/**
 * Marouzine menu — single source of truth for dishes, portions and prices (MAD).
 *
 * Sources (Dec 2026): the live ordering app screenshots (prices, delivery rules)
 * and Instagram posts (Yassa, كج مارو). To add a dish from a new photo:
 *   1. add a crop entry in scripts/process-images.mjs and run `npm run assets`
 *   2. add an item below that references the image id.
 */
import type { Locale } from '@/lib/i18n/config';
import menuImages from './menu-images.json';

export type ImageId = keyof typeof menuImages;
export type MenuImage = (typeof menuImages)[ImageId];

export type CategoryId = 'maro' | 'kabsa' | 'drinks';
export type CategoryFilter = 'all' | CategoryId;

/** "free" = this item makes the whole order's delivery free; "standard" = flat fee (SITE.delivery.fee). */
export type DeliveryPolicy = 'free' | 'standard';

export type Perk = 'bissam' | 'free-delivery' | 'family';

export interface MenuVariant {
  id: string;
  label: string;
  labelFr: string;
  price: number;
  delivery: DeliveryPolicy;
  perks: Perk[];
  /** Overrides the item photo when this portion is selected. */
  image?: ImageId;
}

export interface MenuItem {
  id: string;
  category: CategoryId;
  name: string;
  nameFr: string;
  description: string;
  descriptionFr: string;
  image?: ImageId;
  variants: [MenuVariant, ...MenuVariant[]];
  badge?: string;
  badgeFr?: string;
  /** Large platters the restaurant prefers to confirm by phone first. */
  phoneOrder?: boolean;
  keywords?: string[];
}

export const CATEGORIES: { id: CategoryFilter; label: string; labelFr: string }[] = [
  { id: 'all', label: 'الكل', labelFr: 'Tout' },
  { id: 'maro', label: 'أطباق مارو', labelFr: 'Plats Maro' },
  { id: 'kabsa', label: 'كبسة', labelFr: 'Kabsa' },
  { id: 'drinks', label: 'مشروبات', labelFr: 'Boissons' },
];

export const PERKS: Record<Perk, { label: string; labelFr: string }> = {
  bissam: { label: 'بيصام مجاني', labelFr: 'Bissam offert' },
  'free-delivery': { label: 'توصيل مجاني', labelFr: 'Livraison offerte' },
  family: { label: 'عائلي', labelFr: 'Familial' },
};

export const MENU: MenuItem[] = [
  {
    id: 'maro-hout',
    category: 'maro',
    name: 'مارو والحوت',
    nameFr: 'Riz au poisson',
    description: 'أرز مارو مطهو على نار هادئة في مرق السمك والتوابل الإفريقية، مع الجزر والباذنجان والملفوف والفلفل الحار.',
    descriptionFr: 'Riz maro mijoté à feu doux dans un bouillon de poisson aux épices africaines, avec carottes, aubergine, chou et piment.',
    image: 'maro-hout-full',
    badge: 'طبق مميز',
    badgeFr: 'Plat signature',
    keywords: ['thieboudienne', 'ceebu jen', 'poisson', 'سمك', 'حوت'],
    variants: [
      {
        id: 'full',
        label: 'وجبة كاملة + بيصام',
        labelFr: 'Plat complet + Bissam',
        price: 65,
        delivery: 'free',
        perks: ['bissam', 'free-delivery'],
        image: 'maro-hout-full',
      },
      {
        id: 'half',
        label: 'نصف وجبة',
        labelFr: 'Demi-portion',
        price: 40,
        delivery: 'standard',
        perks: ['bissam'],
        image: 'maro-hout-half',
      },
    ],
  },
  {
    id: 'maro-coreen',
    category: 'maro',
    name: 'مارو كوريين',
    nameFr: 'Marou Coréen',
    description: 'مارو بشريحة سمك كوريين مشوية، أصلي 100%، مع الليمون والخضر وعصير بيصام طبيعي.',
    descriptionFr: 'Riz maro et filet de poisson coréen grillé, 100 % authentique, avec citron, légumes et jus de bissap naturel.',
    image: 'maro-coreen',
    keywords: ['coreen', 'كورين', 'poisson grillé', 'حوت'],
    variants: [
      { id: 'meal', label: 'وجبة كاملة', labelFr: 'Plat complet', price: 85, delivery: 'free', perks: ['bissam', 'free-delivery'] },
    ],
  },
  {
    id: 'yassa',
    category: 'maro',
    name: 'ياسا',
    nameFr: 'Yassa poulet',
    description: 'دجاج متبّل بالليمون ومطهو مع البصل المكرمل، يقدَّم على أرز أبيض — طبق سنغالي أصيل مع عصير بيصام.',
    descriptionFr: 'Poulet mariné au citron et mijoté aux oignons caramélisés, servi sur riz blanc — un classique sénégalais, avec jus de bissap.',
    image: 'yassa',
    keywords: ['yassa', 'poulet', 'دجاج', 'senegal'],
    variants: [
      { id: 'meal', label: 'طبق ياسا + بيصام', labelFr: 'Yassa + Bissam', price: 65, delivery: 'free', perks: ['bissam', 'free-delivery'] },
    ],
  },
  {
    id: 'kej-maro',
    category: 'maro',
    name: 'كج مارو',
    nameFr: 'Riz au poulet',
    description: 'أرز مارو بالدجاج المحمّر والخضر: جزر، باذنجان، فلفل وملفوف.',
    descriptionFr: 'Riz maro au poulet doré et aux légumes : carotte, aubergine, poivron et chou.',
    image: 'kej-maro',
    keywords: ['riz au poulet', 'poulet', 'دجاج', 'yassa'],
    variants: [{ id: 'half', label: 'نصف طبق', labelFr: '½ Plat', price: 35, delivery: 'standard', perks: [] }],
  },
  {
    id: 'tabsil-6',
    category: 'maro',
    name: 'طبسيل مارو والحوت',
    nameFr: 'Tabsil · 6 personnes',
    description: 'صينية كبيرة من مارو والحوت تكفي 6 أشخاص — للعائلة والولائم.',
    descriptionFr: 'Grand plateau de riz au poisson pour 6 personnes — idéal pour la famille et les invités.',
    image: 'tabsil-6',
    keywords: ['tabsil', 'famille', 'عائلة', 'صينية', 'حوت'],
    variants: [{ id: 'six', label: '6 أشخاص', labelFr: '6 personnes', price: 360, delivery: 'free', perks: ['family', 'free-delivery'] }],
  },
  {
    id: 'maro-family',
    category: 'maro',
    name: 'مارو والحوت العائلي',
    nameFr: 'Riz au poisson · Familial',
    description: 'صينية مارو والحوت العائلية بالخضر والليمون. للطلبات الكبيرة يُفضَّل التأكيد بالهاتف.',
    descriptionFr: 'Plateau familial de riz au poisson, légumes et citron. Pour les grandes commandes, confirmation par téléphone conseillée.',
    image: 'maro-family',
    phoneOrder: true,
    keywords: ['famille', 'عائلة', 'صينية', 'حوت'],
    variants: [{ id: 'family', label: 'صينية عائلية', labelFr: 'Plateau familial', price: 350, delivery: 'free', perks: ['family', 'free-delivery'] }],
  },
  {
    id: 'kabsa-plate',
    category: 'kabsa',
    name: 'كبسة دجاج',
    nameFr: 'Kabsa poulet',
    description: 'أرز بسمتي متبّل بالكبسة مع فخذ دجاج محمّر، لوز وزبيب وجزر — مع عصير بيصام وتوصيل مجاني.',
    descriptionFr: 'Riz basmati aux épices kabsa, cuisse de poulet dorée, amandes, raisins secs et carottes — avec jus de bissap et livraison offerte.',
    image: 'kabsa-plate',
    keywords: ['kabsa', 'poulet', 'دجاج', 'كبسه'],
    variants: [{ id: 'meal', label: 'طبق + بيصام', labelFr: 'Plat + Bissam', price: 65, delivery: 'free', perks: ['bissam', 'free-delivery'] }],
  },
  {
    id: 'kabsa-cuisse',
    category: 'kabsa',
    name: 'كبسة بالفخذ',
    nameFr: 'Kabsa cuisse',
    description: 'أرز بسمتي متبّل بالجلبانة مع أفخاذ دجاج مشوية — اختر عدد الأفخاذ. عصير بيصام مجاني.',
    descriptionFr: 'Riz basmati épicé aux petits pois et cuisses de poulet grillées — choisissez le nombre de cuisses. Jus de bissap offert.',
    image: 'kabsa-1',
    keywords: ['kabsa', 'cuisse', 'solo', 'double', 'triple', 'فخذ', 'فخض', 'دجاج'],
    variants: [
      { id: 'solo', label: 'فخذ واحد', labelFr: 'Solo', price: 35, delivery: 'standard', perks: ['bissam'], image: 'kabsa-1' },
      { id: 'double', label: 'فخذان', labelFr: 'Double', price: 50, delivery: 'standard', perks: ['bissam'], image: 'kabsa-2' },
      { id: 'triple', label: '3 أفخاذ', labelFr: 'Triple', price: 60, delivery: 'standard', perks: ['bissam'], image: 'kabsa-3' },
    ],
  },
  {
    id: 'basmati-plain',
    category: 'kabsa',
    name: 'مارو بسمتي بدون دجاج',
    nameFr: 'Riz basmati nature',
    description: 'أرز بسمتي متبّل بالجلبانة بدون دجاج، خفيف ولذيذ — مع عصير بيصام مجاني.',
    descriptionFr: 'Riz basmati épicé aux petits pois, sans poulet, léger et savoureux — avec jus de bissap offert.',
    image: 'basmati-plain',
    keywords: ['basmati', 'riz', 'بسمتي', 'vegetarien', 'نباتي'],
    variants: [{ id: 'plain', label: 'طبق', labelFr: 'Plat', price: 25, delivery: 'standard', perks: ['bissam'] }],
  },
  {
    id: 'bissam',
    category: 'drinks',
    name: 'عصير بيصام',
    nameFr: 'Jus Bissam',
    description: 'عصير الكركديه (بيصام) طبيعي 100%، بارد بالثلج والليمون.',
    descriptionFr: 'Jus d’hibiscus (bissap) 100 % naturel, servi bien frais avec glaçons et citron.',
    image: 'bissam',
    keywords: ['bissap', 'hibiscus', 'كركديه', 'بيساب', 'jus', 'عصير'],
    variants: [{ id: 'glass', label: 'كأس', labelFr: 'Verre', price: 10, delivery: 'standard', perks: [] }],
  },
];

const ITEMS_BY_ID = new Map(MENU.map((item) => [item.id, item]));

export const getItem = (id: string) => ITEMS_BY_ID.get(id);

export function getVariant(itemId: string, variantId: string) {
  const item = ITEMS_BY_ID.get(itemId);
  const variant = item?.variants.find((v) => v.id === variantId);
  return item && variant ? { item, variant } : undefined;
}

export const getImage = (id: ImageId | undefined): MenuImage | undefined => (id ? menuImages[id] : undefined);

export const itemHasPerk = (item: MenuItem, perk: Perk) => item.variants.some((v) => v.perks.includes(perk));

export const lineKey = (itemId: string, variantId: string) => `${itemId}:${variantId}`;

/** Localised text for a dish: `name` in the active language, `altName` in the other one (bilingual sub-line). */
export function localizeItem(item: MenuItem, locale: Locale) {
  const fr = locale === 'fr';
  return {
    name: fr ? item.nameFr : item.name,
    altName: fr ? item.name : item.nameFr,
    description: fr ? item.descriptionFr : item.description,
    badge: fr ? item.badgeFr ?? item.badge : item.badge,
  };
}

export const variantLabel = (variant: MenuVariant, locale: Locale) => (locale === 'fr' ? variant.labelFr : variant.label);

export const perkLabel = (perk: Perk, locale: Locale) => (locale === 'fr' ? PERKS[perk].labelFr : PERKS[perk].label);

export const categoryLabel = (category: (typeof CATEGORIES)[number], locale: Locale) => (locale === 'fr' ? category.labelFr : category.label);
