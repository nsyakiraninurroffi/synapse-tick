require('dotenv').config();
const { z } = require('zod');

const schema = z
  .object({
    DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET wajib diisi, minimal 32 karakter'),
    PORT: z.coerce.number().default(3001),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    WEB_ORIGIN: z.string().default('http://localhost:3000'),
    PAYMENT_MODE: z.enum(['simulator', 'midtrans']).default('simulator'),
    MIDTRANS_SERVER_KEY: z.string().default(''),
    MIDTRANS_CLIENT_KEY: z.string().default(''),
    MIDTRANS_IS_PRODUCTION: z.enum(['true', 'false']).default('false'),
    FEE_PER_TICKET: z.coerce.number().int().min(0).default(5000),
    ORDER_HOLD_MINUTES: z.coerce.number().int().min(1).default(10),
    QUEUE_MAX_ACTIVE: z.coerce.number().int().min(1).default(50),
    QUEUE_MIN_WAIT_SECONDS: z.coerce.number().int().min(0).default(8),
  })
  .refine((v) => v.PAYMENT_MODE !== 'midtrans' || (v.MIDTRANS_SERVER_KEY && v.MIDTRANS_CLIENT_KEY), {
    message: 'PAYMENT_MODE=midtrans membutuhkan MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY',
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.message}`).join('\n');
  throw new Error(`Konfigurasi .env tidak valid:\n${issues}`);
}

module.exports = parsed.data;
