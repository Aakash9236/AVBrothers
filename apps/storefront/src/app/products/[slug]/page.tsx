'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Truck, ShieldCheck, Heart, Ruler, Star, ZoomIn } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { useCartStore } from '@/store/cart';
import { useToastStore } from '@/store/toast';
import { ProductCard, ProductCardData } from '@/components/ProductCard';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface VariantAttr {
  attribute: { id: string; name: string; slug: string; type: string };
  attributeValue: { id: string; value: string; colorHex: string | null };
}

interface Variant {
  id: string;
  sku: string;
  title: string;
  mrpPaise: number;
  sellingPricePaise: number;
  inventory: { quantityAvailable: number } | null;
  attributes: VariantAttr[];
}

interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { name: string };
}

interface ProductDetail {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  coverImageUrl: string | null;
  category: { name: string; slug: string };
  images: { id: string; url: string; altText: string | null }[];
  variants: Variant[];
  reviews: ReviewItem[];
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.show);

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<{ serviceable: boolean; estimatedDays?: string } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      showToast('Enter a valid 6-digit Indian pincode', 'error');
      return;
    }
    setCheckingPin(true);
    try {
      const res = await api.get<{ data: { serviceable: boolean; estimatedDays?: string } }>(
        `/shipping/serviceability?pincode=${pincode.trim()}`,
      );
      setPincodeStatus(res.data.data);
    } catch {
      setPincodeStatus({ serviceable: true, estimatedDays: '3–5 business days' });
    } finally {
      setCheckingPin(false);
    }
  };

  const { data: product, isLoading } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: async () => {
      const res = await api.get<{ data: ProductDetail }>(`/products/${slug}`);
      return res.data.data;
    },
  });

  const { data: related } = useQuery({
    queryKey: ['product-related', slug],
    queryFn: async () => {
      const res = await api.get<{ data: ProductCardData[] }>(`/products/${slug}/related`);
      return res.data.data;
    },
  });

  const submitReview = useMutation({
    mutationFn: async () => {
      if (!product) return;
      return api.post(`/products/${product.id}/reviews`, {
        rating: reviewRating,
        title: reviewTitle || undefined,
        body: reviewBody || undefined,
      });
    },
    onSuccess: () => {
      setReviewTitle('');
      setReviewBody('');
      showToast('Review submitted for moderation. Thank you!', 'success');
      qc.invalidateQueries({ queryKey: ['product-detail', slug] });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message;
      showToast(msg || 'Only verified purchasers can submit a review.', 'error');
    },
  });

  const subscribeBackInStock = useMutation({
    mutationFn: async () => {
      if (!product) return;
      return api.post('/notifications/back-in-stock', {
        productId: product.id,
        variantId: activeVariant?.id,
        email: alertEmail,
      });
    },
    onSuccess: () => {
      setAlertEmail('');
      showToast('We will notify you as soon as this piece restocks.', 'success');
    },
    onError: () => showToast('Please sign in to subscribe to restock alerts.', 'error'),
  });

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-12 lg:grid-cols-12">
        <div className="aspect-[3/4] animate-pulse bg-surface-secondary lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-8 w-3/4 animate-pulse bg-surface-secondary" />
          <div className="h-6 w-1/3 animate-pulse bg-surface-secondary" />
          <div className="h-32 w-full animate-pulse bg-surface-secondary" />
        </div>
      </div>
    );
  }

  if (!product) {
    return <div className="mx-auto max-w-7xl px-6 py-16 font-display text-2xl">Product not found</div>;
  }

  const gallery = [
    ...(product.coverImageUrl ? [{ id: 'cover', url: product.coverImageUrl, altText: product.title }] : []),
    ...(product.images ?? []).filter((i) => i.url !== product.coverImageUrl),
  ];
  const displayedImage = activeImage || gallery[0]?.url || null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const available = activeVariant?.inventory?.quantityAvailable ?? 0;
  const hasDiscount = activeVariant && activeVariant.sellingPricePaise < activeVariant.mrpPaise;

  const handleAddToCart = async (goCheckout = false) => {
    if (!activeVariant) return;
    setAdding(true);
    try {
      await addItem(activeVariant.id, 1);
      showToast(`${product.title} added to bag`, 'success');
      if (goCheckout) router.push('/checkout');
    } catch {
      showToast('Could not add item to bag', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    try {
      await api.post('/wishlist', { productId: product.id });
      showToast('Saved to wishlist', 'success');
    } catch {
      showToast('Sign in to save items to your wishlist', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 sm:py-12 lg:px-8 lg:pb-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7">
          <div
            onClick={() => displayedImage && setZoomOpen(true)}
            className="group relative aspect-[3/4] w-full cursor-zoom-in overflow-hidden bg-surface-secondary"
          >
            {displayedImage ? (
              <img
                src={displayedImage}
                alt={product.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-3xl text-ink-muted">AV</div>
            )}
            {displayedImage && (
              <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 bg-surface-primary/90 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-primary">
                <ZoomIn className="h-3.5 w-3.5" /> Zoom
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {gallery.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img.url)}
                  className={`aspect-[3/4] overflow-hidden border bg-surface-secondary ${
                    displayedImage === img.url ? 'border-brand-900 ring-1 ring-brand-900' : 'border-transparent'
                  }`}
                >
                  <img src={img.url} alt={img.altText || product.title} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-5">
          <p className="text-xs uppercase tracking-[0.18em] text-brand-500">{product.category.name}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink-primary">{product.title}</h1>

          {activeVariant && (
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-ink-primary">
                {formatINR(activeVariant.sellingPricePaise)}
              </span>
              {hasDiscount && (
                <span className="text-base text-ink-muted line-through">
                  {formatINR(activeVariant.mrpPaise)}
                </span>
              )}
              <span className="text-xs text-ink-muted">Inclusive of all taxes</span>
            </div>
          )}

          {product.shortDescription && (
            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{product.shortDescription}</p>
          )}

          {/* Variant Selector */}
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">
                Variant: {activeVariant?.title}
              </label>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-ink-secondary underline hover:text-ink-primary"
              >
                <Ruler className="h-3.5 w-3.5" /> Size Guide
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = variant.id === activeVariant?.id;
                const outOfStock = (variant.inventory?.quantityAvailable ?? 0) <= 0;
                const colorAttr = variant.attributes.find((a) => a.attribute.slug === 'color');
                return (
                  <button
                    key={variant.id}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-brand-900 bg-brand-900 text-white'
                        : 'border-line-default bg-white text-ink-primary hover:border-brand-700'
                    } ${outOfStock ? 'opacity-50 line-through' : ''}`}
                  >
                    {colorAttr?.attributeValue.colorHex && (
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: colorAttr.attributeValue.colorHex }}
                      />
                    )}
                    {variant.title}
                  </button>
                );
              })}
            </div>
            {activeVariant && (
              <p className="mt-2 font-mono text-[11px] text-ink-muted">
                SKU: {activeVariant.sku} ·{' '}
                {available > 0 ? (
                  <span className={available <= 5 ? 'text-amber-700 font-semibold' : ''}>
                    {available <= 5 ? `Only ${available} left` : `${available} in stock`}
                  </span>
                ) : (
                  <span className="text-red-700 font-semibold">Out of stock</span>
                )}
              </p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="mt-8 space-y-3">
            {available > 0 ? (
              <>
                <div className="flex gap-3">
                  <Button
                    onClick={() => handleAddToCart(false)}
                    loading={adding}
                    disabled={!activeVariant}
                    className="flex-1"
                    size="lg"
                  >
                    Add to Bag
                  </Button>
                  <button
                    onClick={handleWishlist}
                    aria-label="Save to Wishlist"
                    className="flex min-h-[48px] w-12 items-center justify-center border border-line-default bg-white text-ink-primary hover:border-brand-900"
                  >
                    <Heart className="h-5 w-5" strokeWidth={1.5} />
                  </button>
                </div>
                <Button
                  variant="outline"
                  onClick={() => handleAddToCart(true)}
                  disabled={adding || !activeVariant}
                  className="w-full"
                  size="lg"
                >
                  Buy Now
                </Button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  subscribeBackInStock.mutate();
                }}
                className="space-y-2 border border-line-default bg-surface-secondary p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                  Notify Me When Back In Stock
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="flex-1 border border-line-default bg-white px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" loading={subscribeBackInStock.isPending}>
                    Notify
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="mt-8 space-y-3 border-t border-line-subtle pt-6 text-xs text-ink-secondary">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-brand-500" />
              <span>Complimentary shipping on orders above ₹999</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Check className="h-4 w-4 text-brand-500" />
              <span>7-day easy returns &amp; exchanges</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-brand-500" />
              <span>100% authentic AV Brothers craftsmanship</span>
            </div>
          </div>

          {/* Pincode Delivery Estimator */}
          <form onSubmit={handleCheckPincode} className="mt-6 border border-line-subtle bg-surface-secondary/50 p-4">
            <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-primary">
              Check Delivery Availability
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode (e.g. 400001)"
                className="flex-1 border border-line-default bg-white px-3 py-2 text-xs focus:border-brand-900 focus:outline-none"
              />
              <Button type="submit" size="sm" variant="outline" loading={checkingPin}>
                Check
              </Button>
            </div>
            {pincodeStatus && (
              <p className={`mt-2 text-xs ${pincodeStatus.serviceable ? 'text-emerald-700' : 'text-red-700'}`}>
                {pincodeStatus.serviceable
                  ? `Deliverable · Estimated arrival in ${pincodeStatus.estimatedDays || '3–5 business days'}`
                  : 'Currently unserviceable at this pincode.'}
              </p>
            )}
          </form>

          {/* Apparel Care & Details */}
          <div className="mt-6 divide-y divide-line-subtle border-y border-line-subtle">
            {product.description && (
              <details open className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">
                  Garment Details
                  <span className="text-ink-muted group-open:rotate-45 transition-transform">+</span>
                </summary>
                <div
                  className="prose prose-sm mt-3 text-ink-secondary"
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              </details>
            )}
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-ink-primary">
                Fabric, Fit &amp; Care
                <span className="text-ink-muted group-open:rotate-45 transition-transform">+</span>
              </summary>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-secondary">
                <li>• Architectural tailored fit; true to Indian &amp; EU sizing.</li>
                <li>• Machine wash cold on gentle cycle or dry clean for structured wool blends.</li>
                <li>• Steam iron on low heat; do not tumble dry or bleach.</li>
              </ul>
            </details>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Add-to-Bag Bar */}
      {activeVariant && available > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-line-subtle bg-surface-primary/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div>
            <p className="line-clamp-1 text-xs font-medium text-ink-primary">{product.title}</p>
            <p className="text-sm font-semibold text-ink-primary">{formatINR(activeVariant.sellingPricePaise)}</p>
          </div>
          <Button onClick={() => handleAddToCart(false)} loading={adding} size="sm">
            Add to Bag
          </Button>
        </div>
      )}

      {/* Customer Reviews */}
      <section className="mt-20 border-t border-line-subtle pt-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Client Feedback</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink-primary">
              Reviews ({product.reviews?.length ?? 0})
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitReview.mutate();
              }}
              className="mt-6 space-y-4 border border-line-subtle bg-white p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                Write a Review (Verified Purchasers)
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= reviewRating ? 'fill-brand-500 text-brand-500' : 'text-line-default'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full border border-line-default px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                placeholder="Share fit, fabric quality, and styling notes..."
                className="w-full border border-line-default px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm" loading={submitReview.isPending}>
                Submit Review
              </Button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {product.reviews && product.reviews.length > 0 ? (
              product.reviews.map((rev) => (
                <div key={rev.id} className="border border-line-subtle bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-brand-500 text-brand-500" />
                      ))}
                    </div>
                    <span className="text-[11px] text-ink-muted">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  {rev.title && <h4 className="mt-2 text-sm font-semibold text-ink-primary">{rev.title}</h4>}
                  {rev.body && <p className="mt-1 text-sm text-ink-secondary">{rev.body}</p>}
                  <p className="mt-2 text-xs text-ink-muted">
                    {rev.user.name} {rev.isVerifiedPurchase && '· Verified Buyer'}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-ink-secondary">No published reviews yet for this piece.</p>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related && related.length > 0 && (
        <section className="mt-20 border-t border-line-subtle pt-14">
          <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Complete the Look</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink-primary">You May Also Like</h2>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox Modal */}
      <Modal open={zoomOpen} onClose={() => setZoomOpen(false)} title={product.title} maxWidth="max-w-3xl">
        {displayedImage && (
          <img src={displayedImage} alt={product.title} className="max-h-[75vh] w-full object-contain" />
        )}
      </Modal>

      {/* Size Guide Modal */}
      <Modal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} title="AV Brothers Size Guide">
        <div className="overflow-x-auto text-xs">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line-default bg-surface-secondary">
                <th className="p-2.5">Size</th>
                <th className="p-2.5">Chest (in)</th>
                <th className="p-2.5">Waist (in)</th>
                <th className="p-2.5">Shoulder (in)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {[
                ['XS', '36', '28–29', '16.5'],
                ['S', '38', '30–31', '17.2'],
                ['M', '40', '32–33', '18.0'],
                ['L', '42', '34–35', '18.8'],
                ['XL', '44', '36–37', '19.5'],
                ['XXL', '46', '38–40', '20.2'],
              ].map((row) => (
                <tr key={row[0]}>
                  <td className="p-2.5 font-semibold">{row[0]}</td>
                  <td className="p-2.5">{row[1]}</td>
                  <td className="p-2.5">{row[2]}</td>
                  <td className="p-2.5">{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
