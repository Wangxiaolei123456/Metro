import {useEffect, useState} from 'react';
import {fetchCollection} from '@/services/collections';
import type {DailyMetric} from '@/types';
import {Card, PageHeader} from '@/components/ui';

function Stat({label, value, accent}: {label: string; value: string; accent?: boolean}) {
  return (
    <div className="stat">
      <div className="stat-value" style={accent ? {color: 'var(--accent)'} : undefined}>
        {value}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function Dashboard() {
  const [metrics, setMetrics] = useState<DailyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setMetrics(await fetchCollection<DailyMetric>('metrics'));
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const last = metrics[metrics.length - 1];
  const sum = (k: keyof DailyMetric) =>
    metrics.reduce((acc, m) => acc + (typeof m[k] === 'number' ? (m[k] as number) : 0), 0);

  return (
    <div>
      <PageHeader title="运营数据看板" desc="H5 关键指标聚合（数据来自后端 API）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <div className="stat-grid">
        <Card>
          <Stat label="最新日活 DAU" value={last ? last.dau.toLocaleString() : '—'} accent />
        </Card>
        <Card>
          <Stat label="最新乘车次数" value={last ? last.rides.toLocaleString() : '—'} />
        </Card>
        <Card>
          <Stat label="最新发放积分" value={last ? last.points.toLocaleString() : '—'} />
        </Card>
        <Card>
          <Stat label="最新空投领取" value={last ? last.claims.toLocaleString() : '—'} />
        </Card>
        <Card>
          <Stat label="累计乘车(区间)" value={sum('rides').toLocaleString()} />
        </Card>
        <Card>
          <Stat label="累计积分(区间)" value={sum('points').toLocaleString()} />
        </Card>
      </div>

      <Card title="每日指标趋势">
        <table className="table">
          <thead>
            <tr>
              <th>日期</th>
              <th>DAU</th>
              <th>乘车</th>
              <th>积分</th>
              <th>空投领取</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.date}>
                <td>{m.date}</td>
                <td>{m.dau.toLocaleString()}</td>
                <td>{m.rides.toLocaleString()}</td>
                <td>{m.points.toLocaleString()}</td>
                <td>{m.claims.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
