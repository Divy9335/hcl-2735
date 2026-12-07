import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function StatusAlert({ type = 'info', message, detail }) {
  if (!message) return null;

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'error' ? AlertCircle : Info;

  return (
    <div className={`alert alert-${type}`} role="status">
      <Icon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{message}</div>
        {detail && (
          <div style={{ marginTop: 3, fontSize: 12, opacity: 0.9, wordBreak: 'break-word' }}>
            {detail}
          </div>
        )}
      </div>
    </div>
  );
}

