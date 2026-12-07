import React from "react";

export function Ring({ value, size = 150, stroke = 14, tone = "ok", label }) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(100, value)) / 100);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={`ring ${tone}`} role="img" aria-label={`${label || "Score"} ${value}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" strokeWidth={stroke} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeWidth={stroke} fill="none" strokeDasharray={C} strokeDashoffset={off} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="48%" textAnchor="middle" className="ring-num">{value}%</text>
      {label && <text x="50%" y="66%" textAnchor="middle" className="ring-lbl">{label}</text>}
    </svg>
  );
}

export function Bar({ value, tone }) {
  const t = tone || (value >= 90 ? "ok" : value >= 60 ? "warn" : "bad");
  return <div className="bar"><div className={`bar-fill ${t}`} style={{ width: `${value}%` }} /></div>;
}

export const Pill = ({ tone = "muted", children }) => <span className={`pill ${tone}`}>{children}</span>;

export const STATUS_TONE = { implemented: "ok", in_progress: "warn", not_started: "bad", na: "muted" };
export const PRI_TONE = { high: "bad", med: "warn", low: "muted" };

export function Field({ label, children, hint }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal" onClick={onClose}>
      <div className={`sheet ${wide ? "wide" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-head"><h3>{title}</h3><button className="btn ghost small" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function dueText(days) {
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} overdue`;
  if (days === 0) return "due today";
  return `in ${days} day${days === 1 ? "" : "s"}`;
}
export const dueTone = (days) => (days < 0 ? "bad" : days <= 30 ? "warn" : "ok");

export function Empty({ icon, text, children }) {
  return <div className="empty"><div className="empty-ic">{icon}</div><p>{text}</p>{children}</div>;
}

export function fmtSize(n) {
  if (!n) return "";
  return n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`;
}

// Tiny markdown: **bold**, line breaks and bullets. Used by the chat.
export function Md({ text }) {
  return (
    <div className="md">
      {String(text).split("\n").map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, j) =>
          p.startsWith("**") ? <b key={j}>{p.slice(2, -2)}</b> : p.startsWith("`") ? <code key={j}>{p.slice(1, -1)}</code> : p);
        return line.trim() === "" ? <div key={i} className="md-gap" /> : <div key={i}>{parts}</div>;
      })}
    </div>
  );
}
