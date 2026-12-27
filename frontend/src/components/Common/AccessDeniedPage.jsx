import React from 'react';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';

export default function AccessDeniedPage({
  message = 'You do not have permission to access this resource or action.',
  role,
  onBack,
  onLogout,
}) {
  return (
    <div
      role="alert"
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          width: '100%',
          background: '#ffffff',
          border: '1px solid #fecaca',
          borderRadius: '14px',
          padding: '32px',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: '#fef2f2',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ margin: '0 0 8px', fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' }}>
          Access Denied (HTTP 403)
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: '0.92rem', color: '#475569', lineHeight: 1.5 }}>
          {message}
        </p>
        {role && (
          <p style={{ margin: '0 0 24px', fontSize: '0.8rem', color: '#64748b' }}>
            Active role: <strong style={{ textTransform: 'uppercase' }}>{role}</strong>
          </p>
        )}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 18px',
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={16} /> Return to Dashboard
            </button>
          )}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 18px',
                background: '#f1f5f9',
                color: '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.86rem',
                cursor: 'pointer',
              }}
            >
              <LogOut size={16} /> Sign Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

