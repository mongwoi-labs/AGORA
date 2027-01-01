import { useState, useEffect } from 'react';
import { ArrowUpRight, ChartNoAxesColumn, UserRound, Plus, Undo2 } from 'lucide-react';
import { Dialog } from '../../design-system/Dialog';
import { limit, localAgent, summarize, percent, type Stats, type Run, type Group } from './usage';
import type { Slot } from './model';
import './usage.css';

type Info = { runs: Run[]; team: Slot[] };
function useReport({ runs, team }: Info, days: number, group: Group) {
  const [clock, tick] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => tick(Date.now());
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return summarize(runs, team, days, group, Math.max(clock, runs.at(-1)?.at ?? 0));
}
function Ring({ report }: { report: Stats }) {
  const { total, groups } = report;
  const segments = groups
    .filter((g) => g.count)
    .map((g, i, list) => {
      const start = list.slice(0, i).reduce((t, r) => t + r.share, 0);
      return (
        <circle
          key={g.key}
          cx="50"
          cy="50"
          r="41"
          fill="none"
          stroke={g.color}
          strokeWidth="10"
          pathLength="100"
          strokeDasharray={g.share * 100 + ' ' + (100 - g.share * 100)}
          strokeDashoffset={-start * 100}
          transform="rotate(-90 50 50)"
        />
      );
    });
  return (
    <span className="usage-ring" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="41"
          fill="none"
          stroke="currentColor"
          opacity="0.12"
          strokeWidth="10"
        />
        {segments}
      </svg>
      <strong>{total}</strong>
      <span>{total === 1 ? 'run' : 'runs'}</span>
    </span>
  );
}
export function UsageSummary(props: Info & { open: () => void }) {
  const stats = useReport(props, 7, 'Agent');
  const active = stats.groups.filter((g) => g.count > 0);
  return (
    <button
      className="usage-summary"
      aria-label={[
        'Agent usage 7 days',
        stats.total
          ? active
              .slice(0, 3)
              .map((g) => g.label + ' ' + percent(g.share))
              .join(' ')
          : 'Local runs count automatically. Use Log run for external work.',
        stats.total + (stats.total === 1 ? ' run' : ' runs'),
      ].join(' ')}
      onClick={props.open}
    >
      <Ring report={stats} />
      <span className="usage-preview">
        <span className="usage-caption">
          Agent usage <small>7 days</small>
        </span>
        {stats.total ? (
          active.slice(0, 3).map((r) => (
            <span key={r.key} className="usage-mini">
              <i style={{ background: r.color }} />
              <span>{r.label}</span>
              <b>{percent(r.share)}</b>
            </span>
          ))
        ) : (
          <small>Local runs count automatically. Use Log run for external work.</small>
        )}
      </span>
      <ArrowUpRight aria-hidden size={17} />
    </button>
  );
}
export function RunActions({
  agent,
  count,
  account,
  log,
}: {
  agent: Slot;
  count: number;
  account: () => void;
  log: () => void;
}) {
  const local = localAgent(agent);
  return (
    <div className="run-actions">
      {local ? (
        <small>On device</small>
      ) : (
        <button
          aria-label={(agent.account || 'Label account') + ' · Account label for ' + agent.role}
          onClick={account}
        >
          <UserRound size={14} />
          <span>{agent.account || 'Label account'}</span>
        </button>
      )}
      <span className="run-count">
        {count} {count === 1 ? 'run' : 'runs'}
      </span>
      {!local && (
        <button
          className="log-run"
          aria-label={'Log run for ' + agent.role}
          title="Count one completed external task"
          onClick={log}
        >
          <Plus size={15} />
          Log run
        </button>
      )}
    </div>
  );
}
export function AccountDialog({
  agent,
  save,
  close,
}: {
  agent: Slot;
  save: (name: string) => void;
  close: () => void;
}) {
  const [label, edit] = useState(agent.account ?? '');
  return (
    <Dialog title="Account label" onClose={close}>
      <form
        className="kit"
        onSubmit={(e) => {
          e.preventDefault();
          save(label.trim());
        }}
      >
        <label>
          Nickname for {agent.role || 'this agent'}
          <input
            autoComplete="off"
            maxLength={32}
            value={label}
            placeholder="Work or Personal"
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <p>
          Use a nickname only. Never enter a password or key. This label groups future runs on this
          device. It does not sign you in or switch accounts.
        </p>
        <button className="primary" type="submit">
          Save label
        </button>
      </form>
    </Dialog>
  );
}
export function UsageDialog(
  props: Info & { remove: (id: string) => void; close: () => void; clear: () => void },
) {
  const [days, range] = useState(7);
  const [group, by] = useState<Group>('Agent');
  const stats = useReport(props, days, group);
  const max = Math.max(1, ...stats.daily.map((e) => e.count));
  return (
    <Dialog title="Agent usage" onClose={props.close}>
      <div className="usage-details">
        <div className="usage-filters">
          <select
            aria-label="Usage period"
            value={days}
            onChange={(e) => range(Number(e.target.value))}
          >
            <option value="1">Today</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="0">All saved runs</option>
          </select>
          <select
            aria-label="Group usage by"
            value={group}
            onChange={(e) => by(e.target.value as Group)}
          >
            <option value="Agent">By agent</option>
            <option value="Service">By service</option>
            <option value="Account">By account label</option>
          </select>
        </div>
        <div className="usage-total">
          <Ring report={stats} />
          <div>
            <strong>
              {stats.total} {stats.total === 1 ? 'completed run' : 'completed runs'}
            </strong>
            <small>
              {stats.local} automatic · {stats.manual} logged manually
            </small>
            <p>
              Percentages show each share of this project’s runs. Provider quotas, tokens and costs
              are unavailable.
            </p>
          </div>
        </div>
        {stats.total === 0 && (
          <p role="status">
            No runs in this period. Complete a local task or choose Log run on an agent card after
            using an external service.
          </p>
        )}
        {stats.groups.length > 0 && (
          <ul className="usage-list">
            {stats.groups.map((row) => (
              <li key={row.key}>
                <div>
                  <span>
                    {row.label} {row.detail && <small> · {row.detail}</small>}
                  </span>
                  <strong>
                    {row.count} · {percent(row.share)}
                  </strong>
                </div>
                <div className="usage-track">
                  <i style={{ width: row.share * 100 + '%', background: row.color }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {stats.daily.length > 0 && stats.total > 0 && (
          <section className="usage-history">
            <strong>Daily runs</strong>
            <ol>
              {stats.daily.map((d) => {
                const date = new Date(d.start);
                const formatted = date.toLocaleDateString(undefined, {
                  day: 'numeric',
                  month: 'short',
                });
                return (
                  <li
                    key={d.start}
                    title={formatted + ' · ' + d.count}
                    aria-label={formatted + ' · ' + d.count + ' runs'}
                  >
                    {days === 7 && <b>{d.count}</b>}
                    <span style={{ height: (d.count / max) * 58 }} />
                    {days === 7 && (
                      <small>{date.toLocaleDateString(undefined, { weekday: 'short' })}</small>
                    )}
                  </li>
                );
              })}
            </ol>
            {days === 30 && <small>Last 30 days · peak {max} runs</small>}
          </section>
        )}
        {stats.total > 0 && (
          <details className="usage-recent" open>
            <summary>Latest runs</summary>
            {stats.events
              .slice(-5)
              .reverse()
              .map((e) => (
                <div key={e.id}>
                  <span>
                    {e.role} · {e.service}
                    {e.account ? ' · ' + e.account : ''}
                    <small>
                      {new Date(e.at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}{' '}
                      · {e.kind === 'local' ? 'On device' : 'Manual'}
                    </small>
                  </span>
                  {e.kind === 'manual' && (
                    <button
                      aria-label={'Undo run for ' + e.role}
                      onClick={() => props.remove(e.id)}
                    >
                      <Undo2 size={15} />
                      Undo
                    </button>
                  )}
                </div>
              ))}
          </details>
        )}
        <small>
          <ChartNoAxesColumn aria-hidden size={16} /> The latest {limit.toLocaleString()} runs stay
          on this device. Board exports exclude usage and account labels.
        </small>
        {props.runs.length > 0 && (
          <button
            className="usage-clear"
            onClick={() => {
              if (
                confirm(
                  'Clear all saved usage for this project? Tasks, accounts and results will stay.',
                )
              )
                props.clear();
            }}
          >
            Clear project usage
          </button>
        )}
      </div>
    </Dialog>
  );
}
