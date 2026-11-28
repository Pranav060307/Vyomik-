import React, { useState, useEffect } from 'react';
import {
  Plus,
  Layers,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Trash2,
  Info,
} from 'lucide-react';
import { DataTable, Column } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { AdminProduct } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [createSubmitting, setCreateSubmitting] = useState<boolean>(false);
  const [createFeedback, setCreateFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCategory, setNewCategory] = useState<'oversized' | 'sweatshirt' | 'hoodies'>('oversized');
  const [newPriceINR, setNewPriceINR] = useState('799');
  const [newImageUrl, setNewImageUrl] = useState('/images/vyomik/products/qikink-tee-cyber-white.png');
  const [newQikinkSkuPrefix, setNewQikinkSkuPrefix] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newColors, setNewColors] = useState('Black');

  const fetchLiveProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/products`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const mapped: AdminProduct[] = data.map((p: any) => ({
            id: String(p.id || p.slug),
            slug: p.slug,
            title: p.name || p.title,
            description: p.description || '',
            category: p.category === 'sweatshirt' ? 'sweatshirt' : p.category?.includes('hoodie') ? 'hoodies' : 'oversized',
            basePricePaise: p.base_price || 79900,
            isActive: p.is_active ?? true,
            featured: Boolean(p.featured),
            images: p.images?.map((im: any) => im.url || im) || ['/images/vyomik/products/qikink-tee-cyber-white.png'],
            fabricGsm: p.fabric_gsm || 240,
            fabricComposition: p.fabric_composition || '100% Cotton',
            createdAt: p.created_at || '',
            updatedAt: p.updated_at || '',
            variants: (p.variants || []).map((v: any) => ({
              id: String(v.id || v.sku),
              sku: v.sku || v.product_sku || v.store_sku || '',
              size: v.size || 'M',
              color: v.color || 'Standard',
              pricePaise: v.price || v.price_paise || p.base_price || 79900,
              inStock: v.is_active ?? v.in_stock ?? true,
            })),
          }));
          setProducts(mapped);
        }
      }
    } catch (err) {
      console.error('Failed to fetch products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveProducts();
  }, []);

  const handleTitleChange = (val: string) => {
    setNewTitle(val);
    const generatedSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    setNewSlug(generatedSlug);
  };

  const handleDeleteProduct = async (slug: string, title: string) => {
    if (!window.confirm(`Delete "${title}" permanently from the store?`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/products/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.slug !== slug));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.detail || 'Failed to delete product.');
      }
    } catch {
      alert('Network error while deleting product.');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSlug.trim()) {
      setCreateFeedback({ type: 'error', message: 'Title and URL slug are mandatory fields.' });
      return;
    }

    setCreateSubmitting(true);
    setCreateFeedback(null);

    const pricePaise = Math.max(100, Math.round((parseFloat(newPriceINR) || 799) * 100));
    const sizes = ['S', 'M', 'L', 'XL'];
    const colorsList = newColors.split(',').map((c) => c.trim()).filter(Boolean);
    const activeColors = colorsList.length > 0 ? colorsList : ['Standard'];
    const skuBase = newQikinkSkuPrefix.trim() || `VYO-${newCategory.substring(0, 4).toUpperCase()}`;

    const variantsPayload = sizes.flatMap((sz) =>
      activeColors.map((col) => {
        const fullSku = `${skuBase}-${sz}`;
        return {
          size: sz,
          color: col,
          price: pricePaise,
          store_sku: fullSku,
          product_sku: fullSku,
        };
      })
    );

    const payload = {
      slug: newSlug.trim(),
      name: newTitle.trim(),
      description: newDescription.trim() || `${newTitle.trim()} crafted for premium daily comfort.`,
      category: newCategory,
      base_price: pricePaise,
      image_url: newImageUrl.trim() || '/images/vyomik/products/qikink-tee-cyber-white.png',
      variants: variantsPayload,
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setCreateFeedback({
          type: 'success',
          message: `Product "${newTitle}" published directly to live catalog.`,
        });
        setNewTitle('');
        setNewSlug('');
        setNewDescription('');
        setNewQikinkSkuPrefix('');
        setTimeout(() => {
          setIsModalOpen(false);
          setCreateFeedback(null);
          fetchLiveProducts();
        }, 900);
      } else {
        const err = await res.json().catch(() => ({}));
        setCreateFeedback({
          type: 'error',
          message: err.detail || `Server rejected product (HTTP ${res.status}).`,
        });
      }
    } catch {
      setCreateFeedback({
        type: 'error',
        message: 'Could not communicate with backend products API.',
      });
    } finally {
      setCreateSubmitting(false);
    }
  };

  const columns: Column<AdminProduct>[] = [
    {
      key: 'title',
      header: 'Product',
      render: (p) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0B0B0B] border border-[#242321] overflow-hidden shrink-0 flex items-center justify-center">
            {p.images[0] ? (
              <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
            ) : (
              <Layers className="w-4 h-4 text-[#716B63]" />
            )}
          </div>
          <div>
            <div className="font-bold text-[#F4F0E8]">{p.title}</div>
            <div className="text-[11px] text-[#716B63]">/{p.slug}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => <span className="uppercase text-[#A8A29E] font-semibold">{p.category}</span>,
    },
    {
      key: 'basePricePaise',
      header: 'Price (INR)',
      align: 'right',
      render: (p) => (
        <span className="font-bold text-[#F4F0E8]">
          ₹{(p.basePricePaise / 100).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'variants',
      header: 'Qikink SKUs',
      align: 'center',
      render: (p) => (
        <span className="text-xs text-[#A8A29E] font-medium">
          {p.variants?.length || 0} SKUs
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (p) => <StatusBadge status={p.isActive ? 'in_stock' : 'out_of_stock'} label={p.isActive ? 'ACTIVE' : 'DRAFT'} />,
    },
    {
      key: 'slug',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-3">
          <a
            href={`/product/${p.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A2E] hover:underline"
          >
            <span>View</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => handleDeleteProduct(p.slug, p.title)}
            className="p-1.5 text-[#716B63] hover:text-[#D47984] transition-colors cursor-pointer"
            title="Delete product"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 font-montserrat">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-[0.24em] text-[#C85A2E] block mb-1">
            CATALOG MANAGEMENT
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0E8]">
            Product Catalog (PIM)<span className="text-[#C85A2E]">.</span>
          </h1>
          <p className="text-xs text-[#A8A29E] mt-1">
            Manage live products, variant matrices & Qikink Sandbox/Live SKUs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchLiveProducts}
            className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#141414] hover:bg-[#1C1A18] border border-[#242321] rounded-xl text-xs font-semibold text-[#D9D1C3] hover:text-[#F4F0E8] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#C85A2E]' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#C85A2E] hover:bg-[#a64720] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Product</span>
          </button>
        </div>
      </div>

      {/* Qikink API Info Banner */}
      <div className="p-4 bg-[#141414] border border-[#242321] rounded-2xl flex items-start gap-3 text-xs text-[#A8A29E]">
        <Info className="w-4 h-4 text-[#C85A2E] shrink-0 mt-0.5" />
        <div>
          <span className="text-[#F4F0E8] font-semibold">Qikink Custom API Note:</span> Qikink Sandbox &amp; Live APIs only expose order endpoints (not a product-listing endpoint). Add your Qikink products here with their exact <code className="text-[#C85A2E]">Qikink SKU</code> so they appear on the storefront and auto-dispatch to Qikink at checkout.
        </div>
      </div>

      {/* Catalog Table */}
      <DataTable
        columns={columns}
        data={products}
        searchKey={(p) => `${p.title} ${p.slug} ${p.category}`}
        searchPlaceholder="Filter products by title, slug, or category..."
      />

      {/* Create Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#141414] border border-[#242321] rounded-2xl p-6 sm:p-8 shadow-2xl relative font-montserrat">
            <div className="flex items-center justify-between pb-4 border-b border-[#242321]">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#C85A2E]">
                  CATALOG ENTRY
                </span>
                <h3 className="text-xl font-bold text-[#F4F0E8] mt-0.5">New Qikink Product</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-[#716B63] hover:text-[#F4F0E8] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createFeedback && (
              <div
                className={`mt-4 p-3.5 rounded-xl text-xs flex items-center gap-2 ${
                  createFeedback.type === 'success'
                    ? 'bg-[#162116] border border-[#233823] text-[#86C286]'
                    : 'bg-[#261517] border border-[#48282D] text-[#D47984]'
                }`}
              >
                {createFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#86C286] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#D47984] shrink-0" />
                )}
                <span>{createFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleCreateProduct} className="mt-5 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">Product Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Heavyweight Minimalist Hoodie"
                  className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-sm text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="heavyweight-hoodie"
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">Price (INR)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newPriceINR}
                    onChange={(e) => setNewPriceINR(e.target.value)}
                    placeholder="799"
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] outline-none cursor-pointer"
                  >
                    <option value="oversized">Oversized</option>
                    <option value="sweatshirt">Sweatshirt</option>
                    <option value="hoodies">Hoodies</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">Qikink SKU Prefix</label>
                  <input
                    type="text"
                    value={newQikinkSkuPrefix}
                    onChange={(e) => setNewQikinkSkuPrefix(e.target.value)}
                    placeholder="e.g. UOsMRnHs-Blk"
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">
                    Colors (comma separated)
                  </label>
                  <input
                    type="text"
                    value={newColors}
                    onChange={(e) => setNewColors(e.target.value)}
                    placeholder="Black, White"
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">
                    Product Image URL
                  </label>
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="/images/vyomik/products/..."
                    className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D9D1C3] mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Crafted from premium 100% combed cotton..."
                  className="w-full bg-[#0B0B0B] border border-[#242321] focus:border-[#C85A2E] rounded-xl px-4 py-3 text-xs text-[#F4F0E8] placeholder:text-[#716B63] outline-none resize-none transition-colors"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-[#0B0B0B] hover:bg-[#1C1A18] border border-[#242321] rounded-xl text-xs font-semibold text-[#A8A29E] hover:text-[#F4F0E8] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="px-5 py-2.5 bg-[#C85A2E] hover:bg-[#a64720] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {createSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Publish to Catalog</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
