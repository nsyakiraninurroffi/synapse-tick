const { HttpError } = require('../../lib/http');

async function record(tx, walletId, type, amount, note) {
  const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
  await tx.walletEntry.create({ data: { walletId, type, amount, note, balanceAfter: wallet.balance } });
  return wallet.balance;
}

async function credit(tx, userId, amount, type, note) {
  const wallet = await tx.wallet.upsert({
    where: { userId },
    update: { balance: { increment: amount } },
    create: { userId, balance: amount },
  });
  return record(tx, wallet.id, type, amount, note);
}

/** Potong saldo hanya jika cukup, dalam satu pernyataan, sehingga saldo tidak pernah minus. */
async function debit(tx, walletId, amount, note) {
  const { count } = await tx.wallet.updateMany({
    where: { id: walletId, balance: { gte: amount } },
    data: { balance: { decrement: amount } },
  });
  if (!count) throw new HttpError(402, 'Saldo pembeli tidak cukup.');
  return record(tx, walletId, 'purchase', -amount, note);
}

module.exports = { credit, debit };
