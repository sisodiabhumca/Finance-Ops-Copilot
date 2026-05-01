import { Database, Upload } from 'lucide-react';
import { parseFinanceCsvFile } from '../lib/csv.js';

export default function DataManager({
  datasets,
  activeDatasetId,
  setActiveDatasetId,
  saveDataset,
  resetSample,
  setMessage
}) {
  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const records = await parseFinanceCsvFile(file);
      saveDataset(file.name.replace(/\.csv$/i, ''), records);
      setMessage(`Loaded ${records.length} finance rows from ${file.name}.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      event.target.value = '';
    }
  }

  async function loadMockApi() {
    try {
      const response = await fetch('/mock-api/finance-sample.json');
      const data = await response.json();
      saveDataset('Mock API dataset', data.records);
      setMessage(`Loaded ${data.records.length} rows from the mock API endpoint.`);
    } catch {
      setMessage('Could not load the mock API dataset.');
    }
  }

  return (
    <section className="panel data-panel">
      <div className="section-heading">
        <div>
          <p>Data Input</p>
          <h2>NetSuite-style dataset</h2>
        </div>
        <Database size={20} aria-hidden="true" />
      </div>

      <div className="field-row">
        <label>
          Dataset
          <select value={activeDatasetId} onChange={(event) => setActiveDatasetId(event.target.value)}>
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.name}
              </option>
            ))}
          </select>
        </label>
        <label className="file-button">
          <Upload size={16} aria-hidden="true" />
          Upload CSV
          <input type="file" accept=".csv" onChange={handleUpload} />
        </label>
      </div>

      <div className="button-row">
        <button type="button" className="secondary" onClick={loadMockApi}>
          Load Mock API
        </button>
        <button type="button" className="ghost" onClick={resetSample}>
          Reset Sample
        </button>
      </div>

      <p className="helper-text">
        CSV schema: record_type, date, entity, document_id, due_date, status, amount, cogs, cash_balance,
        expense_category, deferred_revenue.
      </p>
    </section>
  );
}
