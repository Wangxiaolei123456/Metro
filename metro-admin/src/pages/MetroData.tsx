import {useEffect, useState} from 'react';
import {
  createLine,
  createStation,
  deleteLine,
  deleteStation,
  fetchLines,
  fetchStations,
  updateLine,
  updateStation,
} from '@/services/metroService';
import type {AdminLine, AdminStation} from '@/types';
import {Badge, Button, Card, Input, PageHeader} from '@/components/ui';

type LineDraft = {id?: string; name: string; color: string; status: 'online' | 'offline'};
type StationDraft = {
  id?: string;
  name: string;
  latitude: string;
  longitude: string;
  geofenceRadius: string;
  firstUp: string;
  firstDown: string;
  lastUp: string;
  lastDown: string;
  exitsRaw: string;
};

const emptyLine: LineDraft = {name: '', color: '#1E88E5', status: 'online'};
const emptyStation: StationDraft = {
  name: '',
  latitude: '',
  longitude: '',
  geofenceRadius: '120',
  firstUp: '',
  firstDown: '',
  lastUp: '',
  lastDown: '',
  exitsRaw: '',
};

const CITIES: {id: string; name: string}[] = [
  {id: 'demo', name: '上海'},
  {id: 'hk', name: '香港'},
  {id: 'th', name: '曼谷'},
  {id: 'sg', name: '新加坡'},
];

/** 把多行文本解析为出入口列表：
 *  - 每行一条，格式：编号-名称（也可 编号:名称）
 *  - 若没有编号，自动用 e1/e2...
 */
function parseExits(raw: string): {id: string; name: string}[] {
  return raw
    .split(/\n|;/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [id, ...rest] = line.split(/[-:]/);
      const trimmedId = (id || '').trim();
      const name = rest.join('-').trim() || trimmedId;
      return {id: trimmedId || `e${i + 1}`, name};
    });
}

export function MetroData() {
  const [cityId, setCityId] = useState('demo');
  const [lines, setLines] = useState<AdminLine[]>([]);
  const [stations, setStations] = useState<AdminStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lineDraft, setLineDraft] = useState<LineDraft | null>(null);
  const [stationDraft, setStationDraft] = useState<StationDraft | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [l, s] = await Promise.all([fetchLines(cityId), fetchStations(cityId)]);
      setLines(l);
      setStations(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [cityId]);

  async function onDeleteLine(id: string) {
    if (!confirm('确认删除该线路？')) return;
    try {
      await deleteLine(id);
      setLines((prev) => prev.filter((l) => l.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败（后端可能未就绪）');
    }
  }

  async function onDeleteStation(id: string) {
    if (!confirm('确认删除该站点？')) return;
    try {
      await deleteStation(id);
      setStations((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败（后端可能未就绪）');
    }
  }

  async function saveLine() {
    if (!lineDraft || !lineDraft.name.trim()) {
      setError('线路名称必填');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (lineDraft.id) {
        await updateLine(lineDraft.id, {name: lineDraft.name, color: lineDraft.color, status: lineDraft.status});
      } else {
        await createLine({cityId, name: lineDraft.name, color: lineDraft.color, status: lineDraft.status});
      }
      setLineDraft(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  async function saveStation() {
    if (!stationDraft || !stationDraft.name.trim() || !stationDraft.latitude || !stationDraft.longitude) {
      setError('站点名称、经纬度必填');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const exits = parseExits(stationDraft.exitsRaw);
      const payload = {
        cityId,
        name: stationDraft.name,
        nameEn: stationDraft.name,
        latitude: Number(stationDraft.latitude),
        longitude: Number(stationDraft.longitude),
        geofenceRadius: Number(stationDraft.geofenceRadius) || 120,
        lineIds: [] as string[],
        isTransfer: false,
        firstTrain: {
          up: stationDraft.firstUp || undefined,
          down: stationDraft.firstDown || undefined,
        },
        lastTrain: {
          up: stationDraft.lastUp || undefined,
          down: stationDraft.lastDown || undefined,
        },
        exits: exits.length ? exits : undefined,
      };
      if (stationDraft.id) {
        await updateStation(stationDraft.id, payload);
      } else {
        await createStation(payload);
      }
      setStationDraft(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  const cityName = CITIES.find((c) => c.id === cityId)?.name ?? cityId;

  return (
    <div>
      <PageHeader
        title={`地铁数据管理 · ${cityName}`}
        desc="H1 线路、站点、地理围栏的增删改查（数据来自后端 API，按城市隔离）"
      />

      <div className="tabs" style={{marginBottom: 16}}>
        {CITIES.map((c) => (
          <button
            key={c.id}
            className={`tab ${c.id === cityId ? 'tab-active' : ''}`}
            onClick={() => {
              setLineDraft(null);
              setStationDraft(null);
              setCityId(c.id);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading && <p className="muted">加载中…</p>}
      {error && <div className="alert">{error}</div>}

      <div className="grid-2">
        <Card
          title="线路"
          action={
            <Button onClick={() => setLineDraft(lineDraft ? null : {...emptyLine})}>
              {lineDraft ? '收起' : '+ 新增线路'}
            </Button>
          }
        >
          {lineDraft && (
            <div className="form-row">
              <Input
                placeholder="线路名称（如 4号线）"
                value={lineDraft.name}
                onChange={(v) => setLineDraft({...lineDraft, name: v})}
              />
              <Input
                placeholder="颜色 #RRGGBB"
                value={lineDraft.color}
                onChange={(v) => setLineDraft({...lineDraft, color: v})}
                style={{width: 120}}
              />
              <select
                value={lineDraft.status}
                onChange={(e) => setLineDraft({...lineDraft, status: e.target.value as 'online' | 'offline'})}
                className="input"
              >
                <option value="online">运营中</option>
                <option value="offline">停运</option>
              </select>
              <Button onClick={saveLine} disabled={saving}>
                {saving ? '保存中' : lineDraft.id ? '更新' : '创建'}
              </Button>
            </div>
          )}
          <table className="table">
            <thead>
              <tr>
                <th>线路</th>
                <th>站点数</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>
                    <span className="line-dot" style={{background: l.color}} /> {l.name}
                  </td>
                  <td>{l.stationCount}</td>
                  <td>
                    <Badge
                      text={l.status === 'online' ? '运营中' : '停运'}
                      tone={l.status === 'online' ? 'success' : 'warn'}
                    />
                  </td>
                  <td>
                    <a
                      className="link"
                      onClick={() =>
                        setLineDraft({id: l.id, name: l.name, color: l.color, status: l.status})
                      }
                    >
                      编辑
                    </a>
                    {' / '}
                    <a className="link" onClick={() => onDeleteLine(l.id)}>
                      删除
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card
          title="站点与围栏"
          action={
            <Button onClick={() => setStationDraft(stationDraft ? null : {...emptyStation})}>
              {stationDraft ? '收起' : '+ 新增站点'}
            </Button>
          }
        >
          {stationDraft && (
            <div className="form-stack">
              <div className="form-row">
                <Input
                  placeholder="站点名称"
                  value={stationDraft.name}
                  onChange={(v) => setStationDraft({...stationDraft, name: v})}
                />
                <Input
                  placeholder="纬度"
                  value={stationDraft.latitude}
                  onChange={(v) => setStationDraft({...stationDraft, latitude: v})}
                  style={{width: 110}}
                />
                <Input
                  placeholder="经度"
                  value={stationDraft.longitude}
                  onChange={(v) => setStationDraft({...stationDraft, longitude: v})}
                  style={{width: 110}}
                />
                <Input
                  placeholder="围栏半径"
                  value={stationDraft.geofenceRadius}
                  onChange={(v) => setStationDraft({...stationDraft, geofenceRadius: v})}
                  style={{width: 110}}
                />
              </div>
              <div className="form-row">
                <Input
                  placeholder="首班上行 HH:mm"
                  value={stationDraft.firstUp}
                  onChange={(v) => setStationDraft({...stationDraft, firstUp: v})}
                  style={{width: 150}}
                />
                <Input
                  placeholder="首班下行 HH:mm"
                  value={stationDraft.firstDown}
                  onChange={(v) => setStationDraft({...stationDraft, firstDown: v})}
                  style={{width: 150}}
                />
                <Input
                  placeholder="末班上行 HH:mm"
                  value={stationDraft.lastUp}
                  onChange={(v) => setStationDraft({...stationDraft, lastUp: v})}
                  style={{width: 150}}
                />
                <Input
                  placeholder="末班下行 HH:mm"
                  value={stationDraft.lastDown}
                  onChange={(v) => setStationDraft({...stationDraft, lastDown: v})}
                  style={{width: 150}}
                />
              </div>
              <textarea
                className="input"
                placeholder={'出入口（每行一条，格式：编号-名称，如 1号口-南京东路）'}
                value={stationDraft.exitsRaw}
                onChange={(e) => setStationDraft({...stationDraft, exitsRaw: e.target.value})}
                rows={3}
                style={{width: '100%', resize: 'vertical'}}
              />
              <div className="form-row">
                <Button onClick={saveStation} disabled={saving}>
                  {saving ? '保存中' : stationDraft.id ? '更新' : '创建'}
                </Button>
              </div>
            </div>
          )}
          <table className="table">
            <thead>
              <tr>
                <th>站点</th>
                <th>所属线路</th>
                <th>首末班车</th>
                <th>出入口</th>
                <th>围栏半径</th>
                <th>换乘</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.lineNames.join('、')}</td>
                  <td>
                    {s.firstTrain || s.lastTrain ? (
                      <div className="tt-cell">
                        <div>
                          <span className="tt-label">首</span>
                          {s.firstTrain?.up ?? '—'} ↑ / {s.firstTrain?.down ?? '—'} ↓
                        </div>
                        <div>
                          <span className="tt-label">末</span>
                          {s.lastTrain?.up ?? '—'} ↑ / {s.lastTrain?.down ?? '—'} ↓
                        </div>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {s.exits && s.exits.length ? (
                      <details className="exits-details">
                        <summary>{s.exits.length} 个</summary>
                        <ul className="exits-list">
                          {s.exits.map((e) => (
                            <li key={e.id}>
                              <b>{e.id}</b> {e.name}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{s.geofenceRadius} m</td>
                  <td>{s.isTransfer ? <Badge text="换乘站" tone="info" /> : '—'}</td>
                  <td>
                    <a
                      className="link"
                      onClick={() =>
                        setStationDraft({
                          id: s.id,
                          name: s.name,
                          latitude: String(s.latitude),
                          longitude: String(s.longitude),
                          geofenceRadius: String(s.geofenceRadius),
                          firstUp: s.firstTrain?.up ?? '',
                          firstDown: s.firstTrain?.down ?? '',
                          lastUp: s.lastTrain?.up ?? '',
                          lastDown: s.lastTrain?.down ?? '',
                          exitsRaw: (s.exits ?? [])
                            .map((e) => `${e.id}-${e.name}`)
                            .join('\n'),
                        })
                      }
                    >
                      编辑
                    </a>
                    {' / '}
                    <a className="link" onClick={() => onDeleteStation(s.id)}>
                      删除
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {!loading && !error && lines.length === 0 && stations.length === 0 && (
        <p className="muted">「{cityName}」暂无数据，可点击上方按钮新增，或确认后端 API 已配置（VITE_API_BASE）。</p>
      )}
    </div>
  );
}
