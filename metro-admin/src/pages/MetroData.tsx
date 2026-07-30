import {LINES, STATIONS} from '@/data/mock';
import {Badge, Card, PageHeader} from '@/components/ui';

export function MetroData() {
  return (
    <div>
      <PageHeader title="地铁数据管理" desc="H1 线路、站点、地理围栏的增删改查" />
      <div className="grid-2">
        <Card title="线路" action={<button className="btn">+ 新增线路</button>}>
          <table className="table">
            <thead>
              <tr><th>线路</th><th>站点数</th><th>状态</th><th>操作</th></tr>
            </thead>
            <tbody>
              {LINES.map((l) => (
                <tr key={l.id}>
                  <td><span className="line-dot" style={{background: l.color}} /> {l.name}</td>
                  <td>{l.stationCount}</td>
                  <td><Badge text={l.status === 'online' ? '运营中' : '停运'} tone={l.status === 'online' ? 'success' : 'warn'} /></td>
                  <td><a className="link">编辑</a>{' / '}<a className="link">删除</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="站点与围栏" action={<button className="btn">+ 新增站点</button>}>
          <table className="table">
            <thead>
              <tr><th>站点</th><th>所属线路</th><th>围栏半径</th><th>换乘</th></tr>
            </thead>
            <tbody>
              {STATIONS.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.lineNames.join('、')}</td>
                  <td>{s.geofenceRadius} m</td>
                  <td>{s.isTransfer ? <Badge text="换乘站" tone="info" /> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
