export const currencies = ['USD', 'CAD', 'TWD'];

export function convert(amount, from, to, rates) {
  const units = { USD: rates.usd, CAD: rates.cad, TWD: 1 };
  return amount * units[from] / units[to];
}

export function costFactor({ tax, fee, discount, extra }) {
  return (1 - discount / 100) * (1 - extra / 100) *
    (1 + tax / 100) * (1 + fee / 100);
}

export function compare(us, ca, rates) {
  const usFactor = costFactor(us);
  const caFactor = costFactor(ca);
  const usLocal = us.price === null ? null : us.price * usFactor;
  const caLocal = ca.price === null ? null : ca.price * caFactor;
  const usTotal = usLocal === null ? null : convert(usLocal, 'USD', 'TWD', rates);
  const caTotal = caLocal === null ? null : convert(caLocal, 'CAD', 'TWD', rates);
  return {
    usLocal, caLocal, usTotal, caTotal,
    usLimit: caTotal !== null && usFactor > 0 ? convert(caTotal, 'TWD', 'USD', rates) / usFactor : null,
    caLimit: usTotal !== null && caFactor > 0 ? convert(usTotal, 'TWD', 'CAD', rates) / caFactor : null
  };
}

export function parseRates(rows) {
  const result = {};
  for (const currency of ['USD', 'CAD']) {
    const row = rows.find(entry => entry.base === 'TWD' && entry.quote === currency);
    if (!row || !Number.isFinite(row.rate) || row.rate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
      throw new Error('Invalid reference rate');
    }
    const key = currency.toLowerCase();
    result[key] = 1 / row.rate;
    result[key + 'Date'] = row.date;
  }
  return result;
}