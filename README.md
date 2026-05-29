# useEffectEvent — Live Demo

Interactive demo app for the talk **"useEffectEvent — fire events from Effects"**  
presented at [IT Friday #003](https://itfriday.community/streams/003.html) · 29 May 2026.

Stream recording: [youtube.com/live/7wR_NxpsSFw](https://youtube.com/live/7wR_NxpsSFw)  
Official docs: [react.dev/reference/react/useEffectEvent](https://react.dev/reference/react/useEffectEvent)

---

## The Problem This Hook Solves

You have a `useEffect` that syncs with `roomId`. Inside the effect you also read `theme` to show a notification. Now you're stuck:

```jsx
useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => {
    showNotification('Connected!', theme); // reads theme
  });
  conn.connect();
  return () => conn.disconnect();
}, [roomId, theme]); // ← theme causes unwanted reconnects
```

| Option | Problem |
|--------|---------|
| Add `theme` to deps | Reconnects on every theme change — wrong |
| Remove `theme` from deps | Stale closure — reads old value |
| `useRef` workaround | Works, but verbose and linter still complains |

**`useEffectEvent` is the clean solution:** wrap non-reactive logic into an effect event — it always reads the latest value without becoming a reactive dependency.

```jsx
const onConnected = useEffectEvent(() => {
  showNotification('Connected!', theme); // always fresh
});

useEffect(() => {
  const conn = createConnection(roomId);
  conn.on('connected', () => onConnected());
  conn.connect();
  return () => conn.disconnect();
}, [roomId]); // ✅ only roomId — linter is happy
```

---

## Demos

| # | Name | What it shows |
|---|------|---------------|
| 0 | Mental Model | Events fire once per user intent; Effects sync automatically |
| 1 | The Problem | `theme` in deps → reconnect on every theme change |
| 2 | Wrong Fix | Remove `theme` from deps → stale closure; suppressed linter |
| 3 | Solution | `useEffectEvent` — room changes reconnect, theme changes don't |
| 4 | Analytics | `logVisit(url)` fires on navigation; cart size read but not reactive |
| 5 | Timer | Interval delay changes without restarting the timer |
| 6 | Keyboard | `keydown` listener reads latest state without re-binding |
| 7 | Live Stream | Real-time feed — viewer count is non-reactive inside the effect |
| 8 | Polling | Polling interval — config changes don't restart the loop |
| 9 | useRef vs ⚡ | Side-by-side: `useRef` workaround vs `useEffectEvent` |

---

## Run Locally

```bash
npm install
npm run dev      # → http://localhost:5173
```

Requires **React 19+** — `useEffectEvent` is imported directly from `'react'`.

---

## Tech Stack

- React 19 · Vite 6 · plain CSS (no framework)
- No TypeScript, no router, no external state library

---

## Rules of `useEffectEvent`

- Only **call** effect event handlers from inside a `useEffect`
- Never pass them as props or into other hooks
- They are not reactive — changes to values they read do not trigger re-renders or effect re-runs
