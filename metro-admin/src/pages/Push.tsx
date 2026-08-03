import {useEffect, useState} from 'react';
import {fetchCollection, createItem, updateItem} from '@/services/collections';
import type {PushTask} from '@/types';
import {Badge, Card, PageHeader} from '@/components/ui';

const CHANNEL_TEXT: Record<PushTask['channel'], string> = {
  activity: '活动',
  airdrop: '空投',
  notice: '通知',
};
const STATUS_TONE: Record<PushTask['status'], 'warn' | 'info' | 'success'> = {
  draft: 'warn',
  scheduled: 'info',
  sent: 'success',
};
const STATUS_TEXT: Record<PushTask['status'], string> = {
  draft: '草稿',
  scheduled: '已排期',
  sent: '已发送',
};

export function Push() {
  const [data, setData] = useState<PushTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchCollection<PushTask>('pushes'));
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
      await createItem<PushTask>('pushes', {
        title: title.trim(),
        target: '全部用户',
        channel: 'notice',
        sent: 0,
        status: 'draft',
      });
      setTitle('');
      setShowForm(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '新增失败（后端可能未就绪）');
    }
  }

  async function onSend(id: string) {
    if (!confirm('确认发送该推送任务？')) return;
    try {
      await updateItem<PushTask>('pushes', id, {status: 'sent', sent: 10000});
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败（后端可能未就绪）');
    }
  }

  return (
    <div>
      <PageHeader title="内容推送" desc="H6 按城市 / 标签精准推送（数据来自后端 API）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <Card
        title="推送任务"
        action={
          <button className="btn" onClick={() => setShowForm((v) => !v)}>
            + 新建推送
          </button>
        }
      >
        {showForm && (
          <div className="flex gap">
            <input
              className="input"
              placeholder="推送标题"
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
              <th>标题</th>
              <th>目标</th>
              <th>渠道</th>
              <th>已送达</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.target}</td>
                <td>{CHANNEL_TEXT[p.channel]}</td>
                <td>{p.sent.toLocaleString()}</td>
                <td>
                  <Badge text={STATUS_TEXT[p.status]} tone={STATUS_TONE[p.status]} />
                </td>
                <td>
                  {p.status !== 'sent' && (
                    <a className="link" onClick={() => onSend(p.id)}>
                      发送
                    </a>
                  )}
                  {p.status === 'sent' && <span className="muted">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
