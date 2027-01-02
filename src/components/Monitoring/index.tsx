import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
export function Brand({ subtitle }: { subtitle?: string } = {}) {
  return (
    <Link to="/" className="brand no-underline hover:no-underline">
      <img
        width="34"
        height="34"
        src="/sentinel.svg"
        alt=""
        className="shrink-0 rounded-[9px]"
      />
      <span className="flex flex-col leading-tight">
        <span className="font-bold tracking-tight">API Sentinel</span>
        {subtitle && (
          <span className="text-[11px] font-medium text-[#505575] dark:text-[#9EA4C4]">
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
export function Badge({
  children,
  neutral = false,
}: {
  children: string;
  neutral?: boolean;
}) {
  const color = neutral
    ? 'gray'
    : ['Up', 'Resolved', 'Success'].includes(children)
      ? 'green'
      : ['Down', 'Investigating', 'Timeout', 'Failed'].includes(children)
        ? 'red'
        : ['Paused', 'Unavailable'].includes(children)
          ? 'gold'
          : ['Pending', 'Not configured'].includes(children)
            ? 'gray'
            : 'purple';
  return <span className={'tag ' + color}>{children}</span>;
}
export function Strip({
  state = 'Up',
  count = 60,
}: {
  state?: string;
  count?: number;
}) {
  return (
    <div
      className="strip"
      role="img"
      aria-label={
        state === 'Down' ? 'Last five checks failed' : state + ' checks'
      }
    >
      {Array.from({ length: count }, (_, i) => {
        const failed = state === 'Down' && i >= count - 5;
        return (
          <i
            key={i}
            style={{
              height:
                (failed
                  ? [84, 88, 100, 85, 100][i - count + 5]
                  : 34 + 11 * Math.sin(i * 4.73 + i * i) + 11) + '%',
              background: failed
                ? 'var(--red)'
                : state === 'Up' || state === 'Down'
                  ? '#39a581'
                  : '#c6ccd7',
            }}
          />
        );
      })}
    </div>
  );
}
export function Stats({
  items,
}: {
  items: [string, ReactNode, string?, string?][];
}) {
  return (
    <div className="panel metrics">
      {items.map(([label, value, color, short]) => (
        <div key={label} className={short === 'hide' ? 'wideOnly' : ''}>
          <span className="wideOnly">{label}</span>
          <span className="smallOnly">{short || label}</span>
          <strong style={{ color: color ? 'var(--' + color + ')' : undefined }}>
            {value}
          </strong>
        </div>
      ))}
    </div>
  );
}
export function Tabs({
  items,
  index,
  change,
}: {
  items: string[];
  index: number;
  change: (i: number) => void;
}) {
  return (
    <div className="segments">
      {items.map((v, i) => (
        <button
          type="button"
          key={v}
          aria-pressed={i === index}
          onClick={() => change(i)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
export function Add() {
  return (
    <Link className="btn primary" to="/monitors/new">
      Add monitor
    </Link>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="panel empty">
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function Missing({ kind = 'monitor' }: { kind?: string }) {
  return (
    <Empty
      title={'We couldn’t find that ' + kind}
      description="It may have been deleted."
    >
      <Link to={'/' + kind + 's'}>Back to {kind}s</Link>
    </Empty>
  );
}
export function Skeleton() {
  return (
    <div className="bones" aria-label="Loading" role="status">
      <i />
      <i />
      <i />
    </div>
  );
}
