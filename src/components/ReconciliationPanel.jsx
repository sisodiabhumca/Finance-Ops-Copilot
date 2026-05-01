import { Download, Repeat2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { parseTransactionCsvFile, toCsv } from '../lib/csv.js';
import { formatCurrency } from '../lib/finance.js';
import { flattenReconciliationResults, reconcileTransactions } from '../lib/reconciliation.js';

export default function ReconciliationPanel({ setMessage }) {
  const [bankRows, setBankRows] = useState([]);
  const [ledgerRows, setLedgerRows] = useState([]);
  const [amountTolerance, setAmountTolerance] = useState(1);
  const [dayTolerance, setDayTolerance] = useState(2);

  const results = useMemo(() => {
    if (!bankRows.length || !ledgerRows.length) return null;
    return reconcileTransactions(bankRows, ledgerRows, { amountTolerance, dayTolerance });
  }, [bankRows, ledgerRows, amountTolerance, dayTolerance]);

  async function handleFile(event, setter, label) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseTransactionCsvFile(file);
      setter(rows);
      setMessage(`Loaded ${rows.length} ${label} transactions from ${file.name}.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      event.target.value = '';
    }
  }

  function exportCsv() {
    if (!results) return;
    const csv = toCsv(flattenReconciliationResults(results));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'reconciliation-results.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel reconciliation-panel">
      <div className="section-heading">
        <div>
          <p>Reconciliation</p>
          <h2>Bank to ledger matching</h2>
        </div>
        <Repeat2 size={20} aria-hidden="true" />
      </div>

      <div className="recon-controls">
        <label className="file-button compact">
          <Upload size={16} aria-hidden="true" />
          Bank CSV
          <input type="file" accept=".csv" onChange={(event) => handleFile(event, setBankRows, 'bank')} />
        </label>
        <label className="file-button compact">
          <Upload size={16} aria-hidden="true" />
          Ledger CSV
          <input type="file" accept=".csv" onChange={(event) => handleFile(event, setLedgerRows, 'ledger')} />
        </label>
        <label>
          Amount tolerance
          <input type="number" min="0" step="0.01" value={amountTolerance} onChange={(event) => setAmountTolerance(event.target.value)} />
        </label>
        <label>
          Date window
          <input type="number" min="0" value={dayTolerance} onChange={(event) => setDayTolerance(event.target.value)} />
        </label>
      </div>

      {results ? (
        <>
          <div className="summary-strip">
            <span>
              <strong>{results.summary.matchedCount}</strong> matched
            </span>
            <span>
              <strong>{formatCurrency(results.summary.matchedTotal)}</strong> total matched
            </span>
            <span>
              <strong>{formatCurrency(results.summary.remainingVariance)}</strong> remaining variance
            </span>
            <button type="button" className="secondary" onClick={exportCsv}>
              <Download size={16} aria-hidden="true" />
              Export CSV
            </button>
          </div>

          <div className="recon-results">
            <ResultTable title="Matched" rows={results.matched.slice(0, 6)} kind="matched" />
            <ResultTable title="Unmatched Bank" rows={results.unmatchedBank} kind="bank" />
            <ResultTable title="Unmatched Ledger" rows={results.unmatchedLedger} kind="ledger" />
            <ResultTable title="Duplicates" rows={results.duplicates} kind="duplicate" />
          </div>
        </>
      ) : (
        <p className="helper-text">Upload the sample bank and ledger CSVs to run the matching pass.</p>
      )}
    </section>
  );
}

function ResultTable({ title, rows, kind }) {
  return (
    <div className="mini-table">
      <div className="mini-table__title">
        <strong>{title}</strong>
        <span>{rows.length}</span>
      </div>
      <table>
        <tbody>
          {rows.length ? (
            rows.map((row, index) => {
              const item = kind === 'matched' ? row.bank : row;
              return (
                <tr key={`${title}-${item.id}-${index}`}>
                  <td>{item.date}</td>
                  <td>{item.description}</td>
                  <td>{formatCurrency(item.amount)}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan="3">None</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
