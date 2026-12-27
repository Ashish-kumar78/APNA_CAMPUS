import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Download,
  RefreshCw,
  AlertTriangle,
  Lock,
  Eye,
  Play,
  X,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { api } from '../../services/api';

const STATUS_OPTS = [
  { code: 'PRESENT', short: 'P', label: 'Present', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  { code: 'ABSENT', short: 'A', label: 'Absent', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  { code: 'LATE', short: 'L', label: 'Late', bg: '#ffedd5', color: '#9a3412', border: '#fdba74' },
  { code: 'EXCUSED', short: 'E', label: 'Excused', bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
  { code: 'ON_DUTY', short: 'OD', label: 'On Duty', bg: '#f3e8ff', color: '#6b21a8', border: '#d8b4fe' },
];

const STATUS_MAP = Object.fromEntries(STATUS_OPTS.map((s) => [s.code, s]));
const DEFAULT_SECTIONS = ['Section A', 'Section B', 'Section C'];

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function FacultyAttendanceWorkbench({ showToast }) {
  const [tab, setTab] = useState('dashboard');
  const [sessions, setSessions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [availableSections, setAvailableSections] = useState(DEFAULT_SECTIONS);
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [section, setSection] = useState('Section A');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [period, setPeriod] = useState(1);
  const [sessionType, setSessionType] = useState('Theory');
  const [activeSession, setActiveSession] = useState(null);
  const [marks, setMarks] = useState({});
  const [remarks, setRemarks] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [viewingSession, setViewingSession] = useState(null);
  const [viewingStudents, setViewingStudents] = useState([]);
  const [loadingView, setLoadingView] = useState(false);

  const notify = (msg, type = 'success') => {
    if (type === 'error') {
      setErrorMsg(msg);
      setSuccessMsg('');
    } else {
      setSuccessMsg(msg);
      setErrorMsg('');
    }
    if (showToast) showToast(msg, type);
  };

  const loadAll = useCallback(async () => {
    try {
      const [sRes, cRes, oRes, aRes, secRes] = await Promise.all([
        api.getAttendanceSessions(),
        api.getAttendanceCorrections('PENDING'),
        api.getCourseOfferings(),
        api.getFacultyProfile().catch(() => null),
        api.getSections ? api.getSections().catch(() => null) : Promise.resolve(null),
      ]);
      if (sRes?.data) setSessions(sRes.data);
      if (cRes?.data) setCorrections(cRes.data);
      if (oRes?.data) setOfferings(oRes.data);
      if (aRes?.data?.assignments) setAssignments(aRes.data.assignments);

      const merged = new Set(DEFAULT_SECTIONS);
      if (Array.isArray(secRes?.data)) {
        secRes.data.forEach((sec) => {
          const name = sec.section || sec.name || sec.sectionName || sec.code;
          if (name) merged.add(String(name));
        });
      }
      if (Array.isArray(sRes?.data)) {
        sRes.data.forEach((sess) => {
          if (sess.section) merged.add(String(sess.section));
        });
      }
      setAvailableSections(Array.from(merged));
    } catch (e) {
      notify(e.message || 'Failed to load attendance data', 'error');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const counts = useMemo(() => {
    const out = {
      total: students.length,
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      EXCUSED: 0,
      ON_DUTY: 0,
      unmarked: 0,
    };
    for (const st of students) {
      const k = st.id || st.studentId;
      const val = marks[k];
      if (!val) out.unmarked++;
      else if (out[val] !== undefined) out[val]++;
    }
    return out;
  }, [students, marks]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const k = s.id || s.studentId;
      const currentStatus = marks[k] || 'UNMARKED';
      if (statusFilter !== 'ALL' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.studentId || s.rollNumber || '').toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter, marks]);

  const applySessionRecords = (sess, roster) => {
    const initialMarks = {};
    const initialRemarks = {};
    const idLookup = new Map();
    for (const st of roster) {
      if (st.id) idLookup.set(st.id, st.id);
      if (st.studentId) idLookup.set(st.studentId, st.id || st.studentId);
      if (st.rollNumber) idLookup.set(st.rollNumber, st.id || st.studentId);
    }
    for (const r of sess?.records || []) {
      const key = idLookup.get(r.studentId) || r.studentId;
      initialMarks[key] = r.status;
      if (r.remarks) initialRemarks[key] = r.remarks;
    }
    setMarks(initialMarks);
    setRemarks(initialRemarks);
  };

  const handleOpenSession = async () => {
    if (!selectedOfferingId) return notify('Select a course offering first.', 'error');
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const [sessRes, stuRes] = await Promise.all([
        api.createAttendanceSession({
          courseOfferingId: selectedOfferingId,
          section,
          attendanceDate: date,
          periodNumber: Number(period) || 1,
          sessionType,
        }),
        api.getStudents({ section, limit: 100 }),
      ]);
      const sess = sessRes?.data;
      setActiveSession(sess);
      const roster = Array.isArray(stuRes?.data) ? stuRes.data : [];
      setStudents(roster);
      applySessionRecords(sess, roster);
      setLastSavedAt(sess?.updatedAt || null);
      setSearch('');
      setStatusFilter('ALL');
      setTab('take');
      notify(`Loaded session (${sess?.status || 'DRAFT'}) with ${roster.length} student(s).`);
    } catch (e) {
      notify(e.message || 'Could not open attendance session', 'error');
    }
  };

  const handleResumeDraft = async (draftSummary) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const [sessRes, stuRes] = await Promise.all([
        api.getAttendanceSessionById(draftSummary.id),
        api.getStudents({ section: draftSummary.section, limit: 100 }),
      ]);
      const sess = sessRes?.data;
      const roster = Array.isArray(stuRes?.data) ? stuRes.data : [];
      setActiveSession(sess);
      setSelectedOfferingId(sess.courseOfferingId || '');
      setSection(sess.section || 'Section A');
      setDate(sess.attendanceDate || new Date().toISOString().slice(0, 10));
      setPeriod(sess.periodNumber || 1);
      setSessionType(sess.sessionType || 'Theory');
      setStudents(roster);
      applySessionRecords(sess, roster);
      setLastSavedAt(sess?.updatedAt || null);
      setSearch('');
      setStatusFilter('ALL');
      setTab('take');
      notify(`Resumed draft v${sess?.version || 1} for ${sess?.subjectCode} (${sess?.section}).`);
    } catch (e) {
      notify(e.message || 'Could not resume draft session', 'error');
    }
  };

  const handleViewSubmitted = async (sessionSummary) => {
    setLoadingView(true);
    setErrorMsg('');
    try {
      const [sessRes, stuRes] = await Promise.all([
        api.getAttendanceSessionById(sessionSummary.id),
        api.getStudents({ section: sessionSummary.section, limit: 100 }),
      ]);
      setViewingSession(sessRes?.data || sessionSummary);
      setViewingStudents(Array.isArray(stuRes?.data) ? stuRes.data : []);
    } catch (e) {
      notify(e.message || 'Failed to load session details', 'error');
    } finally {
      setLoadingView(false);
    }
  };

  const handleBulk = (status) => {
    if (activeSession && (activeSession.status === 'SUBMITTED' || activeSession.status === 'LOCKED')) return;
    if (status === null && !window.confirm('Clear marks for all visible students?')) return;
    setMarks((prev) => {
      const next = { ...prev };
      for (const st of filteredStudents) {
        const k = st.id || st.studentId;
        if (status) next[k] = status;
        else delete next[k];
      }
      return next;
    });
  };

  const handleClearSingle = (key) => {
    if (activeSession && (activeSession.status === 'SUBMITTED' || activeSession.status === 'LOCKED')) return;
    setMarks((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSaveDraft = async (silent = false) => {
    if (!activeSession) return null;
    setSaving(true);
    try {
      const entries = students.map((st) => {
        const k = st.id || st.studentId;
        return {
          studentId: k,
          status: marks[k] || null,
          remarks: remarks[k] || undefined,
        };
      });
      const res = await api.saveAttendanceDraft(activeSession.id, {
        entries,
        version: activeSession.version,
      });
      const updated = res?.data;
      setActiveSession(updated);
      setLastSavedAt(updated?.updatedAt || new Date().toISOString());
      if (!silent) {
        notify(`Draft saved (v${updated?.version}). Students cannot see draft attendance.`);
      }
      await loadAll();
      return updated;
    } catch (e) {
      notify(e.message || 'Draft save failed', 'error');
      throw e;
    } finally {
      setSaving(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!activeSession) return;
    if (counts.unmarked > 0) {
      notify(`${counts.unmarked} enrolled student(s) remain unmarked. Complete all entries before submitting.`, 'error');
      return;
    }
    setSaving(true);
    try {
      await handleSaveDraft(true);
      const reqIds = students.map((s) => s.id || s.studentId);
      const res = await api.submitAttendanceSession(activeSession.id, { requiredStudentIds: reqIds });
      setActiveSession(res?.data);
      setLastSavedAt(res?.data?.submittedAt || res?.data?.updatedAt || new Date().toISOString());
      setConfirmOpen(false);
      notify('Attendance submitted and locked successfully!');
      await loadAll();
      setTab('history');
    } catch (e) {
      notify(e.message || 'Submission failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.exportAttendanceCsv();
      if (!res?.csv) return;
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName || 'attendance.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Attendance CSV exported.');
    } catch (e) {
      notify(e.message || 'Export failed', 'error');
    }
  };

  const drafts = sessions.filter((s) => s.status === 'DRAFT' || s.status === 'OPEN');
  const submitted = sessions.filter((s) => s.status === 'SUBMITTED' || s.status === 'LOCKED');
  const isSessionLocked = activeSession && (activeSession.status === 'SUBMITTED' || activeSession.status === 'LOCKED');

  return (
    <div
      data-testid="faculty-attendance-workbench"
      style={{ padding: '1rem', background: '#f8fafc', borderRadius: 12, boxSizing: 'border-box', width: '100%' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>Faculty Attendance Management</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>Centralized manual period-wise attendance backed by PostgreSQL.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { id: 'dashboard', label: 'Dashboard' },
            { id: 'take', label: 'Take Attendance' },
            { id: 'drafts', label: `Drafts (${drafts.length})` },
            { id: 'history', label: `History (${submitted.length})` },
            { id: 'corrections', label: `Corrections (${corrections.length})` },
          ].map((t) => (
            <button
              key={t.id}
              data-testid={`att-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              style={{
                padding: '0.42rem 0.78rem',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                background: tab === t.id ? '#1e3a8a' : '#fff',
                color: tab === t.id ? '#fff' : '#0f172a',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              {t.label}
            </button>
          ))}
          <button
            data-testid="att-refresh-btn"
            onClick={loadAll}
            title="Refresh"
            style={{ padding: '0.42rem 0.6rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            <RefreshCw size={14} />
          </button>
          <button
            data-testid="att-export-csv-btn"
            onClick={handleExportCsv}
            style={{ padding: '0.42rem 0.7rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}
          >
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          data-testid="att-error-banner"
          role="alert"
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            border: '1px solid #fca5a5',
            borderRadius: 8,
            padding: '0.6rem 0.85rem',
            marginBottom: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={15} /> {errorMsg}
          </span>
          <button onClick={() => setErrorMsg('')} style={{ border: 'none', background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>
            <X size={15} />
          </button>
        </div>
      )}

      {successMsg && (
        <div
          data-testid="att-success-banner"
          style={{
            background: '#dcfce7',
            color: '#166534',
            border: '1px solid #86efac',
            borderRadius: 8,
            padding: '0.6rem 0.85rem',
            marginBottom: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: '0.84rem',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} /> {successMsg}
          </span>
          <button onClick={() => setSuccessMsg('')} style={{ border: 'none', background: 'transparent', color: '#166534', cursor: 'pointer' }}>
            <X size={15} />
          </button>
        </div>
      )}

      {tab === 'dashboard' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            {[
              { label: 'Assigned Offerings', val: assignments.length || offerings.length, color: '#1e3a8a' },
              { label: 'Submitted Sessions', val: submitted.length, color: '#059669' },
              { label: 'Saved Drafts', val: drafts.length, color: '#d97706' },
              { label: 'Pending Corrections', val: corrections.length, color: '#9333ea' },
            ].map((k) => (
              <div key={k.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '0.9rem' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: k.color }}>{k.val}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{k.label}</div>
              </div>
            ))}
          </div>
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'end' }}>
            <label style={{ flex: '1 1 220px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
              Course Offering
              <select
                data-testid="att-offering-select"
                value={selectedOfferingId}
                onChange={(e) => setSelectedOfferingId(e.target.value)}
                style={{ width: '100%', padding: '0.48rem', border: '1px solid #cbd5e1', borderRadius: 6, marginTop: 4 }}
              >
                <option value="">Select Course Offering</option>
                {offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.subjectCode} — {o.subjectName} ({o.semester})
                  </option>
                ))}
              </select>
            </label>
            <label style={{ flex: '0 1 150px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
              Section
              <select
                data-testid="att-section-select"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                style={{ display: 'block', width: '100%', padding: '0.48rem', border: '1px solid #cbd5e1', borderRadius: 6, marginTop: 4 }}
              >
                {availableSections.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </label>
            <label style={{ flex: '0 1 150px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
              Date
              <input
                data-testid="att-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{ display: 'block', width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6, marginTop: 4, boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ flex: '0 1 85px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
              Period
              <input
                data-testid="att-period-input"
                type="number"
                min="1"
                max="10"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                style={{ display: 'block', width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6, marginTop: 4, boxSizing: 'border-box' }}
              />
            </label>
            <label style={{ flex: '0 1 125px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
              Type
              <select
                data-testid="att-type-select"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                style={{ display: 'block', width: '100%', padding: '0.48rem', border: '1px solid #cbd5e1', borderRadius: 6, marginTop: 4 }}
              >
                <option>Theory</option>
                <option>Laboratory</option>
                <option>Tutorial</option>
              </select>
            </label>
            <button
              data-testid="att-open-session-btn"
              onClick={handleOpenSession}
              style={{ background: '#1e3a8a', color: '#fff', border: 'none', padding: '0.54rem 1.1rem', borderRadius: 6, fontWeight: 600, cursor: 'pointer', flex: '0 0 auto' }}
            >
              Open Attendance
            </button>
          </div>
        </div>
      )}

      {tab === 'take' && (
        <div>
          {activeSession && (
            <div
              data-testid="att-session-header"
              style={{
                background: '#fff',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '0.75rem 0.9rem',
                marginBottom: '0.75rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div style={{ fontSize: '0.85rem', color: '#0f172a' }}>
                <strong>{activeSession.subjectCode}</strong> — {activeSession.subjectName}{' '}
                <span style={{ color: '#64748b' }}>
                  | {activeSession.section} | {activeSession.attendanceDate} | Period {activeSession.periodNumber} ({activeSession.sessionType || 'Theory'})
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.78rem' }}>
                <span
                  data-testid="att-session-status-badge"
                  style={{
                    padding: '0.2rem 0.55rem',
                    borderRadius: 999,
                    fontWeight: 700,
                    background: isSessionLocked ? '#dcfce7' : '#fef3c7',
                    color: isSessionLocked ? '#166534' : '#92400e',
                  }}
                >
                  {activeSession.status} v{activeSession.version || 1}
                </span>
                {lastSavedAt && (
                  <span data-testid="att-last-saved" style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> Saved: {formatDateTime(lastSavedAt)}
                  </span>
                )}
              </div>
            </div>
          )}

          <div
            data-testid="att-live-counters"
            style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.75rem', fontSize: '0.78rem' }}
          >
            <span data-testid="count-total" style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '0.32rem 0.6rem', borderRadius: 6 }}>
              Total: <strong>{counts.total}</strong>
            </span>
            {STATUS_OPTS.map((o) => (
              <span
                key={o.code}
                data-testid={`count-${o.code}`}
                style={{ background: o.bg, color: o.color, padding: '0.32rem 0.6rem', borderRadius: 6, fontWeight: 600 }}
              >
                {o.short}: {counts[o.code]}
              </span>
            ))}
            <span
              data-testid="count-unmarked"
              style={{
                background: counts.unmarked > 0 ? '#fef3c7' : '#f1f5f9',
                color: counts.unmarked > 0 ? '#92400e' : '#475569',
                padding: '0.32rem 0.6rem',
                borderRadius: 6,
                fontWeight: 600,
              }}
            >
              Unmarked: <strong>{counts.unmarked}</strong>
            </span>
          </div>

          {activeSession && counts.unmarked > 0 && !isSessionLocked && (
            <div
              data-testid="att-unmarked-warning"
              style={{
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                color: '#92400e',
                borderRadius: 8,
                padding: '0.45rem 0.75rem',
                marginBottom: '0.75rem',
                fontSize: '0.8rem',
              }}
            >
              {counts.unmarked} student(s) remain unmarked. Final submission is blocked until every enrolled student has a status.
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.75rem', alignItems: 'center' }}>
            <input
              data-testid="att-search-input"
              placeholder="Search student name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: '1 1 180px', padding: '0.42rem 0.65rem', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '0.82rem' }}
            />
            <select
              data-testid="att-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ flex: '0 1 145px', padding: '0.42rem 0.55rem', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: '0.82rem' }}
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTS.map((o) => (
                <option key={o.code} value={o.code}>{o.label}</option>
              ))}
              <option value="UNMARKED">Unmarked</option>
            </select>
            <button
              data-testid="att-mark-all-present"
              disabled={isSessionLocked}
              onClick={() => handleBulk('PRESENT')}
              style={{ padding: '0.42rem 0.68rem', borderRadius: 6, background: '#dcfce7', color: '#166534', border: '1px solid #86efac', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
            >
              Mark All P
            </button>
            <button
              data-testid="att-mark-all-absent"
              disabled={isSessionLocked}
              onClick={() => handleBulk('ABSENT')}
              style={{ padding: '0.42rem 0.68rem', borderRadius: 6, background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
            >
              Mark All A
            </button>
            <button
              data-testid="att-clear-all"
              disabled={isSessionLocked}
              onClick={() => handleBulk(null)}
              style={{ padding: '0.42rem 0.68rem', borderRadius: 6, background: '#fff', border: '1px solid #cbd5e1', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              Clear All
            </button>
            <button
              data-testid="att-save-draft-btn"
              disabled={saving || !activeSession || isSessionLocked}
              onClick={() => handleSaveDraft(false)}
              style={{ padding: '0.42rem 0.85rem', borderRadius: 6, background: '#d97706', color: '#fff', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem' }}
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              data-testid="att-submit-btn"
              disabled={saving || !activeSession || isSessionLocked || counts.unmarked > 0}
              onClick={() => setConfirmOpen(true)}
              style={{
                padding: '0.42rem 0.85rem',
                borderRadius: 6,
                background: saving || !activeSession || isSessionLocked || counts.unmarked > 0 ? '#94a3b8' : '#059669',
                color: '#fff',
                border: 'none',
                fontWeight: 600,
                cursor: saving || !activeSession || isSessionLocked || counts.unmarked > 0 ? 'not-allowed' : 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Submit
            </button>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: '62vh', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10 }}>
            <table data-testid="att-roster-table" style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead style={{ background: '#f1f5f9', position: 'sticky', top: 0, zIndex: 2 }}>
                <tr>
                  <th style={{ padding: '0.6rem', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>#</th>
                  <th style={{ padding: '0.6rem', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Reg / Roll</th>
                  <th style={{ padding: '0.6rem', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Student</th>
                  <th style={{ padding: '0.6rem', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Status</th>
                  <th style={{ padding: '0.6rem', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>
                      {students.length === 0
                        ? 'Select an offering in Dashboard and click Open Attendance.'
                        : 'No students match the current search or status filter.'}
                    </td>
                  </tr>
                )}
                {filteredStudents.map((st, idx) => {
                  const key = st.id || st.studentId;
                  const regCode = st.studentId || st.rollNumber || key;
                  return (
                    <tr
                      key={key}
                      data-testid={`att-row-${regCode}`}
                      style={{ borderTop: '1px solid #e2e8f0', background: !marks[key] ? '#fffdf5' : '#fff' }}
                    >
                      <td style={{ padding: '0.5rem 0.6rem', color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '0.5rem 0.6rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{regCode}</td>
                      <td style={{ padding: '0.5rem 0.6rem', whiteSpace: 'nowrap' }}>{st.name}</td>
                      <td style={{ padding: '0.5rem 0.6rem' }}>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'nowrap' }}>
                          {STATUS_OPTS.map((o) => {
                            const active = marks[key] === o.code;
                            return (
                              <button
                                key={o.code}
                                data-testid={`att-mark-${regCode}-${o.code}`}
                                disabled={isSessionLocked}
                                title={o.label}
                                onClick={() => setMarks((prev) => ({ ...prev, [key]: o.code }))}
                                style={{
                                  padding: '0.26rem 0.52rem',
                                  borderRadius: 4,
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  cursor: isSessionLocked ? 'not-allowed' : 'pointer',
                                  background: active ? o.color : o.bg,
                                  color: active ? '#fff' : o.color,
                                  border: `1px solid ${o.border}`,
                                }}
                              >
                                {o.short}
                              </button>
                            );
                          })}
                          {marks[key] && !isSessionLocked && (
                            <button
                              data-testid={`att-clear-${regCode}`}
                              title="Clear mark"
                              onClick={() => handleClearSingle(key)}
                              style={{
                                padding: '0.22rem 0.42rem',
                                borderRadius: 4,
                                fontSize: '0.72rem',
                                background: '#f8fafc',
                                color: '#64748b',
                                border: '1px solid #cbd5e1',
                                cursor: 'pointer',
                              }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '0.5rem 0.6rem' }}>
                        <input
                          data-testid={`att-remark-${regCode}`}
                          disabled={isSessionLocked}
                          value={remarks[key] || ''}
                          onChange={(e) => setRemarks((p) => ({ ...p, [key]: e.target.value }))}
                          placeholder="Optional note"
                          style={{ width: '100%', minWidth: 140, padding: '0.26rem 0.45rem', border: '1px solid #cbd5e1', borderRadius: 4, fontSize: '0.78rem', boxSizing: 'border-box' }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {confirmOpen && (
            <div
              data-testid="att-confirm-modal"
              style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '1rem' }}
            >
              <div style={{ background: '#fff', borderRadius: 12, padding: '1.25rem', maxWidth: 440, width: '100%', boxShadow: '0 20px 45px rgba(15,23,42,0.2)' }}>
                <h3 style={{ marginTop: 0, marginBottom: '0.5rem', color: '#0f172a' }}>Confirm Final Attendance Submission</h3>
                <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: 1.55 }}>
                  <strong>{activeSession?.subjectCode}</strong> — {activeSession?.subjectName}<br />
                  {activeSession?.section} · {activeSession?.attendanceDate} · Period {activeSession?.periodNumber}<br />
                  <span style={{ display: 'inline-block', marginTop: 6, fontWeight: 600, color: '#0f172a' }}>
                    Total: {counts.total} | P: {counts.PRESENT} | A: {counts.ABSENT} | L: {counts.LATE} | E: {counts.EXCUSED} | OD: {counts.ON_DUTY}
                  </span>
                </p>
                <p style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Once submitted, this session is locked and duplicate submissions are blocked. Corrections require a formal request.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    data-testid="att-confirm-cancel-btn"
                    onClick={() => setConfirmOpen(false)}
                    style={{ padding: '0.45rem 0.85rem', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                  >
                    Back
                  </button>
                  <button
                    data-testid="att-confirm-submit-btn"
                    disabled={saving}
                    onClick={handleFinalSubmit}
                    style={{ padding: '0.45rem 0.95rem', borderRadius: 6, border: 'none', background: '#059669', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                  >
                    {saving ? 'Submitting...' : 'Confirm Submit'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {(tab === 'drafts' || tab === 'history') && (
        <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10 }}>
          <table
            data-testid={tab === 'drafts' ? 'att-drafts-table' : 'att-history-table'}
            style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: '0.84rem' }}
          >
            <thead style={{ background: '#f1f5f9' }}>
              <tr>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Date</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Period</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Subject</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Section</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Marked</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '0.6rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {(tab === 'drafts' ? drafts : submitted).length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '1.25rem', color: '#64748b' }}>
                    No records found.
                  </td>
                </tr>
              )}
              {(tab === 'drafts' ? drafts : submitted).map((s) => (
                <tr key={s.id} data-testid={`att-session-row-${s.id}`} style={{ borderTop: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.55rem 0.6rem', whiteSpace: 'nowrap' }}>{s.attendanceDate}</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>P{s.periodNumber}</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>
                    <strong>{s.subjectCode}</strong> — {s.subjectName}
                  </td>
                  <td style={{ padding: '0.55rem 0.6rem', whiteSpace: 'nowrap' }}>{s.section}</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>{s._count?.records ?? 0}</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>
                    <span style={{ fontWeight: 600, color: s.status === 'SUBMITTED' || s.status === 'LOCKED' ? '#059669' : '#d97706' }}>
                      {s.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.55rem 0.6rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {tab === 'drafts' ? (
                      <button
                        data-testid={`att-resume-draft-${s.id}`}
                        onClick={() => handleResumeDraft(s)}
                        style={{
                          padding: '0.3rem 0.65rem',
                          borderRadius: 6,
                          border: 'none',
                          background: '#1e3a8a',
                          color: '#fff',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Play size={12} /> Resume
                      </button>
                    ) : (
                      <button
                        data-testid={`att-view-session-${s.id}`}
                        disabled={loadingView}
                        onClick={() => handleViewSubmitted(s)}
                        style={{
                          padding: '0.3rem 0.65rem',
                          borderRadius: 6,
                          border: '1px solid #cbd5e1',
                          background: '#fff',
                          color: '#0f172a',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Eye size={12} /> View
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'corrections' && (
        <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10 }}>
          <table style={{ width: '100%', minWidth: 600, borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead style={{ background: '#f1f5f9' }}>
              <tr>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Student</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Subject</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Change</th>
                <th style={{ padding: '0.6rem', textAlign: 'left' }}>Reason</th>
                <th style={{ padding: '0.6rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {corrections.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '1rem', color: '#64748b' }}>
                    No pending correction requests.
                  </td>
                </tr>
              )}
              {corrections.map((c) => (
                <tr key={c.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.55rem 0.6rem' }}>{c.studentId}</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>{c.session?.subjectCode} ({c.session?.attendanceDate})</td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>{c.originalStatus} → <strong>{c.requestedStatus}</strong></td>
                  <td style={{ padding: '0.55rem 0.6rem' }}>{c.reason}</td>
                  <td style={{ padding: '0.55rem 0.6rem', textAlign: 'right' }}>
                    <button onClick={async () => { await api.decideAttendanceCorrection(c.id, 'APPROVED', 'Reviewed by faculty'); notify('Approved'); loadAll(); }} style={{ marginRight: 6, background: '#dcfce7', color: '#166534', border: 'none', padding: '0.3rem 0.6rem', borderRadius: 4, cursor: 'pointer' }}>Approve</button>
                    <button onClick={async () => { await api.decideAttendanceCorrection(c.id, 'REJECTED', 'Insufficient evidence'); notify('Rejected'); loadAll(); }} style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '0.3rem 0.6rem', borderRadius: 4, cursor: 'pointer' }}>Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewingSession && (
        <div
          data-testid="att-view-modal"
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '1rem' }}
        >
          <div style={{ background: '#fff', borderRadius: 12, padding: '1.25rem', maxWidth: 680, width: '100%', maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 20px 45px rgba(15,23,42,0.22)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, color: '#0f172a' }}>
                  <Lock size={16} color="#059669" /> Submitted Attendance (Read-Only)
                </h3>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#475569' }}>
                  <strong>{viewingSession.subjectCode}</strong> — {viewingSession.subjectName} | {viewingSession.section} | {viewingSession.attendanceDate} (P{viewingSession.periodNumber})
                </p>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.76rem', color: '#64748b' }}>
                  Submitted at: {formatDateTime(viewingSession.submittedAt)} | By: {viewingSession.submittedBy || viewingSession.createdBy || 'Faculty'} | Locked Status: {viewingSession.status}
                </p>
              </div>
              <button
                data-testid="att-view-close-btn"
                onClick={() => setViewingSession(null)}
                style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 6, padding: '0.3rem', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead style={{ background: '#f1f5f9' }}>
                <tr>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Reg / Roll</th>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Student</th>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Status</th>
                  <th style={{ padding: '0.5rem', textAlign: 'left' }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {(viewingSession.records || []).map((r) => {
                  const stu = viewingStudents.find((s) => s.id === r.studentId || s.studentId === r.studentId);
                  const stMeta = STATUS_MAP[r.status] || { label: r.status, bg: '#f1f5f9', color: '#0f172a' };
                  return (
                    <tr key={r.id || r.studentId} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '0.45rem 0.5rem', fontWeight: 600 }}>{stu?.studentId || stu?.rollNumber || r.studentId}</td>
                      <td style={{ padding: '0.45rem 0.5rem' }}>{stu?.name || '—'}</td>
                      <td style={{ padding: '0.45rem 0.5rem' }}>
                        <span style={{ background: stMeta.bg, color: stMeta.color, padding: '0.18rem 0.5rem', borderRadius: 4, fontWeight: 700, fontSize: '0.74rem' }}>
                          {stMeta.label}
                        </span>
                      </td>
                      <td style={{ padding: '0.45rem 0.5rem', color: '#475569' }}>{r.remarks || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
