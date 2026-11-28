export type ProductCategory = 'oversized' | 'sweatshirt' | 'hoodies';

export interface ShopProduct {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  price: number; // in INR rupees
  oldPrice?: number;
  pricePaise: number;
  isNew?: boolean;
  isSale?: boolean;
  badge?: string;
  rating?: number;
  reviewCount?: number;
  color: string;
  colorName: string;
  swatches: Array<{ name: string; hex: string; img?: string }>;
  availableSizes: Array<'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'>;
  primaryImage: string;
  hoverImage?: string;
  gallery?: string[];
  features?: string[];
  description: string;
  fabricSpecs: string;
  qikinkProductId?: string;
}

// Static demo products removed — catalog is strictly fetched from live database API.
export const SHOP_PRODUCTS: ShopProduct[] = [];
