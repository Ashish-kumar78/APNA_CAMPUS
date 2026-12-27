import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Calculator } from 'lucide-react';
import { api } from '../../services/api';

const STATUS_COLOR = {
  PRESENT: { bg: '#dcfce7', color: '#166534' },
  ABSENT: { bg: '#fee2e2', color: '#991b1b' },
  LATE: { bg: '#ffedd5', color: '#9a3412' },
  EXCUSED: { bg: '#dbeafe', color: '#1e40af' },
  ON_DUTY: { bg: '#f3e8ff', color: '#6b21a8' },
};

export default function StudentAttendanceWorkbench({ showToast }) {
  const [summary, setSummary] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [upcoming, setUpcoming] = useState(10);
  const [plannedAttend, setPlannedAttend] = useState(8);
  const [corrSessionId, setCorrSessionId] = useState('');
  const [corrStatus, setCorrStatus] = useState('ON_DUTY');
  const [corrReason, setCorrReason] = useState('');
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);

  const notify = (msg, type = 'success') => showToast && showToast(msg, type);

  const load = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        api.getMyAttendanceSummary(),
        api.getAttendanceCorrections(),
      ]);
      if (sRes?.data) setSummary(sRes.data);
      if (cRes?.data) setCorrections(cRes.data);
    } catch (e) {
      notify(e.message || 'Failed to load attendance', 'error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const ov = summary?.overall;
  const safeUpcoming = Math.max(0, Number(upcoming) || 0);
  const safePlanned = Math.min(safeUpcoming, Math.max(0, Number(plannedAttend) || 0));
  const projectedDenom = (ov?.conductedUnits || 0) + safeUpcoming;
  const projectedPct = projectedDenom > 0
    ? Math.round((((ov?.attendedUnits || 0) + safePlanned) / projectedDenom) * 10000) / 100
    : null;

  return (
    <div data-testid="student-attendance-workbench" style={{ padding: '1rem', background: '#f8fafc', borderRadius: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>My Attendance</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>Live server-calculated attendance from submitted sessions only.</p>
        </div>
        <button onClick={load} style={{ padding: '0.4rem 0.7rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}><RefreshCw size={14} /></button>
      </div>

      {!summary?.hasAttendance ? (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>
          No attendance recorded yet. Submitted sessions from your faculty will appear here automatically.
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            {[
              { label: 'Overall %', val: ov?.percentage !== null ? `${ov.percentage}%` : 'N/A', color: ov?.meetsTarget ? '#059669' : '#dc2626' },
              { label: 'Attended', val: ov?.attendedUnits ?? 0, color: '#166534' },
              { label: 'Conducted', val: ov?.conductedUnits ?? 0, color: '#1e3a8a' },
              { label: 'Missed', val: ov?.missedUnits ?? 0, color: '#dc2626' },
              { label: 'Target %', val: `${ov?.targetPercent ?? 75}%`, color: '#475569' },
              { label: ov?.meetsTarget ? 'Can Miss' : 'Need Consecutive', val: ov?.meetsTarget ? (ov?.maxFutureClassesMissable ?? 0) : (ov?.additionalClassesNeeded ?? '—'), color: '#7c3aed' },
            ].map((k) => (
              <div key={k.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.85rem' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: k.color }}>{k.val}</div>
                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{k.label}</div>
              </div>
            ))}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
            <h4 style={{ margin: '0 0 0.6rem 0' }}>Subject-wise Attendance</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead style={{ background: '#f1f5f9' }}>
                <tr><th style={{ padding: '0.5rem', textAlign: 'left' }}>Subject</th><th style={{ padding: '0.5rem' }}>Attended</th><th style={{ padding: '0.5rem' }}>Conducted</th><th style={{ padding: '0.5rem' }}>%</th><th style={{ padding: '0.5rem' }}>Status</th></tr>
              </thead>
              <tbody>
                {summary.subjects.map((sub) => (
                  <tr key={sub.subjectCode} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '0.5rem' }}><strong>{sub.subjectCode}</strong> — {sub.subjectName}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'center' }}>{sub.attendedUnits}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'center' }}>{sub.conductedUnits}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 700 }}>{sub.percentage !== null ? `${sub.percentage}%` : '—'}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'center', color: sub.meetsTarget ? '#059669' : '#dc2626' }}>{sub.statusLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: 6 }}><Calculator size={16} /> What-If Attendance Calculator (Estimate Only)</h4>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', fontSize: '0.84rem' }}>
              <label>Upcoming Classes <input type="number" min="0" value={upcoming} onChange={(e) => setUpcoming(e.target.value)} style={{ width: 70, padding: '0.35rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
              <label>Planned Attended <input type="number" min="0" max={safeUpcoming} value={plannedAttend} onChange={(e) => setPlannedAttend(e.target.value)} style={{ width: 70, padding: '0.35rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
              <div>Projected: <strong style={{ color: '#1e3a8a' }}>{projectedPct !== null ? `${projectedPct}%` : 'N/A'}</strong></div>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: 6 }}>
              <h4 style={{ margin: 0 }}>Monthly Attendance Calendar — {new Date(calYear, calMonth).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</h4>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear((y) => y - 1); } else setCalMonth((m) => m - 1); setSelectedDay(null); }} style={{ padding: '0.25rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', cursor: 'pointer' }}>Prev</button>
                <button onClick={() => { const d = new Date(); setCalMonth(d.getMonth()); setCalYear(d.getFullYear()); setSelectedDay(null); }} style={{ padding: '0.25rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', cursor: 'pointer' }}>Today</button>
                <button onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear((y) => y + 1); } else setCalMonth((m) => m + 1); setSelectedDay(null); }} style={{ padding: '0.25rem 0.6rem', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', cursor: 'pointer' }}>Next</button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, fontSize: '0.75rem', textAlign: 'center' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} style={{ fontWeight: 700, color: '#64748b', padding: 4 }}>{d}</div>)}
              {(() => {
                const firstDay = new Date(calYear, calMonth, 1).getDay();
                const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                const cells = [];
                for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} />);
                for (let day = 1; day <= daysInMonth; day++) {
                  const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const dayRecs = (summary.history || []).filter((h) => h.date === key);
                  const dotBg = dayRecs.length === 0 ? '#f1f5f9' : (STATUS_COLOR[dayRecs[0].status]?.bg || '#dcfce7');
                  const dotColor = dayRecs.length === 0 ? '#94a3b8' : (STATUS_COLOR[dayRecs[0].status]?.color || '#166534');
                  cells.push(
                    <button
                      key={key}
                      onClick={() => setSelectedDay({ key, recs: dayRecs })}
                      style={{
                        padding: '0.45rem 0.2rem', borderRadius: 6, border: selectedDay?.key === key ? '2px solid #1e3a8a' : '1px solid #e2e8f0',
                        background: dotBg, color: dotColor, cursor: 'pointer', fontWeight: dayRecs.length > 0 ? 700 : 400,
                      }}
                    >
                      {day}
                      {dayRecs.length > 0 && <div style={{ fontSize: '0.62rem' }}>{dayRecs.length}p</div>}
                    </button>,
                  );
                }
                return cells;
              })()}
            </div>
            {selectedDay && (
              <div style={{ marginTop: '0.6rem', padding: '0.6rem', background: '#f8fafc', borderRadius: 6, fontSize: '0.8rem' }}>
                <strong>{selectedDay.key}:</strong>{' '}
                {selectedDay.recs.length === 0 ? 'No eligible attendance records.' : selectedDay.recs.map((r) => `${r.subjectCode} P${r.period}: ${r.status}`).join(' | ')}
              </div>
            )}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
            <h4 style={{ margin: '0 0 0.6rem 0' }}>Request Attendance Correction</h4>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <select value={corrSessionId} onChange={(e) => setCorrSessionId(e.target.value)} style={{ padding: '0.4rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                <option value="">Select Session</option>
                {summary.history.map((h) => (
                  <option key={h.id} value={h.sessionId}>{h.date} P{h.period} · {h.subjectCode} ({h.status})</option>
                ))}
              </select>
              <select value={corrStatus} onChange={(e) => setCorrStatus(e.target.value)} style={{ padding: '0.4rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                <option value="PRESENT">PRESENT</option><option value="ON_DUTY">ON_DUTY</option><option value="EXCUSED">EXCUSED</option><option value="LATE">LATE</option>
              </select>
              <input value={corrReason} onChange={(e) => setCorrReason(e.target.value)} placeholder="Reason for correction" style={{ flex: 1, padding: '0.4rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
              <button onClick={async () => {
                if (!corrSessionId || !corrReason.trim()) return notify('Select session and enter reason.', 'error');
                try {
                  await api.submitAttendanceCorrection({ sessionId: corrSessionId, requestedStatus: corrStatus, reason: corrReason.trim() });
                  setCorrReason(''); notify('Correction request submitted.'); load();
                } catch (e) { notify(e.message, 'error'); }
              }} style={{ background: '#1e3a8a', color: '#fff', border: 'none', padding: '0.45rem 0.9rem', borderRadius: 6, cursor: 'pointer' }}>Submit Request</button>
            </div>
            {corrections.length > 0 && (
              <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                <strong>My Requests:</strong>
                <ul style={{ margin: '0.3rem 0', paddingLeft: '1.2rem' }}>
                  {corrections.map((c) => (
                    <li key={c.id}>{c.session?.subjectCode} ({c.session?.attendanceDate}): {c.originalStatus} → {c.requestedStatus} · <strong>{c.status}</strong></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

