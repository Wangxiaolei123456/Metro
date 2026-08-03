import {useEffect, useState} from 'react';
import {fetchCollection, createItem, deleteItem} from '@/services/collections';
import type {AdminActivity} from '@/types';
import {Badge, Card, PageHeader} from '@/components/ui';

export function Activities() {
  const [data, setData] = useState<AdminActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCollection<AdminActivity>('activities');
      setData(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onAdd() {
    if (!title.trim()) return;
    try {
      await createItem<AdminActivity>('activities', {
        title: title.trim(),
        type: 'merchant',
        city: '演示城',
        status: 'online',
        rewardPoints: 10,
        enrolled: 0,
        capacity: 100,
      });
      setTitle('');
      setShowForm(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '新增失败（后端可能未就绪）');
    }
  }

  async function onDelete(id: string) {
    if (!confirm('确认下线该活动？')) return;
    try {
      await deleteItem('activities', id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败（后端可能未就绪）');
    }
  }

  return (
    <div>
      <PageHeader title="活动与任务" desc="H2 运营活动 / 任务配置（数据来自后端 API）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <Card
        title="活动列表"
        action={
          <button className="btn" onClick={() => setShowForm((v) => !v)}>
            + 新增活动
          </button>
        }
      >
        {showForm && (
          <div className="flex gap">
            <input
              className="input"
              placeholder="活动标题"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button className="btn" onClick={onAdd}>
              创建
            </button>
          </div>
        )}
        <table className="table">
          <thead>
            <tr>
              <th>活动</th>
              <th>类型</th>
              <th>城市</th>
              <th>奖励积分</th>
              <th>报名 / 名额</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>{a.title}</td>
                <td>{a.type}</td>
                <td>{a.city}</td>
                <td>{a.rewardPoints}</td>
                <td>
                  {a.enrolled} / {a.capacity}
                </td>
                <td>
                  <Badge
                    text={a.status === 'online' ? '进行中' : '已下线'}
                    tone={a.status === 'online' ? 'success' : 'warn'}
                  />
                </td>
                <td>
                  <a className="link">编辑</a> /{' '}
                  <a className="link" onClick={() => onDelete(a.id)}>
                    下线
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
