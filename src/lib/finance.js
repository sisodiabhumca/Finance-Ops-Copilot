const DAY_MS = 24 * 60 * 60 * 1000;

export function toNumber(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value).replace(/[$,%\s,]/g, '').replace(/^\((.*)\)$/, '-$1');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeFinanceRecord(row) {
  const recordType = String(row.record_type || row.type || '').trim().toLowerCase();
  if (!recordType) return null;

  return {
    record_type: recordType,
    date: row.date,
    period: row.period || formatMonthKey(row.date),
    entity: row.entity || row.customer || row.vendor || '',
    document_id: row.document_id || row.invoice_id || row.bill_id || '',
    due_date: row.due_date || '',
    status: row.status || '',
    amount: toNumber(row.amount),
    cogs: toNumber(row.cogs),
    cash_balance: toNumber(row.cash_balance),
    expense_category: row.expense_category || '',
    deferred_revenue: toNumber(row.deferred_revenue)
  };
}

export function formatCurrency(value, options = {}) {
  const maximumFractionDigits = options.compact ? 1 : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: options.compact ? 'compact' : 'standard',
    maximumFractionDigits
  }).format(value || 0);
}

export function formatPercent(value) {
  if (!Number.isFinite(value)) return '0%';
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

export function parseDate(value) {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatMonthKey(value) {
  const date = typeof value === 'string' ? parseDate(value) : value;
  if (!date) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function labelMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function getLatestDate(records) {
  return records.reduce((latest, record) => {
    const date = parseDate(record.date);
    if (!date) return latest;
    return !latest || date > latest ? date : latest;
  }, null);
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function startOfQuarter(date) {
  const quarterMonth = Math.floor(date.getMonth() / 3) * 3;
  return new Date(date.getFullYear(), quarterMonth, 1);
}

function addMonths(date, months) {
  return new Date(date.getFullYear(), date.getMonth() + months, date.getDate());
}

function diffDays(later, earlier) {
  return Math.max(0, Math.round((later.getTime() - earlier.getTime()) / DAY_MS));
}

function inWindow(record, start, end) {
  const date = parseDate(record.date);
  return date && date >= start && date <= end;
}

function sumRecords(records, type, field = 'amount', start, end) {
  return records
    .filter((record) => record.record_type === type && (!start || inWindow(record, start, end)))
    .reduce((sum, record) => sum + toNumber(record[field]), 0);
}

function getPeriodWindow(records, filter) {
  const latest = getLatestDate(records) || new Date();

  if (filter.mode === 'custom' && filter.startDate && filter.endDate) {
    const start = parseDate(filter.startDate);
    const end = parseDate(filter.endDate);
    if (start && end && start <= end) return { start, end, label: 'Custom' };
  }

  if (filter.mode === 'quarter') {
    return { start: startOfQuarter(latest), end: latest, label: 'Current quarter' };
  }

  return { start: startOfMonth(latest), end: latest, label: 'Current month' };
}

function getPriorWindow(window, mode) {
  if (mode === 'quarter') {
    return {
      start: addMonths(window.start, -3),
      end: addMonths(window.end, -3)
    };
  }

  if (mode === 'month') {
    return {
      start: addMonths(window.start, -1),
      end: endOfMonth(addMonths(window.start, -1))
    };
  }

  const days = Math.max(1, diffDays(window.end, window.start));
  const priorEnd = new Date(window.start.getTime() - DAY_MS);
  return {
    start: new Date(priorEnd.getTime() - days * DAY_MS),
    end: priorEnd
  };
}

function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function groupByMonth(records) {
  const months = new Map();

  records.forEach((record) => {
    const key = formatMonthKey(record.date);
    if (!key) return;
    if (!months.has(key)) {
      months.set(key, {
        month: key,
        label: labelMonth(key),
        revenue: 0,
        cogs: 0,
        expenses: 0,
        deferred: 0,
        cash: null,
        burn: 0
      });
    }

    const bucket = months.get(key);
    if (record.record_type === 'revenue') {
      bucket.revenue += record.amount;
      bucket.cogs += record.cogs;
    }
    if (record.record_type === 'expense') bucket.expenses += record.amount;
    if (record.record_type === 'cash_balance') bucket.cash = record.cash_balance;
    if (record.record_type === 'deferred_revenue') bucket.deferred = record.deferred_revenue;
  });

  return [...months.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((month) => ({
      ...month,
      grossMargin: month.revenue ? ((month.revenue - month.cogs) / month.revenue) * 100 : 0,
      burn: Math.max(month.expenses + month.cogs - month.revenue, 0)
    }));
}

function quarterKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return `${year} Q${Math.floor((month - 1) / 3) + 1}`;
}

function groupByQuarter(monthly) {
  const quarters = new Map();

  monthly.forEach((month) => {
    const key = quarterKey(month.month);
    if (!quarters.has(key)) {
      quarters.set(key, { label: key, revenue: 0, deferred: 0, grossMargin: 0, cogs: 0 });
    }
    const quarter = quarters.get(key);
    quarter.revenue += month.revenue;
    quarter.cogs += month.cogs;
    quarter.deferred = month.deferred || quarter.deferred;
  });

  return [...quarters.values()].map((quarter) => ({
    ...quarter,
    grossMargin: quarter.revenue ? ((quarter.revenue - quarter.cogs) / quarter.revenue) * 100 : 0
  }));
}

function getCashTrend(records, asOf) {
  const cashRows = records
    .filter((record) => record.record_type === 'cash_balance' && parseDate(record.date) <= asOf)
    .sort((a, b) => parseDate(a.date) - parseDate(b.date));
  const latest = cashRows[cashRows.length - 1]?.cash_balance || 0;
  const previous = cashRows[cashRows.length - 2]?.cash_balance || 0;
  return { latest, previous, change: pctChange(latest, previous) };
}

function calculateAging(records, asOf) {
  const buckets = {
    '0-30': 0,
    '31-60': 0,
    '61-90': 0,
    '90+': 0
  };

  const openInvoices = records.filter((record) => {
    const invoiceDate = parseDate(record.date);
    return record.record_type === 'ar_invoice' && invoiceDate && invoiceDate <= asOf && record.status.toLowerCase() !== 'paid';
  });

  openInvoices.forEach((invoice) => {
    const age = diffDays(asOf, parseDate(invoice.date));
    if (age <= 30) buckets['0-30'] += invoice.amount;
    else if (age <= 60) buckets['31-60'] += invoice.amount;
    else if (age <= 90) buckets['61-90'] += invoice.amount;
    else buckets['90+'] += invoice.amount;
  });

  return {
    buckets,
    openInvoices,
    total: Object.values(buckets).reduce((sum, value) => sum + value, 0)
  };
}

export function buildKpiModel(records, filter) {
  const normalized = records.map(normalizeFinanceRecord).filter(Boolean);
  const window = getPeriodWindow(normalized, filter);
  const priorWindow = getPriorWindow(window, filter.mode);
  const monthly = groupByMonth(normalized);
  const quarterly = groupByQuarter(monthly);
  const revenue = sumRecords(normalized, 'revenue', 'amount', window.start, window.end);
  const priorRevenue = sumRecords(normalized, 'revenue', 'amount', priorWindow.start, priorWindow.end);
  const cogs = sumRecords(normalized, 'revenue', 'cogs', window.start, window.end);
  const expenses = sumRecords(normalized, 'expense', 'amount', window.start, window.end);
  const grossMargin = revenue ? ((revenue - cogs) / revenue) * 100 : 0;
  const priorGrossMargin = (() => {
    const priorRev = sumRecords(normalized, 'revenue', 'amount', priorWindow.start, priorWindow.end);
    const priorCogs = sumRecords(normalized, 'revenue', 'cogs', priorWindow.start, priorWindow.end);
    return priorRev ? ((priorRev - priorCogs) / priorRev) * 100 : 0;
  })();
  const asOf = window.end;
  const cash = getCashTrend(normalized, asOf);
  const aging = calculateAging(normalized, asOf);
  const revenue90Start = new Date(asOf.getTime() - 90 * DAY_MS);
  const revenue90 = sumRecords(normalized, 'revenue', 'amount', revenue90Start, asOf);
  const dailySales = revenue90 ? revenue90 / 90 : revenue / Math.max(1, diffDays(window.end, window.start));
  const dso = dailySales ? aging.total / dailySales : 0;
  const recentMonths = monthly.slice(-3);
  const burnRate = recentMonths.length
    ? recentMonths.reduce((sum, month) => sum + month.burn, 0) / recentMonths.length
    : Math.max(expenses + cogs - revenue, 0);
  const runwayMonths = burnRate ? cash.latest / burnRate : Infinity;

  const cardModel = {
    revenue: { value: revenue, previous: priorRevenue, change: pctChange(revenue, priorRevenue) },
    cash,
    dso: { value: dso, change: 0, threshold: 45 },
    burnRate: { value: burnRate, runwayMonths },
    grossMargin: { value: grossMargin, change: grossMargin - priorGrossMargin }
  };

  return {
    records: normalized,
    window,
    monthly,
    quarterly,
    aging,
    cards: cardModel,
    charts: {
      revenue: filter.mode === 'quarter' ? quarterly : monthly,
      cashBurn: monthly.map((month) => ({ label: month.label, cash: month.cash || 0, burn: month.burn })),
      aging: [{ name: 'Open AR', ...aging.buckets }]
    },
    insights: buildInsights(cardModel, aging)
  };
}

function buildInsights(cards, aging) {
  const insights = [];
  const revenueChange = cards.revenue.change;

  if (Number.isFinite(revenueChange)) {
    insights.push({
      type: revenueChange >= 0 ? 'positive' : 'warning',
      title: `Revenue ${revenueChange >= 0 ? 'increased' : 'decreased'} ${Math.abs(revenueChange).toFixed(1)}% vs prior period`,
      detail: `${formatCurrency(cards.revenue.value)} recognized in the selected period.`
    });
  }

  if (cards.dso.value > cards.dso.threshold) {
    insights.push({
      type: 'warning',
      title: `DSO exceeds ${cards.dso.threshold}-day threshold`,
      detail: `${cards.dso.value.toFixed(0)} days outstanding with ${formatCurrency(aging.total)} in open AR.`
    });
  }

  if (cards.burnRate.runwayMonths < 6) {
    insights.push({
      type: 'danger',
      title: 'Cash runway is below 6 months',
      detail: `${cards.burnRate.runwayMonths.toFixed(1)} months at the current burn rate.`
    });
  }

  if (cards.grossMargin.value < 45) {
    insights.push({
      type: 'warning',
      title: 'Gross margin is under 45%',
      detail: `${cards.grossMargin.value.toFixed(1)}% for the selected period.`
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'positive',
      title: 'No threshold alerts for the selected period',
      detail: 'Revenue, DSO, cash runway, and margin are within the default guardrails.'
    });
  }

  return insights;
}
