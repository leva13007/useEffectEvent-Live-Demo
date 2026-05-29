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

const MODES = ['normal', 'insert', 'visual'];
const MODE_COLORS = { normal: '#61dafb', insert: '#4ade80', visual: '#a78bfa' };

// ❌ mode in deps → re-attaches listener on every mode switch
function KeyListenerBug({ mode, isActive, addLog }) {
  useEffect(() => {
    if (!isActive) return;
    addLog(`🔌 listener attached  [mode: ${mode}]`, '#60a5fa');
    const handler = (e) => {
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return;
      addLog(`⌨  "${e.key}"  [mode: ${mode}]`, MODE_COLORS[mode]);
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      addLog(`🔌 listener removed`, '#f87171');
    };
  }, [isActive, mode]); // ← mode causes unnecessary re-attach

  return null;
}

// ✅ useEffectEvent reads mode without re-attaching listener
function KeyListenerFixed({ mode, isActive, addLog }) {
  const onKey = useEffectEvent((key) => {
    addLog(`⌨  "${key}"  [mode: ${mode}]`, MODE_COLORS[mode]);
  });

  useEffect(() => {
    if (!isActive) return;
    addLog(`🔌 listener attached`, '#60a5fa');
    const handler = (e) => {
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return;
      onKey(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      addLog(`🔌 listener removed`, '#f87171');
    };
  }, [isActive]); // ✅ only isActive

  return null;
}

export default function Demo6() {
  const [mode, setMode] = useState('normal');
  const [isActive, setIsActive] = useState(false);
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
      <div className="tag">Demo 6</div>
      <h2>Keyboard Listener: mode switch without re-attach</h2>
      <p className="subtitle">
        Global <code>keydown</code> listener logs each key with the current mode — switching mode shouldn't remove and re-add the listener.
      </p>

      <div className="controls">
        <div>
          <div className="label">Listener</div>
          <button
            className={`btn ${isActive ? 'primary' : ''}`}
            style={isActive ? { borderColor: '#4ade8066', color: '#4ade80' } : {}}
            onClick={() => setIsActive(a => !a)}
          >
            {isActive ? '🔴 Stop' : '🟢 Start listening'}
          </button>
        </div>
        <div>
          <div className="label">Mode</div>
          <div className="btn-row">
            {MODES.map(m => (
              <button
                key={m}
                className={`btn ${mode === m ? 'primary' : ''}`}
                style={mode === m ? { borderColor: MODE_COLORS[m] + '66', color: MODE_COLORS[m] } : {}}
                onClick={() => setMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isActive && (
        <div style={{ textAlign: 'center', padding: '6px', background: '#0a0a0a', border: '1px dashed #333', borderRadius: 6, margin: '8px 0', fontSize: '0.78rem', color: '#444' }}>
          Press any key...
        </div>
      )}

      <KeyListenerBug   mode={mode} isActive={isActive} addLog={add1} />
      <KeyListenerFixed mode={mode} isActive={isActive} addLog={add2} />

      <div className="two-col" style={{ marginTop: 14 }}>
        <div className="col-box bad">
          <div className="col-label bad">❌ mode in deps</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`useEffect(() => {
  if (!isActive) return;
  const handler = (e) => {
    log(e.key, mode); // captures mode
  };
  window.addEventListener('keydown', handler);
  return () => removeEventListener(handler);
}, [isActive, mode]); // ← re-attach on switch`}</div>
          <div className="log-header">
            <span className="label">Log:</span>
            <button className="btn" onClick={clear1} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref1} style={{ maxHeight: 130 }}>
            {logs1.length === 0 && <span style={{ color: '#333' }}>— Start listening, switch mode, press keys —</span>}
            {logs1.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="warning" style={{ marginTop: 6 }}>⚠️ Mode switch → 🔌 removed + 🔌 attached</p>
        </div>

        <div className="col-box good">
          <div className="col-label good">✅ useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`const onKey = useEffectEvent((key) => {
  log(key, mode); // always fresh
});
useEffect(() => {
  if (!isActive) return;
  const handler = (e) => onKey(e.key);
  window.addEventListener('keydown', handler);
  return () => removeEventListener(handler);
}, [isActive]); // ✅ stable listener`}</div>
          <div className="log-header">
            <span className="label">Log:</span>
            <button className="btn" onClick={clear2} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref2} style={{ maxHeight: 130 }}>
            {logs2.length === 0 && <span style={{ color: '#333' }}>— Start listening, switch mode, press keys —</span>}
            {logs2.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="success" style={{ marginTop: 6 }}>✅ Mode reads fresh — listener stays stable</p>
        </div>
      </div>

      <p className="note">Try: start listening → press keys → switch mode → press again. Left re-attaches on every mode change.</p>
    </div>
  );
}
