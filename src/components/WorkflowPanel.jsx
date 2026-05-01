import { CalendarClock, CircleCheck, Play } from 'lucide-react';
import {
  STATUSES,
  WORKFLOW_TEMPLATES,
  createWorkflowInstance,
  ensureRecurringInstances,
  getCurrentTask,
  getTemplate,
  getWorkflowProgress,
  updateTask
} from '../lib/workflows.js';

export default function WorkflowPanel({ workflows, setWorkflows }) {
  function startWorkflow(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const templateId = form.get('templateId');
    const cadence = form.get('cadence');
    setWorkflows((current) => [createWorkflowInstance(templateId, cadence), ...current]);
    event.currentTarget.reset();
  }

  function patchTask(instanceId, taskId, patch) {
    setWorkflows((current) =>
      ensureRecurringInstances(current.map((instance) => (instance.id === instanceId ? updateTask(instance, taskId, patch) : instance)))
    );
  }

  return (
    <section className="panel workflow-panel">
      <div className="section-heading">
        <div>
          <p>Recurring Workflows</p>
          <h2>Close, recs, and reporting</h2>
        </div>
        <CalendarClock size={20} aria-hidden="true" />
      </div>

      <form className="workflow-start" onSubmit={startWorkflow}>
        <label>
          Template
          <select name="templateId" defaultValue="month-end-close">
            {WORKFLOW_TEMPLATES.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Repeat
          <select name="cadence" defaultValue="monthly">
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="one_time">One time</option>
          </select>
        </label>
        <button type="submit">
          <Play size={16} aria-hidden="true" />
          Start
        </button>
      </form>

      <div className="workflow-list">
        {workflows.map((workflow) => {
          const progress = getWorkflowProgress(workflow);
          const currentTask = getCurrentTask(workflow);
          const template = getTemplate(workflow.templateId);
          return (
            <article className="workflow-card" key={workflow.id}>
              <div className="workflow-card__header">
                <div>
                  <h3>{workflow.name}</h3>
                  <span>{template.description}</span>
                </div>
                <span className={`pill ${workflow.completedAt ? 'success' : ''}`}>
                  {workflow.completedAt ? 'Complete' : workflow.cadence.replace('_', ' ')}
                </span>
              </div>

              <div className="progress-row">
                <div className="progress-track" aria-label={`${progress}% complete`}>
                  <span style={{ width: `${progress}%` }} />
                </div>
                <strong>{progress}%</strong>
              </div>

              <div className="task-list">
                {workflow.tasks.map((task) => (
                  <div className={`task-row ${task.id === currentTask?.id ? 'current' : ''}`} key={task.id}>
                    <CircleCheck size={18} aria-hidden="true" />
                    <div>
                      <strong>{task.title}</strong>
                      <span>{task.estimateMinutes} min {task.completedAt ? ` - done ${new Date(task.completedAt).toLocaleString()}` : ''}</span>
                      <input
                        value={task.notes}
                        onChange={(event) => patchTask(workflow.id, task.id, { notes: event.target.value })}
                        placeholder="Add note"
                      />
                    </div>
                    <select value={task.status} onChange={(event) => patchTask(workflow.id, task.id, { status: event.target.value })}>
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {workflow.nextInstanceId ? <p className="helper-text">Next recurring instance has been generated.</p> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
