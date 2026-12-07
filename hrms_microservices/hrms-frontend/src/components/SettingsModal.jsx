import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, Server, X, XCircle } from 'lucide-react';
import { employeeApi, getApiBaseUrl, payrollApi, setApiBaseUrl } from '../api/hrmsApi';

export default function SettingsModal({ open, onClose, onSaved }) {
  const [gatewayUrl, setGatewayUrl] = useState(getApiBaseUrl());
  const [checks, setChecks] = useState({
    attendance: { status: 'idle', message: '' },
    payroll: { status: 'idle', message: '' },
  });
  const [checking, setChecking] = useState(false);

  const runHealthChecks = async () => {
    setChecking(true);
    const next = {
      attendance: { status: 'loading', message: 'Checking...' },
      payroll: { status: 'loading', message: 'Checking...' },
    };
    setChecks(next);

    const [attRes, payRes] = await Promise.allSettled([
      employeeApi.getHealth(),
      payrollApi.getHealth(),
    ]);

    setChecks({
      attendance:
        attRes.status === 'fulfilled'
          ? { status: 'up', message: attRes.value?.message || 'Online via Gateway' }
          : { status: 'down', message: attRes.reason?.message || 'Unreachable' },
      payroll:
        payRes.status === 'fulfilled'
          ? { status: 'up', message: payRes.value?.message || 'Online via Gateway' }
          : { status: 'down', message: payRes.reason?.message || 'Unreachable' },
    });
    setChecking(false);
  };

  useEffect(() => {
    if (open) {
      setGatewayUrl(getApiBaseUrl());
      runHealthChecks();
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const saved = setApiBaseUrl(gatewayUrl);
    setGatewayUrl(saved);
    onSaved?.(saved);
    runHealthChecks();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Server size={18} color="var(--primary)" />
            Microservices &amp; Gateway Settings
          </h3>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="kv-list" style={{ gridTemplateColumns: '1fr' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>Service Health (via API Gateway)</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Eureka (:8761) → Gateway (:8080) → Services (:8081, :8082)
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={runHealthChecks}
                disabled={checking}
              >
                <RefreshCw size={13} /> {checking ? 'Pinging...' : 'Re-check'}
              </button>
            </div>

            {['attendance', 'payroll'].map((key) => {
              const item = checks[key];
              const label =
                key === 'attendance'
                  ? 'attendance-service (:8081)'
                  : 'payroll-service (:8082)';
              return (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: '#fff',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                      {label}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.message}</div>
                  </div>
                  {item.status === 'up' ? (
                    <span className="badge badge-success">
                      <CheckCircle2 size={13} /> UP
                    </span>
                  ) : item.status === 'down' ? (
                    <span className="badge badge-danger">
                      <XCircle size={13} /> DOWN
                    </span>
                  ) : (
                    <span className="badge badge-neutral">
                      <Activity size={13} /> Checking
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSave}>
            <div className="field">
              <label>API Gateway Base URL</label>
              <input
                type="text"
                placeholder="Blank for Vite proxy (recommended), or http://localhost:8080"
                value={gatewayUrl}
                onChange={(e) => setGatewayUrl(e.target.value)}
              />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Leave blank in local dev to route <span className="mono">/v1/user/api</span> and{' '}
                <span className="mono">/api/payroll</span> through Vite&apos;s proxy to port 8080.
              </span>
            </div>

            <div className="form-actions" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setGatewayUrl('');
                  setApiBaseUrl('');
                  onSaved?.('');
                  runHealthChecks();
                }}
              >
                Use Vite Proxy
              </button>
              <button type="submit" className="btn btn-primary">
                Save &amp; Test
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
