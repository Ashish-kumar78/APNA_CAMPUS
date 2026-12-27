import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Download } from 'lucide-react';
import { api } from '../../services/api';

export default function HodAttendanceWorkbench({ department, showToast }) {
  const [summary, setSummary] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const notify = (msg, type = 'success') => showToast && showToast(msg, type);

  const load = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        api.getDeptAttendanceSummary(department),
        api.getAttendanceCorrections(),
      ]);
      if (sRes?.data) setSummary(sRes.data);
      if (cRes?.data) setCorrections(cRes.data);
    } catch (e) { notify(e.message || 'Failed to load department attendance', 'error'); }
  }, [department]);

  useEffect(() => { load(); }, [load]);

  const handleExport = async () => {
    try {
      const res = await api.exportAttendanceCsv(department);
      if (!res?.csv) return;
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName || 'dept-attendance.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Department attendance exported.');
    } catch (e) { notify(e.message, 'error'); }
  };

  return (
    <div data-testid="hod-attendance-workbench" style={{ padding: '1rem', background: '#f8fafc', borderRadius: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Department Attendance Governance</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>Scoped to {department || 'your department'}.</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={load} style={{ padding: '0.4rem 0.6rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff' }}><RefreshCw size={14} /></button>
          <button onClick={handleExport} style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', display: 'flex', alignItems: 'center', gap: 4 }}><Download size={14} /> CSV</button>
        </div>
      </div>

      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.85rem' }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#1e3a8a' }}>{summary.submittedSessions ?? 0}</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Submitted Sessions</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.85rem' }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#059669' }}>{summary.overall?.percentage !== null ? `${summary.overall.percentage}%` : 'N/A'}</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Dept Attendance %</div>
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.85rem' }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#9333ea' }}>{corrections.filter((c) => c.status === 'PENDING').length}</div>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Pending Corrections</div>
          </div>
        </div>
      )}

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead style={{ background: '#f1f5f9' }}>
            <tr><th style={{ padding: '0.6rem', textAlign: 'left' }}>Student</th><th style={{ padding: '0.6rem', textAlign: 'left' }}>Subject</th><th style={{ padding: '0.6rem', textAlign: 'left' }}>Change</th><th style={{ padding: '0.6rem', textAlign: 'left' }}>Status</th><th style={{ padding: '0.6rem', textAlign: 'right' }}>Decision</th></tr>
          </thead>
          <tbody>
            {corrections.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1rem', color: '#64748b' }}>No correction requests.</td></tr>}
            {corrections.map((c) => (
              <tr key={c.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                <td style={{ padding: '0.5rem 0.6rem' }}>{c.studentId}</td>
                <td style={{ padding: '0.5rem 0.6rem' }}>{c.session?.subjectCode} ({c.session?.attendanceDate})</td>
                <td style={{ padding: '0.5rem 0.6rem' }}>{c.originalStatus} → <strong>{c.requestedStatus}</strong></td>
                <td style={{ padding: '0.5rem 0.6rem' }}>{c.status}</td>
                <td style={{ padding: '0.5rem 0.6rem', textAlign: 'right' }}>
                  {c.status === 'PENDING' && (
                    <>
                      <button onClick={async () => { await api.decideAttendanceCorrection(c.id, 'APPROVED', 'Approved by HOD'); notify('Correction approved.'); load(); }} style={{ marginRight: 6, background: '#dcfce7', color: '#166534', border: 'none', padding: '0.3rem 0.6rem', borderRadius: 4, cursor: 'pointer' }}>Approve</button>
                      <button onClick={async () => { await api.decideAttendanceCorrection(c.id, 'REJECTED', 'Rejected by HOD'); notify('Correction rejected.'); load(); }} style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '0.3rem 0.6rem', borderRadius: 4, cursor: 'pointer' }}>Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

