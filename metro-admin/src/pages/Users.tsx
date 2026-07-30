import {USERS} from '@/data/mock';
import {Badge, Card, PageHeader, Stat} from '@/components/ui';

const RISK_LABEL: Record<string, {text: string; tone: 'success' | 'warn' | 'danger'}> = {
  normal: {text: '正常', tone: 'success'},
  warn: {text: '预警', tone: 'warn'},
  blocked: {text: '已封禁', tone: 'danger'},
};

export function Users() {
  const blocked = USERS.filter((u) => u.risk === 'blocked').length;
  const warned = USERS.filter((u) => u.risk === 'warn').length;
  return (
    <div>
      <PageHeader title="用户与风控" desc="H4 用户列表、异常打卡审核、作弊封禁" />
      <div className="stat-grid">
        <Stat label="用户总数" value={String(USERS.length)} />
        <Stat label="风险预警" value={String(warned)} sub="待核查" />
        <Stat label="已封禁" value={String(blocked)} />
      </div>
      <Card title="用户列表">
        <table className="table">
          <thead>
            <tr><th>用户</th><th>累计站数</th><th>乘车次数</th><th>钱包</th><th>风险</th><th>操作</th></tr>
          </thead>
          <tbody>
            {USERS.map((u) => {
              const r = RISK_LABEL[u.risk];
              return (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.totalStops}</td>
                  <td>{u.totalRides}</td>
                  <td className="muted">{u.wallet ?? '未绑定'}</td>
                  <td><Badge text={r.text} tone={r.tone} /></td>
                  <td>
                    {u.risk === 'blocked'
                      ? <a className="link">解封</a>
                      : <><a className="link">核查</a>{' / '}<a className="link danger">封禁</a></> }
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
