import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../../generated/prisma/client';
import { createPool } from './dbPool';

const createPrismaClient = () =>
  new PrismaClient({
    // The pool is ours, so $disconnect should close it rather than leave it
    // open until its connections idle out
    adapter: new PrismaPg(createPool(), { disposeExternalPool: true }),
  });

declare global {
  var prisma: ReturnType<typeof createPrismaClient> | undefined;
}

// Outside production, reuse one client across hot reloads
export const prisma =
  process.env.NODE_ENV === 'production'
    ? createPrismaClient()
    : (globalThis.prisma ??= createPrismaClient());
