import { Pillar, Hotel, NavItem } from './types';

// Base URL for API endpoints; detects if running at root or in a subdirectory
const getApiUrl = () => {
  const origin = window.location.origin;
  const path = window.location.pathname;
  
  // If we are at root (like on Hostinger: https://fgbmficongo.org/)
  // or in a subfolder (like on local: http://localhost/conat_ayf/)
  // We determine the base path by stripping the index page if present
  const baseDir = path.endsWith('/') ? path : path.split('/').slice(0, -1).join('/') + '/';
  
  // Remove trailing slash if present to avoid double slashes
  const cleanBase = baseDir.endsWith('/') ? baseDir.slice(0, -1) : baseDir;
  
  return `${origin}${cleanBase}/api`;
};

export const API_URL = getApiUrl();


export const NAV_ITEMS: NavItem[] = [
  { label: 'vision', href: '#vision' },
  { label: 'program', href: '#programme' },
  { label: 'logistics', href: '#logistique' },
  { label: 'visas', href: '#visas' },
];

// Supprimez les PILLARS statiques et remplacez-les par une fonction
// ou gardez les versions françaises et anglaises séparées
export const PILLARS_FR: Pillar[] = [
  {
    id: 'spirituel',
    title: 'SPIRITUEL',
    description: 'Plénières, louange et visitation divine pour un renouveau spirituel profond.',
    icon: 'Sparkles',
    color: 'bg-[#007D3E]',
  },
  {
    id: 'leadership',
    title: 'LEADERSHIP',
    description: 'Masterclasses et entrepreneuriat intègre pour former les leaders de demain.',
    icon: 'Crown',
    color: 'bg-[#FFD200]',
  },
  {
    id: 'culturel',
    title: 'CULTUREL',
    description: 'Concerts gospel et immersion dans la riche gastronomie congolaise.',
    icon: 'Music',
    color: 'bg-[#E20613]',
  },
  {
    id: 'impact',
    title: 'IMPACT',
    description: 'Networking B2B et projets communautaires à portée continentale.',
    icon: 'Target',
    color: 'bg-blue-900',
  },
];

export const PILLARS_EN: Pillar[] = [
  {
    id: 'spiritual',
    title: 'SPIRITUAL',
    description: 'Plenary sessions, worship and divine visitation for deep spiritual renewal.',
    icon: 'Sparkles',
    color: 'bg-[#007D3E]',
  },
  {
    id: 'leadership',
    title: 'LEADERSHIP',
    description: 'Masterclasses and ethical entrepreneurship to train tomorrow\'s leaders.',
    icon: 'Crown',
    color: 'bg-[#FFD200]',
  },
  {
    id: 'cultural',
    title: 'CULTURAL',
    description: 'Gospel concerts and immersion in the rich Congolese gastronomy.',
    icon: 'Music',
    color: 'bg-[#E20613]',
  },
  {
    id: 'impact',
    title: 'IMPACT',
    description: 'B2B networking and community projects with continental reach.',
    icon: 'Target',
    color: 'bg-blue-900',
  },
];

export const getPillars = (language: string): Pillar[] => {
  return language === 'fr' ? PILLARS_FR : PILLARS_EN;
};

export const PILLARS = [
  {
    id: 'spiritual',
    color: 'bg-[#007D3E]',
    icon: 'Sparkles',
  },
  {
    id: 'leadership',
    color: 'bg-[#FFD200]',
    icon: 'Crown',
  },
  {
    id: 'cultural',
    color: 'bg-[#E20613]',
    icon: 'Music',
  },
  {
    id: 'impact',
    color: 'bg-blue-900',
    icon: 'Target',
  },
];

export const HOTELS: Hotel[] = [
  // Catégorie A - VIP et Autorités (50 personnes)
  {
    id: 'hilton',
    name: 'Hilton Brazzaville',
    category: 'A',
    stars: 5,
    description: 'Hôtel de luxe avec vue panoramique sur Brazzaville',
    priceFCFA: 210000,
    priceUSD: 350,
    image: 'image_hotel/hilton.webp',
    recommended: true,
  },
  {
    id: 'radisson',
    name: 'Radisson Blu M\'bamou Palace Hotel',
    category: 'A',
    stars: 5,
    description: 'Palace au bord du fleuve Congo avec service exceptionnel',
    priceFCFA: 200000,
    priceUSD: 333,
    image: 'image_hotel/radisson.jpg',
    recommended: true,
  },
  {
    id: 'kempinski',
    name: 'Kempinski Hotel Brazzaville',
    category: 'A',
    stars: 5,
    description: 'Élégance européenne au cœur de la ville',
    priceFCFA: 195000,
    priceUSD: 325,
    image: 'image_hotel/kempinski.webp',
  },
  {
    id: 'lancaster',
    name: 'Grand Landcaster Brazzaville',
    category: 'A',
    stars: 5,
    description: 'Le summum de l\'élégance au centre-ville',
    priceFCFA: 180000,
    priceUSD: 300,
    image: 'image_hotel/Grand_Landcaster.jpg',
  },
  {
    id: 'elbo',
    name: 'Elbo Suit',
    category: 'A',
    stars: 5,
    description: 'Suites luxueuses avec services VIP',
    priceFCFA: 190000,
    priceUSD: 317,
    image: 'image_hotel/Elbo_Suit.webp',
  },
  {
    id: 'pefaco',
    name: 'Pefaco Hôtel Maya-Maya',
    category: 'A',
    stars: 5,
    description: 'Luxe 5 étoiles face à l\'aéroport avec service VIP complet',
    priceFCFA: 175000,
    priceUSD: 292,
    image: 'image_hotel/pefaco.jpg',
  },

  // Catégorie B - Délégations internationales (100 personnes)
  {
    id: 'ghs',
    name: 'GHS Hotel',
    category: 'B',
    stars: 4,
    description: 'Hôtel moderne en centre-ville avec équipements de conférence',
    priceFCFA: 120000,
    priceUSD: 200,
    image: 'image_hotel/GHS.jpg',
    recommended: true,
  },
  {
    id: 'mikhaels',
    name: 'Mikhael\'s Hotel',
    category: 'B',
    stars: 4,
    description: 'Design contemporain et service personnalisé',
    priceFCFA: 110000,
    priceUSD: 183,
    image: 'image_hotel/mikhaels.gif',
  },
  {
    id: 'olympic',
    name: 'Olympics Palace',
    category: 'B',
    stars: 4,
    description: 'Hôtel historique offrant une vue imprenable sur la ville',
    priceFCFA: 100000,
    priceUSD: 167,
    image: 'image_hotel/Olympics.jpg',
  },

  // Catégorie C - Staff & bénévoles (150 personnes)
  {
    id: 'leon',
    name: 'LEON HOTEL',
    category: 'C',
    stars: 3,
    description: 'Confortable et économique pour un séjour serein',
    priceFCFA: 45000,
    priceUSD: 75,
    image: 'image_hotel/LEON.jpg',
  },
  {
    id: 'edmonds',
    name: 'EDMONDS HOTEL',
    category: 'C',
    stars: 3,
    description: 'Ambiance familiale et services essentiels',
    priceFCFA: 40000,
    priceUSD: 67,
    image: 'image_hotel/EDMONDS.jpg',
  },
  {
    id: 'murex',
    name: 'MUREX HOTEL',
    category: 'C',
    stars: 3,
    description: 'Hôtel fonctionnel avec bon rapport qualité-prix',
    priceFCFA: 38000,
    priceUSD: 63,
    image: 'image_hotel/MUREX.jpg',
  },
  {
    id: 'kingmaya',
    name: 'KING MAYA HOTEL',
    category: 'C',
    stars: 3,
    description: 'Proche des commodités et des transports',
    priceFCFA: 42000,
    priceUSD: 70,
    image: 'image_hotel/KING_MAYA.webp',
  },
  {
    id: 'laroche',
    name: 'LA ROCHE HOTEL',
    category: 'C',
    stars: 3,
    description: 'Cadre agréable et personnel accueillant',
    priceFCFA: 35000,
    priceUSD: 58,
    image: 'image_hotel/ROCHE.jpg',
  },
  {
    id: 'hippocamp',
    name: 'Hippocamp HOTEL',
    category: 'C',
    stars: 3,
    description: 'Atmosphère unique avec un jardin tropical',
    priceFCFA: 37000,
    priceUSD: 62,
    image: 'image_hotel/Hippocamp.jpg',
  },
  {
    id: 'easyhome',
    name: 'EASY HOME',
    category: 'C',
    stars: 2,
    description: 'Solution économique pour les longs séjours',
    priceFCFA: 30000,
    priceUSD: 50,
    image: 'image_hotel/EASY_HOME.jpg',
  },

  // Catégorie D - Membres et invités (100 personnes)
  {
    id: 'verda',
    name: 'VERDA POLITAN HOTEL',
    category: 'D',
    stars: 2,
    description: 'Hébergement économique et pratique',
    priceFCFA: 35000,
    priceUSD: 58,
    image: 'image_hotel/VERDA_POLITAN.jpg',
  },
  {
    id: 'gardenia',
    name: 'GARDENIA HOTEL',
    category: 'D',
    stars: 2,
    description: 'Petit hôtel convivial avec jardin',
    priceFCFA: 32000,
    priceUSD: 53,
    image: 'image_hotel/GARDENIA.webp',
  },
  {
    id: 'brazza',
    name: 'BRAZZA HOTEL',
    category: 'D',
    stars: 2,
    description: 'Hôtel typique au cœur de Brazzaville',
    priceFCFA: 30000,
    priceUSD: 50,
    image: 'image_hotel/BRAZZA.webp',
  },
  {
    id: 'royal',
    name: 'ROYAL HOTEL',
    category: 'D',
    stars: 2,
    description: 'Confort basique à prix abordable',
    priceFCFA: 28000,
    priceUSD: 47,
    image: 'image_hotel/ROYAL.jpg',
  },
  {
    id: 'aeroport',
    name: 'HOTEL DE L\'AEROPORT',
    category: 'D',
    stars: 2,
    description: 'Idéal pour les arrivées et départs tardifs',
    priceFCFA: 25000,
    priceUSD: 42,
    image: 'image_hotel/AEROPORT.webp',
  },
];

export const LOGOS = {
  FGBMFI: '/components/image/Logo.png',
  AYF: '/components/image/AYF Logo.jpeg'
};  