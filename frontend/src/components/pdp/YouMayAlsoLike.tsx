import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

interface RecommendedProduct {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const WISHLIST_STORAGE_KEY = 'vyomik_wishlist';

export const YouMayAlsoLike: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [recommendedProducts, setRecommendedProducts] = useState<RecommendedProduct[]>([]);
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE_URL}/api/v1/products`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setRecommendedProducts(
            data.slice(0, 5).map((p: any) => ({
              id: String(p.id || p.slug),
              slug: p.slug,
              name: p.name || p.title,
              price: p.base_price ? Math.round(p.base_price / 100) : 799,
              image: p.images?.[0]?.url || p.image_url || '/images/vyomik/products/qikink-tee-cyber-white.png',
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      try {
        const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
        setWishlist(raw ? JSON.parse(raw) : []);
      } catch {
        // ignore
      }
    };
    window.addEventListener('vyomik_wishlist_updated', handleStorage);
    return () => window.removeEventListener('vyomik_wishlist_updated', handleStorage);
  }, []);

  const handleWishlistToggle = (e: React.MouseEvent, item: RecommendedProduct) => {
    e.stopPropagation();
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      const idx = list.indexOf(item.id);
      let isAdded = false;
      if (idx > -1) {
        list.splice(idx, 1);
        isAdded = false;
      } else {
        list.push(item.id);
        isAdded = true;
      }
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(list));
      setWishlist(list);
      window.dispatchEvent(new Event('vyomik_wishlist_updated'));
      toast(isAdded ? `Saved ${item.name} to wishlist` : `Removed from wishlist`);
    } catch {
      // ignore
    }
  };

  const handleProductClick = (slug: string) => {
    navigate(`/product/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (recommendedProducts.length === 0) {
    return null;
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 mt-14 sm:mt-20 pb-16 text-left">
      {/* Section Heading with Signature Orange Brush Underline */}
      <div className="mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-montserrat font-bold text-[#F4F0E8] uppercase tracking-wider inline-block relative">
          YOU MAY ALSO LIKE
          <span className="block mt-1 w-12 h-[2px] bg-[#C85A2E] rounded-full shadow-[0_0_8px_rgba(200,90,46,0.6)]" />
        </h2>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4.5">
        {recommendedProducts.map((prod) => {
          const isWishlisted = wishlist.includes(prod.id);

          return (
            <div
              key={prod.id}
              onClick={() => handleProductClick(prod.slug)}
              className="group relative flex flex-col bg-[#141414] border border-[#242321] rounded-2xl overflow-hidden hover:border-white/20 transition-all duration-300 cursor-pointer text-left"
            >
              {/* Product Image Area */}
              <div className="relative aspect-[4/5] w-full bg-[#0B0B0B] overflow-hidden">
                <img
                  src={prod.image}
                  alt={prod.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                  loading="lazy"
                />

                {/* Top Wishlist Heart Icon */}
                <button
                  type="button"
                  onClick={(e) => handleWishlistToggle(e, prod)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isWishlisted ? 'fill-[#C85A2E] text-[#C85A2E]' : 'text-current'
                    }`}
                  />
                </button>
              </div>

              {/* Product Details Area */}
              <div className="p-3 sm:p-3.5 flex flex-col justify-between flex-1">
                <h3 className="text-xs sm:text-[13px] font-montserrat font-bold text-[#F4F0E8] truncate group-hover:text-[#C85A2E] transition-colors">
                  {prod.name}
                </h3>
                <div className="mt-1 text-xs sm:text-[13px] font-montserrat font-semibold text-[#D9D1C3]">
                  ₹{prod.price.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

