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

const STEPS = [1, 5, 10, 25];

// ❌ step in deps → interval restarts on every step change
function TimerBug({ step, addLog }) {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const [restarts, setRestarts] = useState(0);

  useEffect(() => {
    if (!running) return;
    addLog(`▶ interval started  [step = +${step}]`, '#60a5fa');
    const id = setInterval(() => {
      setCount(c => {
        const next = c + step;
        addLog(`  tick → ${next}`, '#fb923c');
        return next;
      });
    }, 700);
    return () => {
      clearInterval(id);
      addLog(`⏹ interval cleared`, '#f87171');
      setRestarts(r => r + 1);
    };
  }, [running, step]); // ← step causes restart

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0 4px' }}>
        <span style={{ fontSize: '0.72rem', color: '#555' }}>restarts: <span style={{ color: '#f87171' }}>{restarts}</span></span>
        <span style={{ fontSize: '2rem', fontWeight: 700, color: '#fb923c' }}>{count}</span>
      </div>
      <div className="btn-row" style={{ justifyContent: 'center' }}>
        <button className={`btn ${running ? 'primary' : ''}`} onClick={() => setRunning(r => !r)}>
          {running ? '⏸ Pause' : '▶ Start'}
        </button>
        <button className="btn" onClick={() => { setCount(0); setRestarts(0); }}>↺ Reset</button>
      </div>
    </div>
  );
}

// ✅ useEffectEvent reads step without being reactive
function TimerFixed({ step, addLog }) {
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);

  const onTick = useEffectEvent(() => {
    setCount(c => {
      const next = c + step;
      addLog(`  tick → ${next}  [step = +${step}]`, '#4ade80');
      return next;
    });
  });

  useEffect(() => {
    if (!running) return;
    addLog(`▶ interval started`, '#60a5fa');
    const id = setInterval(() => onTick(), 700);
    return () => {
      clearInterval(id);
      addLog(`⏹ interval cleared`, '#f87171');
    };
  }, [running]); // ✅ only running — step is not a dep

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0 4px' }}>
        <span style={{ fontSize: '0.72rem', color: '#555' }}>restarts: <span style={{ color: '#4ade80' }}>0</span></span>
        <span style={{ fontSize: '2rem', fontWeight: 700, color: '#4ade80' }}>{count}</span>
      </div>
      <div className="btn-row" style={{ justifyContent: 'center' }}>
        <button className={`btn ${running ? 'primary' : ''}`} onClick={() => setRunning(r => !r)}>
          {running ? '⏸ Pause' : '▶ Start'}
        </button>
        <button className="btn" onClick={() => setCount(0)}>↺ Reset</button>
      </div>
    </div>
  );
}

export default function Demo5() {
  const [step, setStep] = useState(1);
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
      <div className="tag">Demo 5</div>
      <h2>Interval: step change without restart</h2>
      <p className="subtitle">
        Counter ticks every 0.7s. Changing the step should update immediately — without restarting the interval.
      </p>

      <div className="controls">
        <div>
          <div className="label">Step per tick</div>
          <div className="btn-row">
            {STEPS.map(s => (
              <button key={s} className={`btn ${step === s ? 'primary' : ''}`} onClick={() => setStep(s)}>
                +{s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="two-col" style={{ marginTop: 14 }}>
        <div className="col-box bad">
          <div className="col-label bad">❌ step in deps</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`useEffect(() => {
  if (!running) return;
  const id = setInterval(() => {
    setCount(c => c + step);
  }, 700);
  return () => clearInterval(id);
}, [running, step]); // ← restart on step change`}</div>
          <TimerBug step={step} addLog={add1} />
          <div className="log-header">
            <span className="label">Interval log:</span>
            <button className="btn" onClick={clear1} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref1} style={{ maxHeight: 120 }}>
            {logs1.length === 0 && <span style={{ color: '#333' }}>— Start, then change step —</span>}
            {logs1.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="warning" style={{ marginTop: 6 }}>⚠️ Step change → interval cleared + restarted</p>
        </div>

        <div className="col-box good">
          <div className="col-label good">✅ useEffectEvent</div>
          <div className="code-block" style={{ fontSize: '0.65rem' }}>{`const onTick = useEffectEvent(() => {
  setCount(c => c + step); // always fresh
});
useEffect(() => {
  if (!running) return;
  const id = setInterval(() => onTick(), 700);
  return () => clearInterval(id);
}, [running]); // ✅ step not needed in deps`}</div>
          <TimerFixed step={step} addLog={add2} />
          <div className="log-header">
            <span className="label">Interval log:</span>
            <button className="btn" onClick={clear2} style={{ padding: '2px 8px', fontSize: '0.72rem' }}>Clear</button>
          </div>
          <div className="log-box" ref={ref2} style={{ maxHeight: 120 }}>
            {logs2.length === 0 && <span style={{ color: '#333' }}>— Start, then change step —</span>}
            {logs2.map(l => <div key={l.id} style={{ color: l.color }}>{l.time}  {l.text}</div>)}
          </div>
          <p className="success" style={{ marginTop: 6 }}>✅ Step changes instantly — interval keeps going</p>
        </div>
      </div>

      <p className="note">Try: start both timers → change step → left restarts (log shows ⏹+▶), right continues smoothly.</p>
    </div>
  );
}
