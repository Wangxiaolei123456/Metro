import {METRICS} from '@/data/mock';
import {BarChart, Card, PageHeader, Stat} from '@/components/ui';

export function Dashboard() {
  const last = METRICS[METRICS.length - 1];
  const prev = METRICS[METRICS.length - 2];
  const dauTrend = (((last.dau - prev.dau) / prev.dau) * 100).toFixed(1);

  return (
    <div>
      <PageHeader title="数据看板" desc="H5 核心运营指标（DAU/MAU、乘车站数、积分发放、空投领取、邀请转化）" />
      <div className="stat-grid">
        <Stat label="DAU（今日）" value={last.dau.toLocaleString()} sub={`▲ ${dauTrend}% 环比`} />
        <Stat label="乘车次数" value={last.rides.toLocaleString()} sub="今日" />
        <Stat label="积分发放" value={last.points.toLocaleString()} sub="今日" />
        <Stat label="空投领取" value={last.claims.toLocaleString()} sub="今日" />
      </div>
      <div className="grid-2">
        <Card title="日活趋势（DAU）">
          <BarChart data={METRICS.map((m) => ({date: m.date, value: m.dau}))} label="DAU" />
        </Card>
        <Card title="每日乘车次数">
          <BarChart data={METRICS.map((m) => ({date: m.date, value: m.rides}))} label="乘车" color="#43A047" />
        </Card>
        <Card title="每日积分发放">
          <BarChart data={METRICS.map((m) => ({date: m.date, value: m.points}))} label="积分" color="#F59E0B" />
        </Card>
        <Card title="每日空投领取">
          <BarChart data={METRICS.map((m) => ({date: m.date, value: m.claims}))} label="领取" color="#EF4444" />
        </Card>
      </div>
    </div>
  );
}
