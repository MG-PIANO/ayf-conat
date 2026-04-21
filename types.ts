
export interface Hotel {
  id: string;
  name: string;
   category: 'A' | 'B' | 'C' | 'D';
  stars: number;
  description: string;
  priceFCFA: number;
  priceUSD: number;
  image: string;
  recommended?: boolean;
}

export interface Pillar {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
}

export interface NavItem {
  label: string;
  href: string;
}
