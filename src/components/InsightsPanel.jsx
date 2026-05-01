import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const iconMap = {
  positive: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertTriangle,
  info: Info
};

export default function InsightsPanel({ insights, reports, workflows }) {
  const today = new Date();
  const overdueReports = reports.filter((report) => report.status !== 'Submitted' && new Date(`${report.deadline}T23:59:59`) < today);
  const activeWorkflows = workflows.filter((workflow) => !workflow.completedAt);

  return (
    <section className="panel attention-panel">
      <div className="section-heading">
        <div>
          <p>Today</p>
          <h2>What needs attention</h2>
        </div>
      </div>

      <div className="attention-list">
        {overdueReports.length ? (
          <div className="attention-item danger">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>{overdueReports.length} report{overdueReports.length > 1 ? 's are' : ' is'} overdue</strong>
              <span>{overdueReports.map((report) => report.name).join(', ')}</span>
            </div>
          </div>
        ) : null}

        {activeWorkflows.slice(0, 2).map((workflow) => (
          <div className="attention-item" key={workflow.id}>
            <Info size={18} aria-hidden="true" />
            <div>
              <strong>{workflow.name}</strong>
              <span>Due {new Date(workflow.dueDate).toLocaleDateString()}</span>
            </div>
          </div>
        ))}

        {insights.map((insight) => {
          const Icon = iconMap[insight.type] || Info;
          return (
            <div className={`attention-item ${insight.type}`} key={insight.title}>
              <Icon size={18} aria-hidden="true" />
              <div>
                <strong>{insight.title}</strong>
                <span>{insight.detail}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
