'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Store,
  UtensilsCrossed,
  ChevronRight,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Category, MenuItem, PickupSettings, VendorPublic } from '@/lib/types';
import { CategoryStrip } from '@/components/buyer/CategoryStrip';
import { MenuCard } from '@/components/buyer/MenuCard';
import { FloatingCartBar } from '@/components/buyer/FloatingCartBar';

export default function HomePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [pickup, setPickup] = useState<PickupSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [popularMenus, setPopularMenus] = useState<MenuItem[]>([]);
  const [vendors, setVendors] = useState<VendorPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<PickupSettings>('/settings/pickup'),
      apiFetch<Category[]>('/categories'),
      apiFetch<MenuItem[]>('/menus/popular'),
      apiFetch<VendorPublic[]>('/vendors'),
    ])
      .then(([p, c, m, v]) => {
        if (!active) return;
        setPickup(p);
        setCategories(c);
        setPopularMenus(m);
        setVendors(v);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat katalog kantin.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/menu?q=${encodeURIComponent(q)}` : '/menu');
  };

  return (
    <div className="min-h-screen bg-secondary">
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-secondary pb-28 shadow-sm">
        {/* Hero Header Gradien Crimson */}
        <header className="gradient-hero relative overflow-hidden rounded-b-[24px] px-4 pb-10 pt-5 text-white shadow-card">
          <div className="flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider backdrop-blur-sm">
              <UtensilsCrossed className="h-3.5 w-3.5" strokeWidth={2} />
              QUICKBYTE E-CANTEEN
            </span>
          </div>

          <div className="mt-4">
            <h1 className="font-heading text-[28px] font-extrabold leading-[34px] tracking-tight">
              Mau makan apa
              <br />
              hari ini?
            </h1>
            <p className="mt-1 text-xs font-medium text-white/85">
              {pickup?.schoolName || 'SMK Rajapolah'} • Pesan cepat tanpa login
            </p>
          </div>

          {/* Search Bar with overlapping Hero Plate illustration (matching reference) */}
          <search className="relative mt-5 block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <label htmlFor="home-search" className="sr-only">
                Cari menu atau lapak
              </label>
              <img
                src="/icons/search.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-8 w-8 -translate-y-[46%] object-contain"
              />
              <input
                id="home-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu atau Lapak..."
                enterKeyHint="search"
                autoCorrect="off"
                className="h-12 w-[calc(100%-22px)] rounded-full bg-white pl-[52px] pr-24 text-sm text-ink-900 placeholder:text-ink-400 shadow-sm"
              />
            </form>
            <img
              src="/icons/hero-plate.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-5 top-1/2 z-10 h-[148px] w-[148px] -translate-y-1/2 object-contain drop-shadow-md"
            />
          </search>
        </header>

        <main className="space-y-6 px-4 pt-5">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-4 text-sm text-[#B91C1C]"
            >
              <p className="font-semibold">Koneksi ke server belum aktif</p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          )}

          {/* Kategori */}
          <section aria-labelledby="kategori-heading">
            <h2 id="kategori-heading" className="mb-3 font-heading text-base font-bold text-ink-900">
              Kategori
            </h2>
            <CategoryStrip
              categories={categories}
              selected="semua"
              onSelect={(slug) =>
                router.push(slug === 'semua' ? '/menu' : `/menu?category=${slug}`)
              }
            />
          </section>

          {/* Banner Jam Pick-Up */}
          <section
            aria-label="Informasi Jam Pick-Up"
            className="gradient-hero rounded-2xl p-4 text-white shadow-card"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
              <Clock className="h-3.5 w-3.5" strokeWidth={2} />
              {pickup?.bannerTitle || 'JAM PICK-UP'}
            </div>
            <p className="mt-1 font-heading text-lg font-extrabold leading-snug">
              {pickup?.activeSlotLabel || 'Istirahat 1 (10.00 - 10.15 WIB)'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/90">
              {pickup?.bannerSubtitle ||
                'Pilih menu favoritmu sekarang, ambil saat istirahat tanpa antre!'}
            </p>
          </section>

          {/* Terlaris di SMK Rajapolah */}
          <section aria-labelledby="terlaris-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="terlaris-heading"
                className="flex items-center gap-1.5 font-heading text-base font-bold text-ink-900"
              >
                <img
                  src="/icons/apiterlaris.png"
                  alt=""
                  aria-hidden="true"
                  className="h-5 w-5 object-contain"
                />
                TERLARIS DI SMK RAJAPOLAH
              </h2>
              <Link
                href="/menu"
                className="inline-flex items-center text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                Lihat Semua
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="flex gap-3 overflow-hidden">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-56 w-[172px] shrink-0 animate-pulse rounded-2xl bg-secondary-200"
                  />
                ))}
              </div>
            ) : (
              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                {popularMenus.map((menu) => (
                  <MenuCard key={menu.id} menu={menu} compact />
                ))}
              </div>
            )}
          </section>

          {/* Pilih Lapak */}
          <section aria-labelledby="lapak-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="lapak-heading" className="font-heading text-base font-bold text-ink-900">
                Pilih Lapak
              </h2>
              <span className="text-xs font-medium text-ink-600">
                {vendors.length} Lapak Aktif
              </span>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {vendors.map((vendor) => (
                  <Link
                    key={vendor.id}
                    href={`/menu?vendor_id=${vendor.id}`}
                    className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-card transition-transform hover:border-primary-100 active:scale-[0.99]"
                  >
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-primary-50">
                      {vendor.fotoUrl ? (
                        <img
                          src={vendor.fotoUrl}
                          alt={vendor.namaLapak}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-primary-600">
                          <Store className="h-6 w-6" strokeWidth={1.75} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-sm font-bold text-primary-600">
                        {vendor.namaLapak}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-600">
                        {vendor.menuCount} Menu •{' '}
                        {vendor.paymentMode === 'dynamic' ? 'QRIS Midtrans' : 'QRIS Statis'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-semibold text-[#15803D]">
                      Buka
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      <FloatingCartBar />
    </div>
  );
}
