import React from 'react';
import {NavLink} from 'react-router-dom';

export function Sidebar() {
  const items = [
    {to: '/', label: '数据看板', icon: '📊'},
    {to: '/metro', label: '地铁数据', icon: '🚇'},
    {to: '/activities', label: '活动/任务', icon: '🎯'},
    {to: '/airdrops', label: '空投管理', icon: '🎁'},
    {to: '/users', label: '用户与风控', icon: '👥'},
    {to: '/push', label: '内容推送', icon: '📣'},
    {to: '/products', label: '商城商品', icon: '🛒'},
  ];
  return (
    <aside className="sidebar">
      <div className="brand">MetroChain<br /><span>运营后台</span></div>
      <nav>
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
            <span className="nav-icon">{it.icon}</span>
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export function PageHeader({title, desc}: {title: string; desc?: string}) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {desc && <p>{desc}</p>}
    </header>
  );
}

export function Stat({label, value, sub}: {label: string; value: string; sub?: string}) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function Card({title, children, action}: {title?: string; children: React.ReactNode; action?: React.ReactNode}) {
  return (
    <section className="card">
      {(title || action) && (
        <div className="card-head">
          <h3>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** 简易柱状图（避免引入图表库） */
export function BarChart({data, label, color = '#2F6BFF'}: {data: {date: string; value: number}[]; label: string; color?: string}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="bar-chart">
      {data.map((d) => (
        <div key={d.date} className="bar-col">
          <div className="bar-track">
            <div className="bar-fill" style={{height: `${(d.value / max) * 100}%`, background: color}} />
          </div>
          <div className="bar-date">{d.date.slice(3)}</div>
        </div>
      ))}
      <div className="bar-caption">{label}</div>
    </div>
  );
}

export function Badge({text, tone = 'info'}: {text: string; tone?: 'info' | 'success' | 'warn' | 'danger'}) {
  return <span className={`badge badge-${tone}`}>{text}</span>;
}

export function Button({
  children,
  onClick,
  disabled,
  type = 'button',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  return (
    <button type={type} className={`btn ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Input({
  value,
  onChange,
  placeholder,
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  style?: React.CSSProperties;
}) {
  return (
    <input
      className="input"
      value={value}
      placeholder={placeholder}
      style={style}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
