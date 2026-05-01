export const WORKFLOW_TEMPLATES = [
  {
    id: 'month-end-close',
    name: 'Month-End Close',
    description: 'A lightweight close checklist for finance operators.',
    tasks: [
      { title: 'Lock prior period transactions', estimateMinutes: 20 },
      { title: 'Review bank activity', estimateMinutes: 35 },
      { title: 'Accrue missing expenses', estimateMinutes: 45 },
      { title: 'Validate revenue and deferred revenue', estimateMinutes: 50 },
      { title: 'Review AR, AP, and cash schedules', estimateMinutes: 40 },
      { title: 'Publish close package', estimateMinutes: 30 }
    ]
  },
  {
    id: 'bank-reconciliation',
    name: 'Bank Reconciliation',
    description: 'Match bank activity to ledger transactions and resolve exceptions.',
    tasks: [
      { title: 'Import bank transactions', estimateMinutes: 10 },
      { title: 'Import ledger transactions', estimateMinutes: 10 },
      { title: 'Run matching pass', estimateMinutes: 15 },
      { title: 'Investigate unmatched transactions', estimateMinutes: 45 },
      { title: 'Post adjustments', estimateMinutes: 25 },
      { title: 'Sign off reconciliation', estimateMinutes: 10 }
    ]
  },
  {
    id: 'revenue-reporting',
    name: 'Revenue Reporting',
    description: 'Recurring reporting flow for revenue, margin, and deferred revenue.',
    tasks: [
      { title: 'Pull revenue detail', estimateMinutes: 15 },
      { title: 'Review deferred revenue movement', estimateMinutes: 30 },
      { title: 'Validate churn and expansion notes', estimateMinutes: 35 },
      { title: 'Prepare revenue memo', estimateMinutes: 45 },
      { title: 'Submit reporting package', estimateMinutes: 15 }
    ]
  }
];

export const STATUSES = ['Not Started', 'In Progress', 'Done'];

export function seedWorkflowInstances() {
  return [
    createWorkflowInstance('month-end-close', 'monthly', new Date().toISOString(), 'May 2026 Close'),
    createWorkflowInstance('bank-reconciliation', 'weekly', new Date().toISOString(), 'Weekly Bank Rec')
  ];
}

export function createWorkflowInstance(templateId, cadence = 'monthly', startDate = new Date().toISOString(), name) {
  const template = WORKFLOW_TEMPLATES.find((item) => item.id === templateId) || WORKFLOW_TEMPLATES[0];
  const id = `wf-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return {
    id,
    templateId,
    name: name || template.name,
    cadence,
    startedAt: startDate,
    dueDate: getDueDate(startDate, cadence),
    completedAt: '',
    nextInstanceId: '',
    tasks: template.tasks.map((task, index) => ({
      id: `${id}-task-${index}`,
      title: task.title,
      estimateMinutes: task.estimateMinutes,
      status: index === 0 ? 'In Progress' : 'Not Started',
      notes: '',
      completedAt: ''
    }))
  };
}

export function getTemplate(templateId) {
  return WORKFLOW_TEMPLATES.find((template) => template.id === templateId) || WORKFLOW_TEMPLATES[0];
}

export function getWorkflowProgress(instance) {
  const total = instance.tasks.length || 1;
  const done = instance.tasks.filter((task) => task.status === 'Done').length;
  return Math.round((done / total) * 100);
}

export function getCurrentTask(instance) {
  return instance.tasks.find((task) => task.status !== 'Done') || instance.tasks[instance.tasks.length - 1];
}

export function updateTask(instance, taskId, patch) {
  const now = new Date().toISOString();
  const tasks = instance.tasks.map((task) => {
    if (task.id !== taskId) return task;
    const nextStatus = patch.status ?? task.status;
    return {
      ...task,
      ...patch,
      completedAt: nextStatus === 'Done' ? task.completedAt || now : ''
    };
  });

  const isComplete = tasks.every((task) => task.status === 'Done');
  return {
    ...instance,
    tasks,
    completedAt: isComplete ? instance.completedAt || now : ''
  };
}

export function ensureRecurringInstances(instances) {
  const result = [...instances];

  result.forEach((instance, index) => {
    if (!instance.completedAt || instance.nextInstanceId || !['monthly', 'weekly'].includes(instance.cadence)) return;
    const nextStart = getNextStart(instance.completedAt, instance.cadence);
    const next = createWorkflowInstance(instance.templateId, instance.cadence, nextStart, instance.name);
    next.generatedFrom = instance.id;
    result[index] = { ...instance, nextInstanceId: next.id };
    result.push(next);
  });

  return result;
}

function getDueDate(startDate, cadence) {
  const date = new Date(startDate);
  if (cadence === 'weekly') date.setDate(date.getDate() + 5);
  else date.setDate(date.getDate() + 7);
  return date.toISOString();
}

function getNextStart(completedAt, cadence) {
  const date = new Date(completedAt);
  if (cadence === 'weekly') date.setDate(date.getDate() + 7);
  else date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}
