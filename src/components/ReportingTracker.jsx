import { FileCheck2, Plus } from 'lucide-react';
import { useState } from 'react';

export const reportStatuses = ['Drafted', 'Reviewed', 'Submitted'];

export function seedReports() {
  return [
    { id: 'rep-1', name: 'Monthly Financial Package', owner: 'Finance Ops', deadline: '2026-05-03', status: 'Drafted' },
    { id: 'rep-2', name: 'Board KPI Summary', owner: 'Controller', deadline: '2026-05-06', status: 'Reviewed' },
    { id: 'rep-3', name: 'Sales Tax Filing', owner: 'Accounting', deadline: '2026-04-29', status: 'Drafted' }
  ];
}

export default function ReportingTracker({ reports, setReports }) {
  const [newReport, setNewReport] = useState({ name: '', owner: '', deadline: '' });

  function patchReport(id, patch) {
    setReports((current) => current.map((report) => (report.id === id ? { ...report, ...patch } : report)));
  }

  function addReport(event) {
    event.preventDefault();
    if (!newReport.name || !newReport.deadline) return;
    setReports((current) => [
      ...current,
      {
        id: `rep-${Date.now()}`,
        name: newReport.name,
        owner: newReport.owner || 'Finance',
        deadline: newReport.deadline,
        status: 'Drafted'
      }
    ]);
    setNewReport({ name: '', owner: '', deadline: '' });
  }

  return (
    <section className="panel reports-panel">
      <div className="section-heading">
        <div>
          <p>Reporting Tracker</p>
          <h2>Draft, review, submit</h2>
        </div>
        <FileCheck2 size={20} aria-hidden="true" />
      </div>

      <form className="report-form" onSubmit={addReport}>
        <input value={newReport.name} onChange={(event) => setNewReport({ ...newReport, name: event.target.value })} placeholder="Report name" />
        <input value={newReport.owner} onChange={(event) => setNewReport({ ...newReport, owner: event.target.value })} placeholder="Owner" />
        <input type="date" value={newReport.deadline} onChange={(event) => setNewReport({ ...newReport, deadline: event.target.value })} />
        <button type="submit" aria-label="Add report">
          <Plus size={18} aria-hidden="true" />
        </button>
      </form>

      <div className="report-list">
        {reports.map((report) => {
          const overdue = report.status !== 'Submitted' && new Date(`${report.deadline}T23:59:59`) < new Date();
          return (
            <article className={`report-row ${overdue ? 'overdue' : ''}`} key={report.id}>
              <div>
                <strong>{report.name}</strong>
                <span>{report.owner} - due {new Date(`${report.deadline}T00:00:00`).toLocaleDateString()}</span>
              </div>
              {overdue ? <span className="pill danger">Overdue</span> : null}
              <select value={report.status} onChange={(event) => patchReport(report.id, { status: event.target.value })}>
                {reportStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </article>
          );
        })}
      </div>
    </section>
  );
}
