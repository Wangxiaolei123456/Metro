import {useEffect, useState} from 'react';
import {fetchProducts, createProduct, updateProduct, deleteProduct} from '@/services/productService';
import type {AdminProduct, PayMethod} from '@/types';
import {Badge, Card, PageHeader, Button} from '@/components/ui';

const CITIES = [
  {id: '', label: '全部城市'},
  {id: 'demo', label: '演示城'},
  {id: 'hk', label: '香港'},
  {id: 'th', label: '曼谷'},
  {id: 'sg', label: '新加坡'},
];

function emptyProduct(): AdminProduct {
  return {
    id: `p_${Date.now()}`,
    title: '',
    titleEn: '',
    description: '',
    imageUrl: '',
    pricePoints: 0,
    priceUsd: 0,
    payMethods: ['points', 'usd'],
    cityId: '',
    stock: 0,
    status: 'online',
  };
}

export function Products() {
  const [data, setData] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchProducts());
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(emptyProduct());
    setShowForm(true);
  }
  function openEdit(p: AdminProduct) {
    setEditing({...p});
    setShowForm(true);
  }

  async function onSave() {
    if (!editing) return;
    try {
      if (data.some((d) => d.id === editing.id)) {
        await updateProduct(editing.id, editing);
      } else {
        await createProduct(editing);
      }
      setShowForm(false);
      setEditing(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败（后端可能未就绪）');
    }
  }

  async function onDelete(id: string) {
    if (!confirm('确认删除该商品？')) return;
    try {
      await deleteProduct(id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败');
    }
  }

  function togglePay(method: PayMethod) {
    if (!editing) return;
    const set = new Set(editing.payMethods);
    set.has(method) ? set.delete(method) : set.add(method);
    setEditing({...editing, payMethods: Array.from(set) as PayMethod[]});
  }

  return (
    <div>
      <PageHeader title="商城商品" desc="H7 商品配置（MetroApp 商城直接消费，支持积分价 / 美元价与支付方式）" />
      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <Card
        title="商品列表"
        action={<Button onClick={openCreate}>+ 新增商品</Button>}
      >
        <table className="table">
          <thead>
            <tr>
              <th>商品</th>
              <th>积分价</th>
              <th>美元价</th>
              <th>支付方式</th>
              <th>城市</th>
              <th>库存</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex gap" style={{alignItems: 'center'}}>
                    {p.imageUrl ? <img src={p.imageUrl} alt="" style={{width: 36, height: 36, borderRadius: 6}} /> : null}
                    <div>
                      <div>{p.title}</div>
                      <div className="muted" style={{fontSize: 12}}>{p.titleEn}</div>
                    </div>
                  </div>
                </td>
                <td>{p.pricePoints}</td>
                <td>${Number(p.priceUsd).toFixed(2)}</td>
                <td>
                  {p.payMethods.map((m) => (
                    <Badge key={m} text={m === 'points' ? '积分' : 'USD'} tone={m === 'points' ? 'success' : 'info'} />
                  ))}
                </td>
                <td>{CITIES.find((c) => c.id === (p.cityId ?? ''))?.label ?? '全部城市'}</td>
                <td>{p.stock === 0 ? '不限' : p.stock}</td>
                <td>
                  <Badge text={p.status === 'online' ? '上架' : '下架'} tone={p.status === 'online' ? 'success' : 'warn'} />
                </td>
                <td>
                  <a className="link" onClick={() => openEdit(p)}>编辑</a> /{' '}
                  <a className="link" onClick={() => onDelete(p.id)}>删除</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {showForm && editing && (
        <Card title={data.some((d) => d.id === editing.id) ? '编辑商品' : '新增商品'}>
          <div className="form-grid">
            <label>商品ID<input className="input" value={editing.id} disabled /></label>
            <label>商品名称<input className="input" value={editing.title} onChange={(e) => setEditing({...editing, title: e.target.value})} placeholder="必填" /></label>
            <label>英文名<input className="input" value={editing.titleEn ?? ''} onChange={(e) => setEditing({...editing, titleEn: e.target.value})} /></label>
            <label>描述<textarea className="input" value={editing.description ?? ''} onChange={(e) => setEditing({...editing, description: e.target.value})} /></label>
            <label>图片URL<input className="input" value={editing.imageUrl ?? ''} onChange={(e) => setEditing({...editing, imageUrl: e.target.value})} /></label>
            <label>积分价<input className="input" type="number" value={editing.pricePoints} onChange={(e) => setEditing({...editing, pricePoints: Number(e.target.value) || 0})} /></label>
            <label>美元价 (USD)<input className="input" type="number" step="0.01" value={editing.priceUsd} onChange={(e) => setEditing({...editing, priceUsd: Number(e.target.value) || 0})} /></label>
            <label>关联城市
              <select className="input" value={editing.cityId ?? ''} onChange={(e) => setEditing({...editing, cityId: e.target.value || null})}>
                {CITIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <label>库存<input className="input" type="number" value={editing.stock} onChange={(e) => setEditing({...editing, stock: Number(e.target.value) || 0})} placeholder="0=不限" /></label>
            <label>状态
              <select className="input" value={editing.status} onChange={(e) => setEditing({...editing, status: e.target.value as 'online' | 'offline'})}>
                <option value="online">上架</option>
                <option value="offline">下架</option>
              </select>
            </label>
            <div className="field-row">
              <span>支付方式：</span>
              <label className="checkbox"><input type="checkbox" checked={editing.payMethods.includes('points')} onChange={() => togglePay('points')} /> 积分</label>
              <label className="checkbox"><input type="checkbox" checked={editing.payMethods.includes('usd')} onChange={() => togglePay('usd')} /> USD（预留 UptickPay）</label>
            </div>
          </div>
          <div className="flex gap" style={{marginTop: 12}}>
            <Button onClick={onSave}>保存</Button>
            <Button className="btn-ghost" onClick={() => {setShowForm(false); setEditing(null);}}>取消</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
