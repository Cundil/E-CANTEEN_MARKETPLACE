'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  RefreshCw,
  ThumbsUp,
  AlertTriangle,
} from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';
import { formatCountdown, formatRupiah } from '@/lib/format';
import type { OrderPaymentItem, OrderStatusResponse } from '@/lib/types';
import { PaymentStatusBadge } from '@/components/ui/StatusBadge';

function QrisVendorCard({
  orderCode,
  customerName,
  payment,
  nowMs,
}: {
  orderCode: string;
  customerName: string;
  payment: OrderPaymentItem;
  nowMs: number;
}) {
  const secondsLeft = Math.max(
    0,
    Math.floor((new Date(payment.expires_at).getTime() - nowMs) / 1000)
  );

  const timerTone =
    secondsLeft < 60
      ? 'bg-[#FEE2E2] text-[#B91C1C]'
      : secondsLeft < 180
        ? 'bg-[#FEF3C7] text-[#92400E]'
        : 'bg-primary-50 text-primary-600';

  const handleSaveQr = () => {
    if (!payment.qris_image_url) return;
    const link = document.createElement('a');
    link.href = payment.qris_image_url;
    link.download = `QRIS-${orderCode}-${payment.vendor.replace(/\s+/g, '-')}.png`;
    link.target = '_blank';
    link.click();
  };

  return (
    <article className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-bold text-primary-600">
            {payment.vendor}
          </p>
          <p className="text-[11px] text-ink-600">
            {payment.mode === 'dynamic'
              ? payment.is_simulated
                ? 'QRIS Dinamis • Midtrans Sandbox (Simulator)'
                : 'QRIS Dinamis • Midtrans Sandbox'
              : 'QRIS Statis Lapak (Konfirmasi Penjual)'}
          </p>
        </div>
        <PaymentStatusBadge status={payment.status} />
      </div>

      {/* State: PAID */}
      {payment.status === 'paid' && (
        <div className="mt-4 rounded-xl bg-[#DCFCE7] p-4 text-center text-[#15803D]">
          <CheckCircle2 className="mx-auto h-9 w-9" strokeWidth={2} />
          <p className="mt-2 font-heading text-base font-bold">Pembayaran Diterima!</p>
          <p className="mt-0.5 text-xs">
            Pesanan sudah masuk ke papan antrian {payment.vendor}.
          </p>
          <p className="mt-2 font-heading text-lg font-extrabold tabular-nums">
            {formatRupiah(payment.nominal)}
          </p>
        </div>
      )}

      {/* State: EXPIRED / FAILED */}
      {(payment.status === 'expired' || payment.status === 'failed') && (
        <div className="mt-4 rounded-xl bg-surface-muted p-4 text-center text-ink-600">
          <AlertTriangle className="mx-auto h-8 w-8 text-ink-400" strokeWidth={1.75} />
          <p className="mt-2 font-heading text-sm font-bold text-ink-900">
            QRIS Kedaluwarsa / Nonaktif
          </p>
          <p className="mt-1 text-xs">
            Bagian pesanan untuk lapak ini dibatalkan otomatis. Lapak lain tetap aman.
          </p>
          <Link
            href={`/menu?vendor_id=${payment.vendor_id}`}
            className="mt-3 inline-flex min-h-[40px] items-center rounded-full border border-primary-600 bg-white px-4 text-xs font-semibold text-primary-600 hover:bg-primary-50"
          >
            Pesan Ulang Lapak Ini
          </Link>
        </div>
      )}

      {/* State: PENDING */}
      {payment.status === 'pending' && (
        <div className="mt-4 flex flex-col items-center text-center">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${timerTone}`}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={2} />
            Bayar dalam {formatCountdown(secondsLeft)}
          </div>

          {/* QR Code Frame with Crimson Corners */}
          <div className="relative mt-4 rounded-2xl border-2 border-primary-100 bg-white p-3 shadow-sm">
            <span className="pointer-events-none absolute -left-0.5 -top-0.5 h-5 w-5 rounded-tl-xl border-l-4 border-t-4 border-primary-600" />
            <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-5 w-5 rounded-tr-xl border-r-4 border-t-4 border-primary-600" />
            <span className="pointer-events-none absolute -bottom-0.5 -left-0.5 h-5 w-5 rounded-bl-xl border-b-4 border-l-4 border-primary-600" />
            <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-br-xl border-b-4 border-r-4 border-primary-600" />

            {payment.qris_image_url ? (
              <img
                src={payment.qris_image_url}
                alt={`Kode QRIS ${payment.vendor}`}
                className="h-52 w-52 object-contain"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center bg-surface-muted text-xs text-ink-600">
                QR Code sedang dimuat...
              </div>
            )}
          </div>

          <p className="mt-3 text-xs font-semibold text-ink-900">{customerName}</p>
          <p className="mt-1 font-heading text-2xl font-extrabold text-primary-600 tabular-nums">
            {formatRupiah(payment.nominal)}
          </p>

          {payment.mode === 'static' && (
            <p className="mt-2 rounded-xl bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]">
              Mode QRIS Statis: masukkan nominal tepat{' '}
              <strong>{formatRupiah(payment.nominal)}</strong> di aplikasi pembayaran Anda, lalu
              penjual akan menekan tombol konfirmasi.
            </p>
          )}

          {/* Item breakdown */}
          <div className="mt-3 w-full rounded-xl bg-surface-muted p-2.5 text-left text-xs text-ink-600">
            {payment.items.map((item) => (
              <div key={item.id} className="flex justify-between py-0.5">
                <span>
                  {item.qty}x {item.namaMenu}
                </span>
                <span className="font-semibold text-ink-900 tabular-nums">
                  {formatRupiah(item.hargaSatuan * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveQr}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Download className="h-4 w-4" strokeWidth={2} />
            Simpan Kode QR
          </button>
        </div>
      )}
    </article>
  );
}

export default function PaymentPage() {
  const params = useParams<{ orderCode: string }>();
  const orderCode = decodeURIComponent(params.orderCode || '');

  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);

  const checkStatus = useRef<() => void>(() => {});
  const [retryAt, setRetryAt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let inFlight = false;
    let blockedUntil = 0;
    let backoff = 10_000;

    setOrder(null);
    setLoading(true);
    setError(null);
    setRetryAt(0);

    async function poll() {
      if (controller.signal.aborted || inFlight || Date.now() < blockedUntil) return;
      clearTimeout(timer);
      inFlight = true;
      setRefreshing(true);
      let delay = 0;
      try {
        const data = await apiFetch<OrderStatusResponse>(
          `/orders/${encodeURIComponent(orderCode)}/status`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setOrder(data);
        setError(null);
        setRetryAt(0);
        backoff = 10_000;
        if (data.payments.some((p) => p.status === 'pending')) delay = 5000;
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status < 500 && err.status !== 429 && err.status !== 408) {
          setError(err.message);
          setRetryAt(0);
        } else {
          const details = err instanceof ApiError ? err.details as { retry_after_seconds?: number } : null;
          delay = Math.max(backoff, (details?.retry_after_seconds || 0) * 1000);
          backoff = Math.min(backoff * 2, 60_000);
          blockedUntil = Date.now() + delay;
          setRetryAt(blockedUntil);
          setError('Pembaruan status pembayaran terganggu sementara. Sistem akan mencoba lagi otomatis.');
        }
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
          if (delay) timer = setTimeout(poll, delay);
        }
      }
    }

    checkStatus.current = poll;
    timer = setTimeout(poll, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [orderCode]);

  // Countdown tick every second
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(`#${orderCode}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const paidPayments = order?.payments.filter((p) => p.status === 'paid') ?? [];
  const allPaid = Boolean(order && order.payments.length > 0 && paidPayments.length === order.payments.length);
  const totalPaidAmount = paidPayments.reduce((sum, p) => sum + p.nominal, 0);

  return (
    <div className="min-h-screen bg-secondary">
      <div className="mx-auto min-h-screen w-full max-w-[480px] bg-secondary pb-16 shadow-sm">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-secondary-200 bg-secondary/95 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Kembali ke beranda"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-900 shadow-sm hover:bg-primary-50"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </Link>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600">
                QUICKBYTE E-CANTEEN
              </p>
              <h1 className="font-heading text-lg font-bold text-ink-900">Pembayaran QRIS</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => checkStatus.current()}
            disabled={refreshing || nowMs < retryAt}
            aria-label="Periksa status pembayaran"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-ink-900 shadow-sm hover:bg-primary-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Cek Status
          </button>
        </header>

        <main className="space-y-4 px-4 pt-4">
          {error && (order || retryAt > 0) && (
            <div role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {!order && <p className="font-bold">Kode pesanan #{orderCode}</p>}
              <p>{error}</p>
            </div>
          )}
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
              <div className="h-96 animate-pulse rounded-2xl bg-white" />
            </div>
          ) : !order && retryAt > 0 ? null : !order ? (
            <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEE2E2] p-6 text-center text-sm text-[#B91C1C]">
              <p className="font-bold">{error || 'Pesanan tidak ditemukan.'}</p>
              <Link
                href="/"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-primary-600 px-5 text-xs font-semibold text-white"
              >
                Kembali ke Beranda
              </Link>
            </div>
          ) : (
            <>
              {/* Konfirmasi Pembayaran Berhasil (F-06) */}
              {paidPayments.length > 0 && (
                <section
                  aria-live="polite"
                  className="rounded-2xl border border-[#86EFAC] bg-white p-5 text-center shadow-card"
                >
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary-200 text-primary-600">
                    <ThumbsUp className="h-8 w-8" strokeWidth={2} />
                  </div>
                  <h2 className="mt-3 font-heading text-xl font-extrabold text-ink-900">
                    {allPaid ? 'Pembayaran Berhasil!' : 'Sebagian Pembayaran Berhasil!'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-600">
                    Pesanan <strong className="text-ink-900">#{order.order_code}</strong> sudah
                    diterima lapak. Kami akan kabari lewat WhatsApp saat makanan siap diambil.
                  </p>

                  <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-surface-muted px-4 py-3">
                    <p className="text-[11px] font-medium text-ink-600">Total Dibayar</p>
                    <p className="font-heading text-xl font-extrabold text-ink-900 tabular-nums">
                      {formatRupiah(totalPaidAmount)}
                    </p>
                  </div>

                  {/* Per-vendor explicit status */}
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {order.payments.map((p) => (
                      <span
                        key={p.payment_id}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          p.status === 'paid'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : p.status === 'expired'
                              ? 'bg-[#F1F5F9] text-[#64748B]'
                              : 'bg-[#EEF2FF] text-[#3730A3]'
                        }`}
                      >
                        {p.status === 'paid' ? '✓' : p.status === 'expired' ? '✕' : '⏳'}{' '}
                        {p.vendor}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-col gap-2">
                    <Link
                      href="/"
                      className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
                    >
                      Kembali Ke Beranda
                    </Link>
                    <a
                      href={`https://wa.me/${(order.payments[0]?.vendor_wa || '081234567801').replace(/^0/, '62')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-primary-600 hover:underline"
                    >
                      Belum dapat WhatsApp? Hubungi pengelola
                    </a>
                  </div>
                </section>
              )}

              {/* Order Summary Header */}
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-600">
                      KODE PESANAN (1 CHECKOUT • {order.payments.length} LAPAK)
                    </p>
                    <p className="mt-1 inline-block rounded-lg bg-surface-muted px-2.5 py-1 font-heading text-sm font-bold text-ink-900">
                      #{order.order_code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-ink-900 hover:bg-surface-muted"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? 'Disalin!' : 'Salin'}
                  </button>
                </div>
                <p className="mt-2 text-xs text-ink-600">
                  Pemesan: <strong className="text-ink-900">{order.customer_name}</strong> • Slot:{' '}
                  <strong className="text-ink-900">{order.pickup_slot}</strong>
                </p>
              </section>

              {/* Multi-QRIS Cards (1 per vendor) */}
              <div className="space-y-4">
                {order.payments.map((payment) => (
                  <QrisVendorCard
                    key={payment.payment_id}
                    orderCode={order.order_code}
                    customerName={order.customer_name}
                    payment={payment}
                    nowMs={nowMs}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
