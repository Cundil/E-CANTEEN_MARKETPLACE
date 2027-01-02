'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCartStore } from '@/store/cart';
import { apiFetch, ApiError } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import type { OrderStatusResponse, PickupSettings } from '@/lib/types';

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const increment = useCartStore((s) => s.increment);
  const decrement = useCartStore((s) => s.decrement);
  const removeItem = useCartStore((s) => s.removeItem);
  const removeItemsByIds = useCartStore((s) => s.removeItemsByIds);
  const clearCart = useCartStore((s) => s.clearCart);

  const [slots, setSlots] = useState<{ id: string; label: string }[]>([
    { id: 'istirahat-1', label: 'Istirahat 1 (10.00 - 10.15 WIB)' },
    { id: 'istirahat-2', label: 'Istirahat 2 (12.00 - 12.30 WIB)' },
    { id: 'pulang', label: 'Pulang Sekolah (15.00 - 15.30 WIB)' },
  ]);
  const [pickupSlot, setPickupSlot] = useState('Istirahat 1 (10.00 - 10.15 WIB)');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [note, setNote] = useState('');

  const [touched, setTouched] = useState({ name: false, whatsapp: false });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [unavailableIds, setUnavailableIds] = useState<number[]>([]);

  useEffect(() => {
    apiFetch<PickupSettings>('/settings/pickup')
      .then((res) => {
        if (res.slots?.length) {
          setSlots(res.slots);
          setPickupSlot(res.slots[0].label);
        }
      })
      .catch(() => {});
  }, []);

  const groupedByVendor = useMemo(() => {
    const map = new Map<
      number,
      { vendorId: number; vendorName: string; items: typeof items; subtotal: number }
    >();
    for (const item of items) {
      const existing = map.get(item.vendorId);
      if (existing) {
        existing.items.push(item);
        existing.subtotal += item.harga * item.qty;
      } else {
        map.set(item.vendorId, {
          vendorId: item.vendorId,
          vendorName: item.vendorName,
          items: [item],
          subtotal: item.harga * item.qty,
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  const totalPrice = items.reduce((sum, i) => sum + i.harga * i.qty, 0);

  const nameError =
    touched.name && name.trim().length < 2
      ? 'Nama pemesan / kelas wajib diisi (min. 2 karakter).'
      : null;

  const waRegex = /^(08|628|\+628)[0-9]{8,12}$/;
  const waError =
    touched.whatsapp && !waRegex.test(whatsapp.trim())
      ? 'Nomor WhatsApp tidak valid (contoh: 081234567890).'
      : null;

  const isFormValid = name.trim().length >= 2 && waRegex.test(whatsapp.trim()) && items.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, whatsapp: true });
    setSubmitError(null);
    setUnavailableIds([]);

    if (!isFormValid) return;

    setSubmitting(true);
    try {
      const res = await apiFetch<OrderStatusResponse>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            whatsapp: whatsapp.trim(),
          },
          pickup_slot: pickupSlot,
          note: note.trim(),
          items: items.map((i) => ({ menu_id: i.menuId, qty: i.qty })),
        }),
      });

      clearCart();
      router.push(`/payment/${encodeURIComponent(res.order_code)}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        const details = err.details as {
          unavailable_items?: { menu_id: number }[];
        };
        if (details?.unavailable_items?.length) {
          setUnavailableIds(details.unavailable_items.map((u) => u.menu_id));
        }
      } else {
        setSubmitError('Gagal membuat pesanan. Periksa koneksi Anda.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary">
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-secondary pb-32 shadow-sm">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-secondary-200 bg-secondary/95 px-4 py-3 backdrop-blur-sm">
          <Link
            href="/menu"
            aria-label="Kembali ke menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-900 shadow-sm hover:bg-primary-50"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </Link>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600">
              QUICKBYTE E-CANTEEN
            </p>
            <h1 className="font-heading text-lg font-bold text-ink-900">Data & Pembayaran</h1>
          </div>
        </header>

        {items.length === 0 ? (
          <main className="px-4 pt-12">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-card">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                <ShoppingBag className="h-7 w-7" strokeWidth={1.75} />
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-ink-900">
                Keranjang masih kosong
              </h2>
              <p className="mt-1 text-xs text-ink-600">
                Pilih makanan atau minuman dari beberapa lapak sekaligus dalam satu checkout.
              </p>
              <Link
                href="/menu"
                className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary-600 px-6 text-sm font-semibold text-white hover:bg-primary-700"
              >
                Jelajahi Menu Kantin
              </Link>
            </div>
          </main>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4 px-4 pt-4">
            {submitError && (
              <div
                role="alert"
                className="rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-4 text-xs text-[#B91C1C]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold">{submitError}</p>
                    {unavailableIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          removeItemsByIds(unavailableIds);
                          setUnavailableIds([]);
                          setSubmitError(null);
                        }}
                        className="mt-2 rounded-full bg-[#B91C1C] px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Keluarkan Item Tidak Tersedia
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* PESANAN KAMU (Grouped per lapak) */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-ink-600">
                  PESANAN KAMU
                </h2>
                <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600">
                  1 Checkout • {groupedByVendor.length} Lapak
                </span>
              </div>

              <div className="mt-3 space-y-4">
                {groupedByVendor.map((group) => (
                  <div key={group.vendorId} className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.04em] text-primary-600">
                        {group.vendorName}
                      </p>
                      <p className="text-xs font-bold text-ink-900 tabular-nums">
                        Subtotal {formatRupiah(group.subtotal)}
                      </p>
                    </div>

                    {group.items.map((item) => {
                      const isBad = unavailableIds.includes(item.menuId);
                      return (
                        <div
                          key={item.menuId}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${
                            isBad
                              ? 'border-[#B91C1C] bg-[#FEE2E2]/60'
                              : 'border-[#E2E8F0] bg-secondary/40'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink-900">
                              {item.nama}
                            </p>
                            <p className="text-xs font-bold text-ink-600 tabular-nums">
                              {formatRupiah(item.harga)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => decrement(item.menuId)}
                              aria-label={`Kurangi ${item.nama}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-ink-900 hover:bg-primary-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-bold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => increment(item.menuId)}
                              aria-label={`Tambah ${item.nama}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-white hover:bg-primary-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.menuId)}
                              aria-label={`Hapus ${item.nama}`}
                              className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-ink-400 hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Slot Ambil */}
              <div className="mt-4 border-t border-[#E2E8F0] pt-4">
                <label
                  htmlFor="pickup-slot"
                  className="mb-1.5 block text-xs font-semibold text-ink-600"
                >
                  Slot Pengambilan <span aria-hidden="true">*</span>
                </label>
                <select
                  id="pickup-slot"
                  name="pickup_slot"
                  value={pickupSlot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-surface-muted px-3 text-sm font-medium text-ink-900"
                >
                  {slots.map((s) => (
                    <option key={s.id} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* DATA PEMESAN (Guest Checkout) */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
              <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-ink-600">
                DATA PEMESAN
              </h2>
              <p className="mt-0.5 text-xs text-ink-600">
                Tanpa login. Notifikasi makanan siap diambil akan dikirim ke WhatsApp Anda.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="mb-1 block text-xs font-semibold text-ink-900"
                  >
                    Nama Pemesan / Kelas <span className="text-primary-600">*</span>
                  </label>
                  <input
                    id="customer-name"
                    name="customer_name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? 'name-error' : undefined}
                    placeholder="Contoh: Hanso (XII RPL 1)"
                    className={`min-h-[48px] w-full rounded-xl border bg-surface-muted px-3.5 text-ink-900 placeholder:text-ink-400 ${
                      nameError ? 'border-[#B91C1C]' : 'border-[#E2E8F0]'
                    }`}
                  />
                  {nameError && (
                    <p id="name-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                      {nameError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="customer-wa"
                    className="mb-1 block text-xs font-semibold text-ink-900"
                  >
                    Nomor WhatsApp Aktif <span className="text-primary-600">*</span>
                  </label>
                  <input
                    id="customer-wa"
                    name="customer_whatsapp"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, whatsapp: true }))}
                    aria-invalid={Boolean(waError)}
                    aria-describedby={waError ? 'wa-error' : 'wa-hint'}
                    placeholder="081234567890"
                    className={`min-h-[48px] w-full rounded-xl border bg-surface-muted px-3.5 text-ink-900 placeholder:text-ink-400 ${
                      waError ? 'border-[#B91C1C]' : 'border-[#E2E8F0]'
                    }`}
                  />
                  {waError ? (
                    <p id="wa-error" role="alert" className="mt-1 text-xs font-medium text-[#B91C1C]">
                      {waError}
                    </p>
                  ) : (
                    <p id="wa-hint" className="mt-1 text-[11px] text-ink-600">
                      Awali dengan 08 atau 628.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="order-note"
                    className="mb-1 block text-xs font-semibold text-ink-900"
                  >
                    Catatan (Opsional)
                  </label>
                  <textarea
                    id="order-note"
                    name="note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Sambal dipisah, es sedikit"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-surface-muted p-3 text-ink-900 placeholder:text-ink-400"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-[#E0F2FE] p-3 text-[11px] leading-relaxed text-[#075985]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Data nama dan nomor WhatsApp hanya digunakan untuk konfirmasi dan notifikasi
                    pengambilan pesanan kepada lapak terkait (sesuai UU PDP).
                  </p>
                </div>
              </div>
            </section>

            {/* Metode Pembayaran */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <QrCode className="h-6 w-6" strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink-900">Payment Gateway — QRIS</p>
                    <p className="text-xs text-ink-600">
                      Midtrans Sandbox • GoPay, OVO, Dana, m-Banking
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="h-6 w-6 shrink-0 text-accent" strokeWidth={2} />
              </div>
              {groupedByVendor.length > 1 && (
                <p className="mt-3 rounded-xl bg-primary-50 px-3 py-2 text-[11px] font-medium text-primary-800">
                  Pesanan dari {groupedByVendor.length} lapak akan otomatis dipecah menjadi{' '}
                  {groupedByVendor.length} kode QRIS terpisah agar dana langsung masuk ke masing-masing penjual (0% komisi).
                </p>
              )}
            </section>

            {/* Sticky Bottom Bar */}
            <div className="fixed inset-x-0 bottom-3 z-40 mx-auto w-full max-w-[480px] px-4">
              <div className="gradient-hero flex items-center justify-between gap-3 rounded-[24px] px-4 py-3 text-white shadow-floating">
                <div>
                  <p className="text-xs font-medium text-white/85">Total Bayar</p>
                  <p className="font-heading text-xl font-extrabold tabular-nums">
                    {formatRupiah(totalPrice)}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!isFormValid || submitting}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-primary-600 shadow-sm transition-all hover:bg-primary-50 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-400"
                >
                  <QrCode className="h-4 w-4" strokeWidth={2} />
                  {submitting ? 'Membuat QRIS...' : 'Bayar QRIS'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
