import {PUSHES} from '@/data/mock';
import {Badge, Card, PageHeader, Stat} from '@/components/ui';

const CHANNEL: Record<string, string> = {activity: '活动', airdrop: '空投', notice: '通知'};

export function Push() {
  const sentTotal = PUSHES.reduce((s, p) => s + p.sent, 0);
  return (
    <div>
      <PageHeader title="内容推送" desc="H6 活动与通知的精准推送（按城市/用户标签）" />
      <div className="stat-grid">
        <Stat label="推送任务" value={String(PUSHES.length)} />
        <Stat label="累计触达" value={sentTotal.toLocaleString()} />
        <Stat label="待发送" value={String(PUSHES.filter((p) => p.status !== 'sent').length)} />
      </div>
      <Card title="推送任务" action={<button className="btn">+ 新建推送</button>}>
        <table className="table">
          <thead>
            <tr><th>标题</th><th>目标</th><th>渠道</th><th>已发送</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {PUSHES.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.target}</td>
                <td>{CHANNEL[p.channel]}</td>
                <td>{p.sent.toLocaleString()}</td>
                <td>
                  <Badge
                    text={p.status === 'sent' ? '已发送' : p.status === 'scheduled' ? '待发送' : '草稿'}
                    tone={p.status === 'sent' ? 'success' : 'info'}
                  />
                </td>
                <td><a className="link">编辑</a> / <a className="link">发送</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
