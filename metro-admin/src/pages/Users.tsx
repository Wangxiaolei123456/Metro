import {useEffect, useState} from 'react';
import {fetchCollection, updateItem} from '@/services/collections';
import type {AdminUser} from '@/types';
import {Badge, Card, PageHeader} from '@/components/ui';

const RISK_TONE: Record<AdminUser['risk'], 'success' | 'warn' | 'danger'> = {
  normal: 'success',
  warn: 'warn',
  blocked: 'danger',
};
const RISK_TEXT: Record<AdminUser['risk'], string> = {
  normal: '正常',
  warn: '预警',
  blocked: '已封禁',
};

export function Users() {
  const [data, setData] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchCollection<AdminUser>('users'));
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onRisk(id: string, risk: AdminUser['risk']) {
    try {
      await updateItem<AdminUser>('users', id, {risk});
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败（后端可能未就绪）');
    }
  }

  return (
    <div>
      <PageHeader title="用户与风控" desc="H4 用户管理、钱包绑定与风控处置（数据来自后端 API）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <Card title="用户列表">
        <table className="table">
          <thead>
            <tr>
              <th>用户</th>
              <th>累计站数</th>
              <th>累计乘车</th>
              <th>钱包</th>
              <th>风控</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.totalStops}</td>
                <td>{u.totalRides}</td>
                <td className="muted">{u.wallet ?? '—'}</td>
                <td>
                  <Badge text={RISK_TEXT[u.risk]} tone={RISK_TONE[u.risk]} />
                </td>
                <td>
                  {u.risk !== 'blocked' ? (
                    <a className="link" onClick={() => onRisk(u.id, 'blocked')}>
                      封禁
                    </a>
                  ) : (
                    <a className="link" onClick={() => onRisk(u.id, 'normal')}>
                      解封
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
