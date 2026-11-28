'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Truck, ShieldCheck, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { ProductCard, ProductCardData } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@av/ui';

interface HomepageSection {
  id: string;
  type:
    | 'HERO_BANNER'
    | 'PROMO_BANNER'
    | 'FEATURED_CATEGORIES'
    | 'FEATURED_PRODUCTS'
    | 'NEW_ARRIVALS'
    | 'TRENDING'
    | 'COLLECTION_SPOTLIGHT'
    | 'CUSTOM_HTML';
  title: string | null;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  imageUrl: string | null;
  customHtml?: string | null;
  products?: { product: ProductCardData }[];
  categories?: { category: { id: string; name: string; slug: string; imageUrl?: string | null } }[];
}

const DEFAULT_CATEGORIES = [
  {
    title: 'Menswear',
    slug: 'men',
    img: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&q=80',
  },
  {
    title: 'Womenswear',
    slug: 'women',
    img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
  },
  {
    title: 'Kids & Essentials',
    slug: 'kids',
    img: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800&q=80',
  },
];

export default function HomePage() {
  const { data: sections } = useQuery({
    queryKey: ['cms-homepage'],
    queryFn: async () => {
      const res = await api.get<{ data: HomepageSection[] }>('/cms/homepage');
      return res.data.data;
    },
  });

  const { data: newArrivals, isLoading: loadingNew } = useQuery({
    queryKey: ['new-arrivals'],
    queryFn: async () => {
      const res = await api.get<{ data: ProductCardData[] }>('/products/new-arrivals?limit=4');
      return res.data.data;
    },
  });

  const { data: featured } = useQuery({
    queryKey: ['featured-products'],
    queryFn: async () => {
      const res = await api.get<{ data: ProductCardData[] }>('/products/featured?limit=4');
      return res.data.data;
    },
  });

  const { data: bestSellers, isLoading: loadingBest } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: async () => {
      const res = await api.get<{ data: ProductCardData[] }>('/products/best-sellers?limit=4');
      return res.data.data;
    },
  });

  const hero = sections?.find((s) => s.type === 'HERO_BANNER') ?? {
    id: 'fallback-hero',
    type: 'HERO_BANNER' as const,
    title: 'Autumn / Winter Collection',
    subtitle: 'Architectural silhouettes crafted in heavyweight organic cotton & brushed wool.',
    ctaText: 'Explore Collection',
    ctaLink: '/products',
    imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600&q=85',
  };

  const extraCmsSections = sections?.filter((s) => s.type !== 'HERO_BANNER') ?? [];
  const hasCmsCategories = extraCmsSections.some((s) => s.type === 'FEATURED_CATEGORIES');
  const hasCmsNewArrivals = extraCmsSections.some((s) => s.type === 'NEW_ARRIVALS');

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative h-[72vh] min-h-[460px] w-full overflow-hidden bg-[#0F0E0C] sm:h-[82vh] sm:min-h-[540px]">
        {hero.imageUrl && (
          <img
            src={hero.imageUrl}
            alt={hero.title || 'AV Brothers'}
            className="h-full w-full object-cover opacity-75"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute inset-0 mx-auto flex max-w-7xl flex-col justify-end px-6 pb-16 sm:pb-24">
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-[#C5A059]">
            AV Brothers — Signature Line
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-[1.08] text-white sm:text-6xl">
            {hero.title}
          </h1>
          {hero.subtitle && (
            <p className="mt-4 max-w-xl text-base text-brand-100/90 sm:text-lg">{hero.subtitle}</p>
          )}
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href={hero.ctaLink || '/products'}
              className="inline-flex items-center gap-2 bg-surface-primary px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand-900 transition-colors hover:bg-brand-100"
            >
              {hero.ctaText || 'Explore Collection'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/products?newArrival=true"
              className="inline-flex items-center gap-2 border border-white/60 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/10"
            >
              New Arrivals
            </Link>
          </div>
        </div>
      </section>

      {/* Trust & Service Highlights */}
      <section className="border-b border-line-subtle bg-surface-secondary/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-line-subtle px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 py-5 sm:pr-6">
            <Truck className="h-5 w-5 text-brand-500" strokeWidth={1.5} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-primary">
                Pan-India Complimentary Delivery
              </p>
              <p className="text-xs text-ink-secondary">Free express shipping on orders above ₹999</p>
            </div>
          </div>
          <div className="flex items-center gap-3 py-5 sm:px-6">
            <RefreshCw className="h-5 w-5 text-brand-500" strokeWidth={1.5} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-primary">
                7-Day Easy Exchanges
              </p>
              <p className="text-xs text-ink-secondary">Hassle-free doorstep pickup &amp; size swaps</p>
            </div>
          </div>
          <div className="flex items-center gap-3 py-5 sm:pl-6">
            <ShieldCheck className="h-5 w-5 text-brand-500" strokeWidth={1.5} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-primary">
                AV Brothers Craftsmanship
              </p>
              <p className="text-xs text-ink-secondary">260+ GSM organic cottons &amp; Italian wool blends</p>
            </div>
          </div>
        </div>
      </section>

      {/* Fallback Categories if CMS has none */}
      {!hasCmsCategories && (
        <section className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Collections</p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-ink-primary">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium uppercase tracking-[0.15em] text-ink-secondary hover:text-ink-primary"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {DEFAULT_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/products?category=${cat.slug}`}
                className="group relative aspect-[4/5] overflow-hidden bg-surface-secondary"
              >
                <img
                  src={cat.img}
                  alt={cat.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                <div className="absolute bottom-6 left-6 text-white">
                  <h3 className="font-display text-2xl font-semibold">{cat.title}</h3>
                  <span className="mt-1 inline-block text-xs uppercase tracking-[0.15em] text-brand-200">
                    Explore →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Dynamic CMS Sections */}
      {extraCmsSections.map((section) => {
        if (section.type === 'FEATURED_CATEGORIES') {
          const cats = section.categories?.length
            ? section.categories.map((c) => ({
                title: c.category.name,
                slug: c.category.slug,
                img:
                  c.category.imageUrl ||
                  'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&q=80',
              }))
            : DEFAULT_CATEGORIES;

          return (
            <section key={section.id} className="mx-auto max-w-7xl px-6 py-20">
              <div className="mb-10 flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Collections</p>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-ink-primary">
                    {section.title || 'Shop by Category'}
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="text-xs font-medium uppercase tracking-[0.15em] text-ink-secondary hover:text-ink-primary"
                >
                  View All →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {cats.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/products?category=${cat.slug}`}
                    className="group relative aspect-[4/5] overflow-hidden bg-surface-secondary"
                  >
                    <img
                      src={cat.img}
                      alt={cat.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                    <div className="absolute bottom-6 left-6 text-white">
                      <h3 className="font-display text-2xl font-semibold">{cat.title}</h3>
                      <span className="mt-1 inline-block text-xs uppercase tracking-[0.15em] text-brand-200">
                        Explore →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === 'PROMO_BANNER' || section.type === 'COLLECTION_SPOTLIGHT') {
          return (
            <section key={section.id} className="mx-auto max-w-7xl px-6 py-12">
              <div className="relative overflow-hidden bg-[#0F0E0C] px-8 py-16 text-white sm:px-14">
                {section.imageUrl && (
                  <img
                    src={section.imageUrl}
                    alt={section.title || 'Campaign'}
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                )}
                <div className="relative z-10 max-w-xl">
                  <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059]">Editorial Feature</p>
                  <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{section.title}</h2>
                  {section.subtitle && (
                    <p className="mt-3 text-sm text-brand-100/90">{section.subtitle}</p>
                  )}
                  <Link
                    href={section.ctaLink || '/products'}
                    className="mt-6 inline-block bg-surface-primary px-7 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-brand-900 hover:bg-brand-100"
                  >
                    {section.ctaText || 'Discover'}
                  </Link>
                </div>
              </div>
            </section>
          );
        }

        if (section.type === 'CUSTOM_HTML' && section.customHtml) {
          return (
            <section
              key={section.id}
              className="mx-auto max-w-7xl px-6 py-12"
              dangerouslySetInnerHTML={{ __html: section.customHtml }}
            />
          );
        }

        const list =
          section.products && section.products.length > 0
            ? section.products.map((p) => p.product)
            : section.type === 'NEW_ARRIVALS'
              ? newArrivals
              : featured;

        return (
          <section key={section.id} className="bg-surface-secondary py-20">
            <div className="mx-auto max-w-7xl px-6">
              <div className="mb-10 flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Curated Edit</p>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-ink-primary">
                    {section.title || 'New Arrivals'}
                  </h2>
                </div>
                <Link
                  href={section.ctaLink || '/products?newArrival=true'}
                  className="text-xs font-medium uppercase tracking-[0.15em] text-ink-secondary hover:text-ink-primary"
                >
                  {section.ctaText || 'View All →'}
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {!list
                  ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                  : list.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </section>
        );
      })}

      {/* Fallback New Arrivals if CMS didn't include it */}
      {!hasCmsNewArrivals && (
        <section className="bg-surface-secondary py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-10 flex items-end justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Just Landed</p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-ink-primary">
                  New Arrivals
                </h2>
              </div>
              <Link
                href="/products?newArrival=true"
                className="text-xs font-medium uppercase tracking-[0.15em] text-ink-secondary hover:text-ink-primary"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {loadingNew
                ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                : newArrivals?.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8 flex items-end justify-between sm:mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-brand-500">Most Coveted</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink-primary sm:text-3xl">Best Sellers</h2>
          </div>
          <Link
            href="/products?bestSeller=true"
            className="text-xs font-medium uppercase tracking-[0.15em] text-ink-secondary hover:text-ink-primary"
          >
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {loadingBest
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : bestSellers?.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* AV Brothers Editorial Manifesto */}
      <section className="border-t border-line-subtle bg-[#0F0E0C] px-6 py-20 text-center text-[#FAF8F4]">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C5A059]">
            The House of AV Brothers
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
            Tailored for Permanence, Not Seasons
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-brand-100/80">
            Every AV Brothers garment is cut from combed organic cottons, breathable Belgian-Indian
            linens, and brushed merino blends—finished with architectural precision.
          </p>
          <Link
            href="/about"
            className="mt-8 inline-block border border-[#C5A059] px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#C5A059] transition-colors hover:bg-[#C5A059] hover:text-[#0F0E0C]"
          >
            Discover Our Craft
          </Link>
        </div>
      </section>
    </div>
  );
}
