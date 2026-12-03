import { PrismaClient } from '@prisma/client';
// Satu instance PrismaClient (hindari koneksi berlebih saat hot-reload dev).
const g = globalThis;
export const db =
  g.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
if (process.env.NODE_ENV !== 'production') g.prisma = db;
