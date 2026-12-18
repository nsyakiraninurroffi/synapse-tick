const { z } = require('zod');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Bungkus handler async; nilai balik dikirim sebagai { data }. */
const route = (handler, status = 200) => async (req, res, next) => {
  try {
    const data = await handler(req, res);
    if (!res.headersSent) res.status(status).json({ data: data ?? null });
  } catch (error) {
    next(error);
  }
};

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue.path.join('.');
  throw new HttpError(422, field ? `${field}: ${issue.message}` : issue.message);
}

const text = (max, min = 1) => z.string().trim().min(min, `minimal ${min} karakter`).max(max, `maksimal ${max} karakter`);
const email = z.string().trim().toLowerCase().email('format email tidak valid').max(150);
const rupiah = z.coerce.number().int('harus bilangan bulat').min(0).max(1_000_000_000);

module.exports = { HttpError, route, parse, z, text, email, rupiah };
