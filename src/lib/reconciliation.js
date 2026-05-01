import { toNumber } from './finance.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export function normalizeTransaction(row, source) {
  const amount = toNumber(row.amount);
  return {
    id: row.id || row.transaction_id || row.reference || `${source}-${Math.random().toString(16).slice(2)}`,
    date: row.date,
    description: row.description || row.memo || '',
    amount,
    source
  };
}

export function reconcileTransactions(bankRows, ledgerRows, options) {
  const amountTolerance = toNumber(options.amountTolerance);
  const dayTolerance = Number(options.dayTolerance || 0);
  const bank = bankRows.map((row) => normalizeTransaction(row, 'bank'));
  const ledger = ledgerRows.map((row) => normalizeTransaction(row, 'ledger'));
  const usedLedger = new Set();
  const matched = [];
  const unmatchedBank = [];

  bank.forEach((bankTxn) => {
    const candidates = ledger
      .map((ledgerTxn, index) => ({ ledgerTxn, index, score: getMatchScore(bankTxn, ledgerTxn, amountTolerance, dayTolerance) }))
      .filter((candidate) => !usedLedger.has(candidate.index) && candidate.score !== null)
      .sort((a, b) => a.score - b.score);

    if (candidates.length) {
      const best = candidates[0];
      usedLedger.add(best.index);
      matched.push({
        bank: bankTxn,
        ledger: best.ledgerTxn,
        variance: bankTxn.amount - best.ledgerTxn.amount,
        dateDelta: Math.abs(daysBetween(bankTxn.date, best.ledgerTxn.date))
      });
    } else {
      unmatchedBank.push(bankTxn);
    }
  });

  const unmatchedLedger = ledger.filter((_, index) => !usedLedger.has(index));
  const duplicates = findDuplicates([...bank, ...ledger]);
  const matchedTotal = matched.reduce((sum, item) => sum + item.bank.amount, 0);
  const remainingVariance =
    unmatchedBank.reduce((sum, item) => sum + item.amount, 0) -
    unmatchedLedger.reduce((sum, item) => sum + item.amount, 0);

  return {
    matched,
    unmatchedBank,
    unmatchedLedger,
    duplicates,
    summary: {
      matchedTotal,
      remainingVariance,
      matchedCount: matched.length,
      unmatchedCount: unmatchedBank.length + unmatchedLedger.length
    }
  };
}

export function flattenReconciliationResults(results) {
  const rows = [];
  results.matched.forEach((item) => {
    rows.push({
      status: 'matched',
      bank_id: item.bank.id,
      bank_date: item.bank.date,
      bank_description: item.bank.description,
      bank_amount: item.bank.amount,
      ledger_id: item.ledger.id,
      ledger_date: item.ledger.date,
      ledger_description: item.ledger.description,
      ledger_amount: item.ledger.amount,
      variance: item.variance
    });
  });
  results.unmatchedBank.forEach((item) => {
    rows.push({
      status: 'unmatched_bank',
      bank_id: item.id,
      bank_date: item.date,
      bank_description: item.description,
      bank_amount: item.amount
    });
  });
  results.unmatchedLedger.forEach((item) => {
    rows.push({
      status: 'unmatched_ledger',
      ledger_id: item.id,
      ledger_date: item.date,
      ledger_description: item.description,
      ledger_amount: item.amount
    });
  });
  return rows;
}

function getMatchScore(bankTxn, ledgerTxn, amountTolerance, dayTolerance) {
  const amountDelta = Math.abs(bankTxn.amount - ledgerTxn.amount);
  const dateDelta = Math.abs(daysBetween(bankTxn.date, ledgerTxn.date));
  if (amountDelta > amountTolerance || dateDelta > dayTolerance) return null;
  return amountDelta * 100 + dateDelta;
}

function daysBetween(a, b) {
  const left = new Date(`${a}T00:00:00`);
  const right = new Date(`${b}T00:00:00`);
  return Math.round((left.getTime() - right.getTime()) / DAY_MS);
}

function findDuplicates(transactions) {
  const groups = new Map();
  transactions.forEach((txn) => {
    const key = `${txn.source}:${txn.date}:${txn.amount}:${txn.description.toLowerCase().trim()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(txn);
  });
  return [...groups.values()].filter((group) => group.length > 1).flat();
}
