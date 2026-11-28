import { useState, useEffect } from 'react';
import { ShopProduct } from '../config/shopProducts';

export interface UseProductDetailResult {
  product: ShopProduct;
  loading: boolean;
  error: string | null;
  selectedColor: string;
  setSelectedColor: (color: string) => void;
  selectedSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  setSelectedSize: (size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL') => void;
  selectedImageIndex: number;
  setSelectedImageIndex: (index: number) => void;
  quantity: number;
  incrementQuantity: () => void;
  decrementQuantity: () => void;
  setQuantity: (qty: number) => void;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const EMPTY_PRODUCT: ShopProduct = {
  id: '',
  slug: '',
  name: 'Loading Product...',
  category: 'oversized',
  categoryLabel: 'Oversized',
  price: 0,
  pricePaise: 0,
  color: '#141414',
  colorName: 'Standard',
  swatches: [{ name: 'Standard', hex: '#141414' }],
  availableSizes: ['S', 'M', 'L', 'XL'],
  primaryImage: '/images/vyomik/products/qikink-tee-cyber-white.png',
  description: '',
  fabricSpecs: '240 GSM 100% Combed Cotton',
};

export function useProductDetail(slug?: string): UseProductDetailResult {
  const [product, setProduct] = useState<ShopProduct>(EMPTY_PRODUCT);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedColor, setSelectedColor] = useState<string>('Standard');
  const [selectedSize, setSelectedSize] = useState<'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL'>('M');
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    async function loadProduct() {
      if (!slug) {
        if (isMounted) {
          setError('No product specified.');
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/products/${slug}`);
        if (!response.ok) {
          throw new Error(`Product not found (status ${response.status})`);
        }
        const apiData = await response.json();
        if (isMounted && apiData) {
          const variantSizes =
            apiData.variants && apiData.variants.length > 0
              ? (Array.from(new Set(apiData.variants.map((v: any) => v.size))) as any)
              : ['S', 'M', 'L', 'XL'];

          const variantColors =
            apiData.variants && apiData.variants.length > 0
              ? (Array.from(new Set(apiData.variants.map((v: any) => v.color))).filter(Boolean) as string[])
              : ['Standard'];

          const swatches = variantColors.map((c) => ({
            name: c,
            hex: c.toLowerCase().includes('black')
              ? '#141414'
              : c.toLowerCase().includes('stone')
              ? '#D9D1C3'
              : '#F4F0E8',
          }));

          const imagesList: string[] =
            Array.isArray(apiData.images) && apiData.images.length > 0
              ? apiData.images.map((im: any) => im.url || im)
              : ['/images/vyomik/products/qikink-tee-cyber-white.png'];

          const isSweatshirt = apiData.category === 'sweatshirt';
          const isHoodie = apiData.category?.includes('hoodie');

          const mapped: ShopProduct = {
            id: String(apiData.id || apiData.slug),
            slug: apiData.slug,
            name: apiData.name,
            category: isSweatshirt ? 'sweatshirt' : isHoodie ? 'hoodies' : 'oversized',
            categoryLabel: isSweatshirt ? 'Sweatshirt' : isHoodie ? 'Hoodies' : 'Oversized',
            price: apiData.base_price ? Math.round(apiData.base_price / 100) : 799,
            oldPrice: apiData.base_price ? Math.round((apiData.base_price / 100) * 1.35) : 1199,
            pricePaise: apiData.base_price || 79900,
            color: swatches[0]?.hex || '#141414',
            colorName: swatches[0]?.name || 'Standard',
            swatches,
            availableSizes: variantSizes,
            primaryImage: imagesList[0],
            gallery: imagesList,
            description: apiData.description || '',
            fabricSpecs: '240 GSM 100% Combed Cotton',
          };

          setProduct(mapped);
          setError(null);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Product not found');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (product.swatches && product.swatches.length > 0) {
      setSelectedColor(product.swatches[0].name);
    }
    if (product.availableSizes && product.availableSizes.length > 0) {
      setSelectedSize(
        product.availableSizes.includes('M') ? 'M' : product.availableSizes[0]
      );
    }
    setSelectedImageIndex(0);
    setQuantity(1);
  }, [product.id]);

  const incrementQuantity = () => {
    setQuantity((prev) => Math.min(prev + 1, 10));
  };

  const decrementQuantity = () => {
    setQuantity((prev) => Math.max(prev - 1, 1));
  };

  return {
    product,
    loading,
    error,
    selectedColor,
    setSelectedColor,
    selectedSize,
    setSelectedSize,
    selectedImageIndex,
    setSelectedImageIndex,
    quantity,
    incrementQuantity,
    decrementQuantity,
    setQuantity,
  };
}
