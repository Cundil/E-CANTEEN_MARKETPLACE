export interface Category {
  id: number;
  nama: string;
  slug: string;
  ikon: string;
}

export interface VendorPublic {
  id: number;
  namaLapak: string;
  namaPemilik: string;
  fotoUrl: string | null;
  statusBuka: boolean;
  paymentMode: 'dynamic' | 'static';
  menuCount: number;
}

export interface MenuItem {
  id: number;
  vendorId: number;
  categoryId: number;
  nama: string;
  deskripsi: string;
  harga: number;
  fotoUrl: string | null;
  statusStok: 'Tersedia' | 'Habis';
  isPopular: boolean;
  category: Category;
  vendor?: {
    id: number;
    namaLapak: string;
    statusBuka: boolean;
    settings?: { paymentMode: 'dynamic' | 'static' } | null;
  };
}

export interface PickupSettings {
  schoolName: string;
  bannerTitle: string;
  activeSlotLabel: string;
  bannerSubtitle: string;
  slots: { id: string; label: string }[];
}

export type SubOrderStatus =
  | 'MENUNGGU_PEMBAYARAN'
  | 'BARU_MASUK'
  | 'DIPROSES'
  | 'SIAP_DIAMBIL'
  | 'SELESAI'
  | 'KEDALUWARSA'
  | 'DIBATALKAN';

export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed';

export interface OrderPaymentItem {
  sub_order_id: number;
  payment_id: number;
  vendor_id: number;
  vendor: string;
  vendor_wa: string;
  mode: 'dynamic' | 'static';
  nominal: number;
  qris_string: string | null;
  qris_image_url: string | null;
  snap_token: string | null;
  is_simulated: boolean;
  expires_at: string;
  paid_at?: string | null;
  status: PaymentStatus;
  sub_order_status: SubOrderStatus;
  items: {
    id: number;
    namaMenu: string;
    hargaSatuan: number;
    qty: number;
    catatan: string;
  }[];
}

export interface OrderStatusResponse {
  order_code: string;
  customer_name: string;
  pickup_slot: string;
  total: number;
  created_at?: string;
  overall_status: string;
  payments: OrderPaymentItem[];
}

export interface VendorProfile {
  id: number;
  namaLapak: string;
  namaPemilik: string;
  email: string;
  noWa: string;
  fotoUrl: string | null;
  statusBuka: boolean;
  statusAktif: boolean;
  webhookToken: string;
  hasPaymentSettings: boolean;
  paymentMode?: 'dynamic' | 'static' | null;
  menuCount: number;
}

export interface VendorSubOrder {
  id: number;
  orderId: number;
  vendorId: number;
  subtotal: number;
  status: SubOrderStatus;
  diprosesAt: string | null;
  siapAt: string | null;
  selesaiAt: string | null;
  createdAt: string;
  order: {
    id: number;
    kodeOrder: string;
    namaPemesan: string;
    noWa: string;
    catatan: string;
    slotAmbil: string;
    total: number;
    createdAt: string;
  };
  items: {
    id: number;
    namaMenu: string;
    hargaSatuan: number;
    qty: number;
    catatan: string;
  }[];
  payment: {
    id: number;
    mode: 'dynamic' | 'static';
    nominal: number;
    status: PaymentStatus;
    paidAt: string | null;
    expiredAt: string;
  } | null;
  notifications: {
    id: number;
    noTujuan: string;
    isiPesan: string;
    status: 'pending' | 'sent' | 'failed';
    percobaan: number;
    sentAt: string | null;
    createdAt: string;
  }[];
}
