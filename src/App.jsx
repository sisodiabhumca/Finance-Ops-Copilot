import { Banknote, Clock3, DollarSign, Flame, Printer, WalletCards } from 'lucide-react';
import { useMemo, useState } from 'react';
import DataManager from './components/DataManager.jsx';
import FinanceCharts from './components/FinanceCharts.jsx';
import InsightsPanel from './components/InsightsPanel.jsx';
import KpiCard from './components/KpiCard.jsx';
import ReconciliationPanel from './components/ReconciliationPanel.jsx';
import ReportingTracker, { seedReports } from './components/ReportingTracker.jsx';
import WorkflowPanel from './components/WorkflowPanel.jsx';
import { sampleFinanceRecords } from './data/sampleRecords.js';
import { buildKpiModel, formatCurrency, formatPercent } from './lib/finance.js';
import { useLocalStorageState } from './lib/storage.js';
import { seedWorkflowInstances } from './lib/workflows.js';

const initialDatasets = [
  {
    id: 'sample',
    name: 'Sample NetSuite export',
    createdAt: new Date().toISOString(),
    records: sampleFinanceRecords
  }
];

export default function App() {
  const [datasets, setDatasets] = useLocalStorageState('financeOps.datasets', initialDatasets);
  const [activeDatasetId, setActiveDatasetId] = useLocalStorageState('financeOps.activeDatasetId', 'sample');
  const [filter, setFilter] = useLocalStorageState('financeOps.periodFilter', {
    mode: 'month',
    startDate: '2026-04-01',
    endDate: '2026-04-30'
  });
  const [workflows, setWorkflows] = useLocalStorageState('financeOps.workflows', seedWorkflowInstances());
  const [reports, setReports] = useLocalStorageState('financeOps.reports', seedReports());
  const [message, setMessage] = useState('');

  const activeDataset = datasets.find((dataset) => dataset.id === activeDatasetId) || datasets[0];
  const model = useMemo(() => buildKpiModel(activeDataset?.records || [], filter), [activeDataset, filter]);

  function saveDataset(name, records) {
    const dataset = {
      id: `dataset-${Date.now()}`,
      name,
      records,
      createdAt: new Date().toISOString()
    };
    setDatasets((current) => [dataset, ...current]);
    setActiveDatasetId(dataset.id);
  }

  function resetSample() {
    setDatasets(initialDatasets);
    setActiveDatasetId('sample');
    setMessage('Sample dataset restored.');
  }

  function exportKpiPdf() {
    window.print();
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">Finance Ops Copilot</span>
          <h1>Month-end command center</h1>
          <p>KPIs, recurring workflows, reconciliations, and reporting in one lightweight workspace.</p>
        </div>
        <button type="button" className="secondary print-button" onClick={exportKpiPdf}>
          <Printer size={16} aria-hidden="true" />
          KPI PDF
        </button>
      </header>

      {message ? (
        <div className="toast" role="status">
          {message}
          <button type="button" onClick={() => setMessage('')} aria-label="Dismiss message">
            x
          </button>
        </div>
      ) : null}

      <main>
        <section className="toolbar panel">
          <div>
            <p>Period Filter</p>
            <div className="segmented" aria-label="Period filter">
              {['month', 'quarter', 'custom'].map((mode) => (
                <button
                  type="button"
                  key={mode}
                  className={filter.mode === mode ? 'active' : ''}
                  onClick={() => setFilter((current) => ({ ...current, mode }))}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          {filter.mode === 'custom' ? (
            <div className="date-range">
              <label>
                From
                <input type="date" value={filter.startDate} onChange={(event) => setFilter({ ...filter, startDate: event.target.value })} />
              </label>
              <label>
                To
                <input type="date" value={filter.endDate} onChange={(event) => setFilter({ ...filter, endDate: event.target.value })} />
              </label>
            </div>
          ) : null}
          <span className="period-chip">
            Showing {model.window.start.toLocaleDateString()} to {model.window.end.toLocaleDateString()}
          </span>
        </section>

        <div className="top-grid">
          <div className="kpi-grid">
            <KpiCard
              label="Revenue"
              value={formatCurrency(model.cards.revenue.value)}
              change={model.cards.revenue.change}
              detail="vs prior period"
              icon={DollarSign}
              tone="blue"
            />
            <KpiCard
              label="Cash"
              value={formatCurrency(model.cards.cash.latest)}
              change={model.cards.cash.change}
              detail="latest balance"
              icon={WalletCards}
              tone="green"
            />
            <KpiCard
              label="DSO"
              value={`${model.cards.dso.value.toFixed(0)} days`}
              detail={`threshold ${model.cards.dso.threshold} days`}
              icon={Clock3}
              tone={model.cards.dso.value > model.cards.dso.threshold ? 'amber' : 'green'}
            />
            <KpiCard
              label="Burn Rate"
              value={formatCurrency(model.cards.burnRate.value)}
              detail={`${Number.isFinite(model.cards.burnRate.runwayMonths) ? model.cards.burnRate.runwayMonths.toFixed(1) : 'unlimited'} months runway`}
              icon={Flame}
              tone={model.cards.burnRate.runwayMonths < 6 ? 'amber' : 'green'}
            />
            <KpiCard
              label="Gross Margin"
              value={`${model.cards.grossMargin.value.toFixed(1)}%`}
              change={model.cards.grossMargin.change}
              detail={formatPercent(model.cards.grossMargin.change)}
              icon={Banknote}
            />
          </div>
          <InsightsPanel insights={model.insights} reports={reports} workflows={workflows} />
        </div>

        <FinanceCharts charts={model.charts} />

        <div className="operations-grid">
          <DataManager
            datasets={datasets}
            activeDatasetId={activeDataset?.id || 'sample'}
            setActiveDatasetId={setActiveDatasetId}
            saveDataset={saveDataset}
            resetSample={resetSample}
            setMessage={setMessage}
          />
          <ReportingTracker reports={reports} setReports={setReports} />
        </div>

        <WorkflowPanel workflows={workflows} setWorkflows={setWorkflows} />
        <ReconciliationPanel setMessage={setMessage} />
      </main>
    </div>
  );
}
