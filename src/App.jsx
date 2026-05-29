import { useState } from 'react';
import './index.css';

import Demo0 from './demos/Demo0_MentalModel.jsx';
import Demo1 from './demos/Demo1_Problem.jsx';
import Demo2 from './demos/Demo2_WrongFix.jsx';
import Demo3 from './demos/Demo3_Solution.jsx';
import Demo4 from './demos/Demo4_Analytics.jsx';
import Demo5 from './demos/Demo5_Timer.jsx';
import Demo6 from './demos/Demo6_Keyboard.jsx';
import Demo7 from './demos/Demo7_LiveStream.jsx';
import Demo8 from './demos/Demo8_Polling.jsx';
import Demo9 from './demos/Demo9_UseRef.jsx';

const DEMOS = [
  { id: 0, label: '0 · Mental Model', component: Demo0 },
  { id: 1, label: '1 · The Problem',  component: Demo1 },
  { id: 2, label: '2 · Wrong Fix',    component: Demo2 },
  { id: 3, label: '3 · Solution',     component: Demo3 },
  { id: 4, label: '4 · Analytics',    component: Demo4 },
  { id: 5, label: '5 · Timer',        component: Demo5 },
  { id: 6, label: '6 · Keyboard',     component: Demo6 },
  { id: 7, label: '7 · Live Stream',  component: Demo7 },
  { id: 8, label: '8 · Polling',      component: Demo8 },
  { id: 9, label: '9 · useRef vs ⚡', component: Demo9 },
];

export default function App() {
  const [activeId, setActiveId] = useState(0);
  const ActiveDemo = DEMOS.find(d => d.id === activeId)?.component;

  return (
    <div className="app">
      <h1>useEffectEvent</h1>
      <p style={{ color: '#555', fontSize: '0.82rem' }}>
        React 19 · IT Friday #003 ·{' '}
        <a
          href="https://react.dev/reference/react/useEffectEvent"
          target="_blank"
          rel="noreferrer"
          style={{ color: '#61dafb55' }}
        >
          react.dev/reference/react/useEffectEvent
        </a>
      </p>

      <nav className="nav">
        {DEMOS.map(d => (
          <button
            key={d.id}
            className={activeId === d.id ? 'active' : ''}
            onClick={() => setActiveId(d.id)}
          >
            {d.label}
          </button>
        ))}
      </nav>

      {ActiveDemo && <ActiveDemo />}
    </div>
  );
}
