import {ACTIVITIES} from '@/data/mock';
import {Badge, Card, PageHeader, Stat} from '@/components/ui';

export function Activities() {
  const totalEnrolled = ACTIVITIES.reduce((s, a) => s + a.enrolled, 0);
  return (
    <div>
      <PageHeader title="活动 / 任务配置" desc="H2 创建活动、设置奖励、上下线与时间窗口" />
      <div className="stat-grid">
        <Stat label="进行中活动" value={String(ACTIVITIES.length)} />
        <Stat label="累计报名" value={totalEnrolled.toLocaleString()} />
        <Stat label="奖励积分池" value={ACTIVITIES.reduce((s, a) => s + a.rewardPoints * a.enrolled, 0).toLocaleString()} />
      </div>
      <Card title="活动列表" action={<button className="btn">+ 创建活动</button>}>
        <table className="table">
          <thead>
            <tr><th>活动</th><th>类型</th><th>城市</th><th>积分</th><th>名额</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {ACTIVITIES.map((a) => (
              <tr key={a.id}>
                <td>{a.title}</td>
                <td>{a.type}</td>
                <td>{a.city}</td>
                <td>{a.rewardPoints}</td>
                <td>{a.enrolled}/{a.capacity}</td>
                <td><Badge text={a.status === 'online' ? '上线' : '下线'} tone={a.status === 'online' ? 'success' : 'warn'} /></td>
                <td><a className="link">编辑</a> / <a className="link">下线</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
