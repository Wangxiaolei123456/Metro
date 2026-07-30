import {AIRDROPS} from '@/data/mock';
import {Badge, Card, PageHeader, Stat} from '@/components/ui';

export function Airdrops() {
  const total = AIRDROPS.reduce((s, a) => s + a.totalAmount, 0);
  const dist = AIRDROPS.reduce((s, a) => s + a.distributed, 0);
  return (
    <div>
      <PageHeader title="空投管理" desc="H3 配置空投池、触发条件、分批发放与状态监控" />
      <div className="stat-grid">
        <Stat label="空投池总量" value={total.toLocaleString()} />
        <Stat label="已发放" value={dist.toLocaleString()} sub={`${((dist / total) * 100).toFixed(1)}%`} />
        <Stat label="进行中" value={String(AIRDROPS.filter((a) => a.status === 'active').length)} />
      </div>
      <Card title="空投活动" action={<button className="btn">+ 新建空投</button>}>
        <table className="table">
          <thead>
            <tr><th>名称</th><th>总量</th><th>已发放</th><th>进度</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {AIRDROPS.map((a) => {
              const pct = Math.round((a.distributed / a.totalAmount) * 100);
              return (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.totalAmount.toLocaleString()}</td>
                  <td>{a.distributed.toLocaleString()}</td>
                  <td>
                    <div className="progress"><div className="progress-bar" style={{width: `${pct}%`}} /></div>
                    <span className="muted">{pct}%</span>
                  </td>
                  <td><Badge text={a.status === 'active' ? '进行中' : a.status === 'finished' ? '已结束' : '待开始'} tone={a.status === 'active' ? 'success' : 'info'} /></td>
                  <td><a className="link">分批发放</a>{' / '}<a className="link">监控</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
