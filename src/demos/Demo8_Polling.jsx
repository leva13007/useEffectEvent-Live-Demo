import { useState, useEffect, useRef } from 'react';
import { useEffectEvent } from 'react';

function useLogs() {
  const [logs, setLogs] = useState([]);
  const add = (text, color = '#aaa') => {
    const time = new Date().toLocaleTimeString('en', { hour12: false });
    setLogs(prev => [...prev.slice(-39), { id: Date.now() + Math.random(), text, color, time }]);
  };
  return { logs, add, clear: () => setLogs([]) };
}

const REPOS = ['react', 'next.js', 'nest.js'];
const FILTERS = ['all', 'mine', 'review'];

const FAKE_PRS = {
  'react':   [{ id: 1, title: 'Fix stale closure', author: 'you', type: 'review' }, { id: 2, title: 'Add useEffectEvent', author: 'gaearon', type: 'open' }, { id: 3, title: 'Update docs', author: 'rickhanlonii', type: 'review' }, { id: 4, title: 'Perf: bail-out', author: 'you', type: 'open' }],
  'next.js': [{ id: 5, title: 'App router: cache fix', author: 'you', type: 'review' }, { id: 6, title: 'RSC streaming', author: 'timneutkens', type: 'open' }, { id: 7, title: 'Image lazy load', author: 'you', type: 'open' }, { id: 8, title: 'Edge runtime fixes', author: 'ijjk', type: 'review' }],
  'nest.js': [{ id: 9, title: 'Guards interceptors', author: 'kamilmysliwiec', type: 'review' }, { id: 10, title: 'OpenAPI gen fix', author: 'you', type: 'open' }, { id: 11, title: 'WebSocket gateway', author: 'you', type: 'review' }, { id: 12, title: 'Microservices docs', author: 'm-kay', type: 'open' }],
};

function filterPRs(repo, filter) {
  const prs = FAKE_PRS[repo] ?? [];
  if (filter === 'mine')   return prs.filter(p => p.author === 'you');
  if (filter === 'review') return prs.filter(p => p.type === 'review');
  return prs;
}

// ❌ filter in deps → restarts polling interval on every filter change
function PollerBug({ repo, filter, addLog }) {
  useEffect(() => {
    addLog(`▶ polling ${repo}  [filter: ${filter}]`, '#60a5fa');
    const id = setInterval(() => {
      const prs = filterPRs(repo, filter);
      addLog(`📥 ${prs.length} PRs  [filter: ${filter}]`, '#fb923c');
    }, 2000);
    return () => {
      clearInterval(id);
      addLog(`⏹ stopped polling ${repo}`, '#f87171');
    };
  }, [repo, filter]); // ← filter restarts the timer

  return null;
}

// ✅ useEffectEvent reads filter without restarting the interval
function PollerFixed({ repo, filter, addLog }) {
  const onPoll = useEffectEvent(() => {
    const prs = filterPRs(repo, filter);
    addLog(`📥 ${prs.length} PRs  [filter: ${filter}]`, '#4ade80');
  });

  useEffect(() => {
    addLog(`▶ polling ${repo}`, '#60a5fa');
    onPoll(); // immediate first fetch
    const id = setInterval(() => onPoll(), 2000);
    return () => {
      clearInterval(id);
      addLog(`⏹ stopped polling ${repo}`, '#f87171');
    };
  }, [repo]); // ✅ only repo

  return null;
}

export default function Demo8() {
  const [repo, setRepo]     = useState('react');
  const [filter, setFilter] = useState('all');
  const { logs: logs1, add: add1, clear: clear1 } = useLogs();
  const { logs: logs2, add: add2, clear: clear2 } = useLogs();
  const ref1 = useRef(null);
  const ref2 = useRef(null);

  useEffect(() => {
    if (ref1.current) ref1.current.scrollTop = ref1.current.scrollHeight;
  }, [logs1]);
  useEffect(() => {
    if (ref2.current) ref2.current.scrollTop = ref2.current.scrollHeight;
  }, [logs2]);

  return (
    <div className="demo-card">
      <div className="tag">Demo 8</div>
      <h2>PR Polling: filter change without interval reset</h2>
      <p className="subtitle">
        Polls for PRs every 2s. Switching the filter should update the results — without restarting the timer.
      </p>

      <div className="controls">
        <div>
          <div className="label">Repository</div>
          <div className="btn-row">
            {REPOS.map(r => (
              <button key={r} className={`btn ${repo === r ? 'primary' : ''}`} onClick={() => setRepo(r)}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="label">Filter</div>
          <div className="btn-row">
            {FILTERS.map(f => (
              <button key={f} className={`btn ${filter === f ? 'primary' : ''}`} onClick={() => setFilter(f)}>
                {f === 'all' ? 'All PRs' : f === 'mine' ? 'Mine' : 'Needs review'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <PollerBug   repo={repo} filter={filter} addLog={add1} />
      <PollerFixed repo={repo} filter={filter} addLog={add2} />

      <div className="two-col" style={{ marginTop: 14 }}>
        <div className="col-box bad">
          <div className="col-label bad">❌ filter in deps</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`useEffect(() => {
  const id = setInterval(() => {
    const prs = fetchPRs(repo, filter);
    setPRs(prs);
  }, 2000);
  return () => clearInterval(id);
}, [repo, filter]); // ← filter resets timer`}</div>
          <div className="log-header">
            <span className="label">Poll log:</span>
            <button className="btn" onClick={clear1} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref1} style={{ maxHeight: 140 }}>
            {logs1.length === 0 && <span style={{ color: '#333' }}>— Wait for polls, then switch filter —</span>}
            {logs1.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="warning" style={{ marginTop: 6 }}>⚠️ Filter change → ⏹ stop + ▶ restart + immediate extra poll</p>
        </div>

        <div className="col-box good">
          <div className="col-label good">✅ useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`const onPoll = useEffectEvent(() => {
  const prs = fetchPRs(repo, filter); // fresh
  setPRs(prs);
});
useEffect(() => {
  onPoll(); // first fetch immediately
  const id = setInterval(onPoll, 2000);
  return () => clearInterval(id);
}, [repo]); // ✅ stable interval`}</div>
          <div className="log-header">
            <span className="label">Poll log:</span>
            <button className="btn" onClick={clear2} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref2} style={{ maxHeight: 140 }}>
            {logs2.length === 0 && <span style={{ color: '#333' }}>— Wait for polls, then switch filter —</span>}
            {logs2.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="success" style={{ marginTop: 6 }}>✅ Filter reads fresh on next poll — interval unchanged</p>
        </div>
      </div>

      <p className="note">Try: watch both poll every 2s → switch filter → left resets timer (extra poll appears), right waits for next scheduled poll.</p>
    </div>
  );
}
