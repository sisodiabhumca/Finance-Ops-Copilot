import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export default function KpiCard({ label, value, detail, change, tone = 'neutral', icon: Icon }) {
  const isPositive = change >= 0;
  const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight;

  return (
    <section className={`kpi-card ${tone}`}>
      <div className="kpi-card__top">
        <span>{label}</span>
        {Icon ? <Icon size={18} aria-hidden="true" /> : null}
      </div>
      <strong>{value}</strong>
      <div className="kpi-card__bottom">
        {typeof change === 'number' ? (
          <span className={`trend ${isPositive ? 'up' : 'down'}`}>
            <TrendIcon size={16} aria-hidden="true" />
            {Math.abs(change).toFixed(1)}%
          </span>
        ) : null}
        <span>{detail}</span>
      </div>
    </section>
  );
}
