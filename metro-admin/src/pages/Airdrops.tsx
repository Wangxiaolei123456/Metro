import {useEffect, useState} from 'react';
import {fetchCollection, deleteItem} from '@/services/collections';
import type {AdminAirdrop} from '@/types';
import {Badge, Card, PageHeader} from '@/components/ui';

const STATUS_TONE: Record<AdminAirdrop['status'], 'info' | 'success' | 'warn'> = {
  pending: 'info',
  active: 'success',
  finished: 'warn',
};
const STATUS_TEXT: Record<AdminAirdrop['status'], string> = {
  pending: '待开始',
  active: '进行中',
  finished: '已结束',
};

export function Airdrops() {
  const [data, setData] = useState<AdminAirdrop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchCollection<AdminAirdrop>('airdrops'));
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onDelete(id: string) {
    if (!confirm('确认删除该空投？')) return;
    try {
      await deleteItem('airdrops', id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败（后端可能未就绪）');
    }
  }

  return (
    <div>
      <PageHeader title="空投管理" desc="H3 链上空投池配置与发放（数据来自后端 API）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <Card title="空投列表" action={<button className="btn">+ 新增</button>}>
        <table className="table">
          <thead>
            <tr>
              <th>空投名称</th>
              <th>总额</th>
              <th>已发放</th>
              <th>领取门槛</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.totalAmount.toLocaleString()}</td>
                <td>{a.distributed.toLocaleString()}</td>
                <td>
                  {a.minPoints ? `积分≥${a.minPoints} ` : ''}
                  {a.minStops ? `站数≥${a.minStops} ` : ''}
                  {a.minActiveDays ? `活跃≥${a.minActiveDays}天` : ''}
                  {!a.minPoints && !a.minStops && !a.minActiveDays ? '—' : ''}
                </td>
                <td>
                  <Badge text={STATUS_TEXT[a.status]} tone={STATUS_TONE[a.status]} />
                </td>
                <td>
                  <a className="link">编辑</a> /{' '}
                  <a className="link" onClick={() => onDelete(a.id)}>
                    删除
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
