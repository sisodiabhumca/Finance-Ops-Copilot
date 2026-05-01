import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { formatCurrency } from '../lib/finance.js';

const agingColors = {
  '0-30': '#2f9e7e',
  '31-60': '#e0a72e',
  '61-90': '#df7a3f',
  '90+': '#c84f5f'
};

export default function FinanceCharts({ charts }) {
  return (
    <div className="chart-grid">
      <section className="panel chart-panel span-2">
        <div className="section-heading">
          <div>
            <p>Revenue Trend</p>
            <h2>Recognized revenue and deferred revenue</h2>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={290}>
          <LineChart data={charts.revenue} margin={{ left: 0, right: 20, top: 15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(value) => formatCurrency(value, { compact: true })} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            <Legend />
            <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#246bfe" strokeWidth={3} dot={false} />
            <Line type="monotone" dataKey="deferred" name="Deferred revenue" stroke="#8e5cf5" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section className="panel chart-panel">
        <div className="section-heading">
          <div>
            <p>Cash vs Burn</p>
            <h2>Cash balance with monthly burn</h2>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={290}>
          <ComposedChart data={charts.cashBurn} margin={{ left: 0, right: 20, top: 15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(value) => formatCurrency(value, { compact: true })} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            <Legend />
            <Bar dataKey="burn" name="Burn" fill="#f2b84b" radius={[5, 5, 0, 0]} />
            <Line type="monotone" dataKey="cash" name="Cash" stroke="#2f9e7e" strokeWidth={3} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </section>

      <section className="panel chart-panel">
        <div className="section-heading">
          <div>
            <p>AR Aging</p>
            <h2>Open invoices by age bucket</h2>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={290}>
          <BarChart data={charts.aging} layout="vertical" margin={{ left: 12, right: 20, top: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tickFormatter={(value) => formatCurrency(value, { compact: true })} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => formatCurrency(value)} />
            <Legend />
            {Object.entries(agingColors).map(([bucket, color]) => (
              <Bar key={bucket} dataKey={bucket} stackId="aging" fill={color} radius={bucket === '90+' ? [0, 5, 5, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </section>
    </div>
  );
}
