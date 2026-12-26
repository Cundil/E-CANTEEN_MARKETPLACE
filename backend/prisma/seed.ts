import 'dotenv/config';
import { PrismaClient, MenuStockStatus, PaymentMode, PaymentStatus, SubOrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

import { createLapak } from '../src/lib/lapak';
import type { Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function seedLapak(data: Prisma.VendorCreateInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.vendor.findUnique({ where: { email: data.email } });
    return existing ?? createLapak(tx, data);
  });
}

async function main() {
  const seedPassword = process.env.SEED_VENDOR_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error('Isi SEED_VENDOR_PASSWORD minimal 8 karakter sebelum menjalankan seed lokal.');
  }
  console.log('Seeding QuickByte E-Canteen SMK Rajapolah...');

  // 1. Categories (Nasi, Sup, Minuman, Cemilan)
  const categoriesData = [
    { nama: 'Nasi', slug: 'nasi', ikon: 'utensils' },
    { nama: 'Sup', slug: 'sup', ikon: 'soup' },
    { nama: 'Minuman', slug: 'minuman', ikon: 'cup-soda' },
    { nama: 'Cemilan', slug: 'cemilan', ikon: 'cookie' },
  ];

  const categories: Record<string, number> = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nama: cat.nama, ikon: cat.ikon },
      create: cat,
    });
    categories[cat.slug] = record.id;
  }

  // 2. Vendors (3 lapak: Lapak 01 Bu Yanti [Dynamic Midtrans], Lapak 02 Kang Asep [Dynamic Midtrans], Lapak 03 Teh Rina [Static QRIS])
  const defaultPasswordHash = await bcrypt.hash(seedPassword, 10);

  const vendor1 = await seedLapak({
    namaLapak: 'BU YANTI',
    namaPemilik: 'Bu Yanti',
    email: 'buyanti@smkrajapolah.sch.id',
    emailVerifiedAt: new Date(),
    passwordHash: defaultPasswordHash,
    noWa: '081234567801',
    fotoUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=400&q=80',
    statusBuka: true,
    statusAktif: true,
    webhookToken: crypto.randomBytes(16).toString('hex'),
    settings: {
      create: {
        paymentMode: PaymentMode.dynamic,
        paymentProvider: 'midtrans',
        waProvider: 'simulator',
        waSender: '081234567801',
      },
    },
  });

  const vendor2 = await seedLapak({
    namaLapak: 'KANG ASEP',
    namaPemilik: 'Kang Asep',
    email: 'kangasep@smkrajapolah.sch.id',
    emailVerifiedAt: new Date(),
    passwordHash: defaultPasswordHash,
    noWa: '081234567802',
    fotoUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80',
    statusBuka: true,
    statusAktif: true,
    webhookToken: crypto.randomBytes(16).toString('hex'),
    settings: {
      create: {
        paymentMode: PaymentMode.dynamic,
        paymentProvider: 'midtrans',
        waProvider: 'simulator',
        waSender: '081234567802',
      },
    },
  });

  const vendor3 = await seedLapak({
    namaLapak: 'TEH RINA',
    namaPemilik: 'Teh Rina',
    email: 'tehrina@smkrajapolah.sch.id',
    emailVerifiedAt: new Date(),
    passwordHash: defaultPasswordHash,
    noWa: '081234567803',
    fotoUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=400&q=80',
    statusBuka: true,
    statusAktif: true,
    webhookToken: crypto.randomBytes(16).toString('hex'),
    settings: {
      create: {
        paymentMode: PaymentMode.static,
        paymentProvider: 'static',
        staticQrisUrl: '/static-qris-demo',
        waProvider: 'simulator',
        waSender: '081234567803',
      },
    },
  });

  // 3. Menus (matching prototype & PRD examples)
  const existingMenuCount = await prisma.menu.count();
  if (existingMenuCount === 0) {
    await prisma.menu.createMany({
      data: [
        // Lapak 01 - Bu Yanti
        {
          vendorId: vendor1.id,
          categoryId: categories['nasi'],
          nama: 'Nasi Ayam Geprek Sambal',
          deskripsi: 'Nasi hangat dengan ayam crispy digeprek sambal bawang pedas gurih + lalapan.',
          harga: 12000,
          fotoUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: true,
        },
        {
          vendorId: vendor1.id,
          categoryId: categories['minuman'],
          nama: 'Es Teh Jumbo',
          deskripsi: 'Teh manis segar porsi jumbo dingin, pas untuk jam istirahat.',
          harga: 4000,
          fotoUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: true,
        },
        {
          vendorId: vendor1.id,
          categoryId: categories['cemilan'],
          nama: 'Bala-bala Hangat (3 pcs)',
          deskripsi: 'Bakwan sayur renyah baru digoreng, lengkap dengan cabai rawit.',
          harga: 3000,
          fotoUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Habis,
          isPopular: false,
        },
        {
          vendorId: vendor1.id,
          categoryId: categories['nasi'],
          nama: 'Nasi Kuning Komplit',
          deskripsi: 'Nasi kuning harum dengan telur balado, orek tempe, dan kerupuk.',
          harga: 10000,
          fotoUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: false,
        },

        // Lapak 02 - Kang Asep
        {
          vendorId: vendor2.id,
          categoryId: categories['sup'],
          nama: 'Soto Ayam Kampung',
          deskripsi: 'Kuah soto kuning gurih dengan suwiran ayam, soun, kol, dan jeruk nipis.',
          harga: 10000,
          fotoUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: true,
        },
        {
          vendorId: vendor2.id,
          categoryId: categories['sup'],
          nama: 'Seblak Komplit Ceker',
          deskripsi: 'Seblak kerupuk kenyal dengan ceker, bakso, sosis, dan telur. Pedas mantap.',
          harga: 10000,
          fotoUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: true,
        },
        {
          vendorId: vendor2.id,
          categoryId: categories['nasi'],
          nama: 'Mie Ayam Bakso Spesial',
          deskripsi: 'Mie kenyal racikan sendiri dengan topping ayam kecap dan 2 bakso sapi.',
          harga: 12000,
          fotoUrl: 'https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: false,
        },

        // Lapak 03 - Teh Rina
        {
          vendorId: vendor3.id,
          categoryId: categories['minuman'],
          nama: 'Boba Milk Brown Sugar',
          deskripsi: 'Susu segar creamy dengan mutiara boba gula aren kenyal.',
          harga: 7000,
          fotoUrl: 'https://images.unsplash.com/photo-1558857563-b371033873b8?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: true,
        },
        {
          vendorId: vendor3.id,
          categoryId: categories['cemilan'],
          nama: 'Cireng Isi Ayam Suwir',
          deskripsi: 'Cireng renyah di luar kenyal di dalam berisi ayam suwir pedas (4 pcs).',
          harga: 6000,
          fotoUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: false,
        },
        {
          vendorId: vendor3.id,
          categoryId: categories['minuman'],
          nama: 'Jus Alpukat Cokelat',
          deskripsi: 'Jus alpukat kental dengan topping susu kental manis cokelat.',
          harga: 8000,
          fotoUrl: 'https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=600&q=80',
          statusStok: MenuStockStatus.Tersedia,
          isPopular: false,
        },
      ],
    });
  }

  // 4. Sample completed & active orders so vendor dashboard and reports look alive immediately
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0) {
    const geprek = await prisma.menu.findFirst({ where: { nama: 'Nasi Ayam Geprek Sambal' } });
    const esTeh = await prisma.menu.findFirst({ where: { nama: 'Es Teh Jumbo' } });
    const soto = await prisma.menu.findFirst({ where: { nama: 'Soto Ayam Kampung' } });

    if (geprek && esTeh && soto) {
      // Sample Order 1: Already paid -> Baru Masuk for Lapak 01 (matching prototype #QUICKBYTE-RJP-8821)
      await prisma.order.create({
        data: {
          kodeOrder: 'QUICKBYTE-RJP-8821',
          namaPemesan: 'Hanso (XII RPL 1)',
          noWa: '081234567890',
          catatan: 'Sambalnya dipisah ya Bu',
          slotAmbil: 'Istirahat 1 (10.00 - 10.15 WIB)',
          total: 16000,
          subOrders: {
            create: [
              {
                vendorId: vendor1.id,
                subtotal: 16000,
                status: SubOrderStatus.BARU_MASUK,
                items: {
                  create: [
                    { menuId: geprek.id, namaMenu: geprek.nama, hargaSatuan: geprek.harga, qty: 1, catatan: 'Sambal dipisah' },
                    { menuId: esTeh.id, namaMenu: esTeh.nama, hargaSatuan: esTeh.harga, qty: 1 },
                  ],
                },
                payment: {
                  create: {
                    vendorId: vendor1.id,
                    mode: PaymentMode.dynamic,
                    providerRef: 'SEED-TRX-8821-V1',
                    nominal: 16000,
                    status: PaymentStatus.paid,
                    expiredAt: new Date(Date.now() + 15 * 60 * 1000),
                    paidAt: new Date(),
                  },
                },
              },
            ],
          },
        },
      });

      // Sample Order 2: Completed earlier today (for Rekap Omzet)
      await prisma.order.create({
        data: {
          kodeOrder: 'QUICKBYTE-RJP-8810',
          namaPemesan: 'Nabila (XI TKJ 2)',
          noWa: '081298765432',
          catatan: '',
          slotAmbil: 'Istirahat 1 (10.00 - 10.15 WIB)',
          total: 22000,
          subOrders: {
            create: [
              {
                vendorId: vendor1.id,
                subtotal: 12000,
                status: SubOrderStatus.SELESAI,
                diprosesAt: new Date(Date.now() - 45 * 60 * 1000),
                siapAt: new Date(Date.now() - 35 * 60 * 1000),
                selesaiAt: new Date(Date.now() - 30 * 60 * 1000),
                items: {
                  create: [{ menuId: geprek.id, namaMenu: geprek.nama, hargaSatuan: geprek.harga, qty: 1 }],
                },
                payment: {
                  create: {
                    vendorId: vendor1.id,
                    mode: PaymentMode.dynamic,
                    providerRef: 'SEED-TRX-8810-V1',
                    nominal: 12000,
                    status: PaymentStatus.paid,
                    expiredAt: new Date(Date.now() - 30 * 60 * 1000),
                    paidAt: new Date(Date.now() - 50 * 60 * 1000),
                  },
                },
              },
              {
                vendorId: vendor2.id,
                subtotal: 10000,
                status: SubOrderStatus.DIPROSES,
                diprosesAt: new Date(Date.now() - 10 * 60 * 1000),
                items: {
                  create: [{ menuId: soto.id, namaMenu: soto.nama, hargaSatuan: soto.harga, qty: 1 }],
                },
                payment: {
                  create: {
                    vendorId: vendor2.id,
                    mode: PaymentMode.dynamic,
                    providerRef: 'SEED-TRX-8810-V2',
                    nominal: 10000,
                    status: PaymentStatus.paid,
                    expiredAt: new Date(Date.now() + 5 * 60 * 1000),
                    paidAt: new Date(Date.now() - 12 * 60 * 1000),
                  },
                },
              },
            ],
          },
        },
      });
    }
  }

  console.log('Seed lokal selesai.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
