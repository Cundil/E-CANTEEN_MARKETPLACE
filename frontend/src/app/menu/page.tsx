'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, UtensilsCrossed } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Category, MenuItem, VendorPublic } from '@/lib/types';
import { CategoryStrip } from '@/components/buyer/CategoryStrip';
import { MenuCard } from '@/components/buyer/MenuCard';
import { FloatingCartBar } from '@/components/buyer/FloatingCartBar';

function MenuCatalogContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'semua';
  const initialVendor = searchParams.get('vendor_id') || '';
  const initialQuery = searchParams.get('q') || '';

  const [category, setCategory] = useState(initialCategory);
  const [vendorId, setVendorId] = useState(initialVendor);
  const [query, setQuery] = useState(initialQuery);

  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<VendorPublic[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<Category[]>('/categories'),
      apiFetch<VendorPublic[]>('/vendors'),
    ])
      .then(([c, v]) => {
        setCategories(c);
        setVendors(v);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (category && category !== 'semua') params.set('category', category);
    if (vendorId) params.set('vendor_id', vendorId);
    if (query.trim()) params.set('q', query.trim());

    const timer = setTimeout(() => {
      apiFetch<MenuItem[]>(`/menus?${params.toString()}`)
        .then((data) => {
          if (active) setMenus(data);
        })
        .catch(() => {
          if (active) setMenus([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, vendorId, query]);

  return (
    <div className="min-h-screen bg-secondary">
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-secondary pb-28 shadow-sm">
        <header className="sticky top-0 z-30 border-b border-secondary-200 bg-secondary/95 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-900 shadow-sm hover:bg-primary-50"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </Link>
            <h1 className="font-heading text-lg font-bold text-ink-900">Menu Kantin</h1>
          </div>

          <search className="mt-3 block">
            <div className="relative">
              <label htmlFor="catalog-search" className="sr-only">
                Cari menu
              </label>
              <img
                src="/icons/search.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-7 w-7 -translate-y-[46%] object-contain"
              />
              <input
                id="catalog-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nasi, soto, es teh, atau lapak..."
                autoCorrect="off"
                className="h-11 w-full rounded-full border border-[#E2E8F0] bg-white pl-12 pr-4 text-sm text-ink-900 placeholder:text-ink-400"
              />
            </div>
          </search>
        </header>

        <main className="space-y-5 px-4 pt-4">
          <CategoryStrip categories={categories} selected={category} onSelect={setCategory} />

          {/* Filter Lapak */}
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-base font-bold text-ink-900">Pilihan Menu</h2>
            <div className="w-48">
              <label htmlFor="vendor-filter" className="sr-only">
                Filter berdasarkan lapak
              </label>
              <select
                id="vendor-filter"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="h-10 w-full rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-ink-900"
              >
                <option value="">Semua Lapak</option>
                {vendors.map((v) => (
                  <option key={v.id} value={String(v.id)}>
                    {v.namaLapak}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid Menu 2 Kolom */}
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-2xl bg-secondary-200" />
              ))}
            </div>
          ) : menus.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center shadow-card">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                <UtensilsCrossed className="h-7 w-7" strokeWidth={1.75} />
              </div>
              <p className="mt-3 font-heading text-base font-bold text-ink-900">
                Menu tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-ink-600">
                Coba ganti kata kunci pencarian atau pilih kategori lainnya.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('semua');
                  setVendorId('');
                  setQuery('');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-primary-600 px-5 text-xs font-semibold text-white hover:bg-primary-700"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {menus.map((menu) => (
                <MenuCard key={menu.id} menu={menu} />
              ))}
            </div>
          )}
        </main>
      </div>

      <FloatingCartBar />
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-secondary text-sm text-ink-600">
          Memuat katalog menu...
        </div>
      }
    >
      <MenuCatalogContent />
    </Suspense>
  );
}
