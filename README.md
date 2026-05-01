# Finance Ops Copilot

A lightweight internal finance workspace for KPI summaries, recurring finance workflows, reconciliation, and reporting follow-through. It uses React, Recharts, PapaParse, and browser localStorage. No auth, no external integrations, no cron.

## Setup

```bash
npm install
npm run dev
```

The dev server runs at the URL printed by Vite, usually `http://127.0.0.1:5173/`.

## What Is Included

- KPI cards for revenue, cash, DSO, burn rate, and gross margin.
- Revenue, deferred revenue, cash, burn, and AR aging charts.
- CSV upload for NetSuite-style finance data.
- Static mock API dataset at `/mock-api/finance-sample.json`.
- Rule-based insights for revenue movement, DSO, runway, and margin.
- Workflow templates for Month-End Close, Bank Reconciliation, and Revenue Reporting.
- Recurring workflow simulation for monthly and weekly instances.
- Task statuses, task notes, progress bars, current-step highlight, and completion timestamps.
- Reconciliation matcher for bank and ledger CSVs.
- Reporting tracker with Drafted, Reviewed, Submitted statuses and overdue flags.
- localStorage persistence for datasets, workflows, reports, and filters.

## Finance CSV Schema

Use `sample-data/finance-sample.csv` as the starting point.

Required columns:

```csv
record_type,date,period,entity,document_id,due_date,status,amount,cogs,cash_balance,expense_category,deferred_revenue
```

Supported `record_type` values:

- `revenue`: use `amount` for recognized revenue and `cogs` for cost of goods sold.
- `ar_invoice`: use `amount`, `date`, `due_date`, and `status`.
- `ap_bill`: use `amount`, `date`, `due_date`, and `status`.
- `cash_balance`: use `cash_balance`.
- `expense`: use `amount` and `expense_category`.
- `deferred_revenue`: use `deferred_revenue`.

## KPI Logic

- Revenue trend: grouped monthly or quarterly based on the period filter.
- AR aging: open AR invoices split into 0-30, 31-60, 61-90, and 90+ day buckets.
- DSO: open AR divided by trailing 90-day average daily revenue.
- Burn rate: average of the last three months where expenses plus COGS exceed revenue.
- Gross margin: `(revenue - COGS) / revenue`.
- Deferred revenue trend: latest deferred revenue balance by period.

All insights are deterministic and run in the browser.

## Workflows

Open the Recurring Workflows panel, choose a template, choose Monthly, Weekly, or One time, then start it. Updating every task to `Done` records completion timestamps. Monthly and weekly workflows generate the next instance immediately after completion to simulate recurrence.

## Reconciliation Test

1. In the Reconciliation panel, upload `sample-data/bank-transactions.csv` as Bank CSV.
2. Upload `sample-data/ledger-transactions.csv` as Ledger CSV.
3. Leave amount tolerance at `1` and date window at `2` days.
4. Review matched, unmatched, duplicate, and variance sections.
5. Use Export CSV to download reconciliation results.

Raise the amount tolerance to `300` to match the Northstar payment variance in the sample data.

## Export

- KPI PDF: use the `KPI PDF` button, which opens the browser print flow with a print-friendly layout.
- Reconciliation CSV: upload bank and ledger files, then click `Export CSV`.
