import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Plus, Download, CheckCircle2, ArrowUpCircle, History } from 'lucide-react';
import { api } from '../services/api';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'sessions', label: 'Academic Sessions' },
  { id: 'programmes', label: 'Programmes' },
  { id: 'branches', label: 'Branches' },
  { id: 'batches', label: 'Admission Batches' },
  { id: 'curricula', label: 'Curriculum' },
  { id: 'semesters', label: 'Semesters' },
  { id: 'sections', label: 'Sections' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'offerings', label: 'Course Offerings' },
  { id: 'promotion', label: 'Semester Promotion' },
  { id: 'history', label: 'Academic History' },
];

export default function AdminAcademicStructurePanel({ showToast }) {
  const [subTab, setSubTab] = useState('dashboard');
  const [dash, setDash] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [branches, setBranches] = useState([]);
  const [batches, setBatches] = useState([]);
  const [curricula, setCurricula] = useState([]);
  const [history, setHistory] = useState({ auditEvents: [], promotions: [] });
  const [brCode, setBrCode] = useState('');
  const [brName, setBrName] = useState('');
  const [brDept, setBrDept] = useState('');
  const [brCap, setBrCap] = useState(60);
  const [batCode, setBatCode] = useState('');
  const [batStart, setBatStart] = useState(2026);
  const [batEnd, setBatEnd] = useState(2030);
  const [curCode, setCurCode] = useState('');
  const [curName, setCurName] = useState('');
  const [loading, setLoading] = useState(false);

  // Forms
  const [newYear, setNewYear] = useState('');
  const [progCode, setProgCode] = useState('');
  const [progName, setProgName] = useState('');
  const [progDept, setProgDept] = useState('');
  const [progYears, setProgYears] = useState(4);
  const [secDept, setSecDept] = useState('');
  const [secSem, setSecSem] = useState('Semester 1');
  const [secName, setSecName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subDept, setSubDept] = useState('');
  const [subSem, setSubSem] = useState('Semester 1');
  const [subCredits, setSubCredits] = useState(4);
  const [subType, setSubType] = useState('Theory');
  const [promoDept, setPromoDept] = useState('All');
  const [promoFrom, setPromoFrom] = useState('Semester 1');
  const [promoTo, setPromoTo] = useState('Semester 2');
  const [promoPreview, setPromoPreview] = useState(null);

  const notify = (msg, type = 'success') => showToast && showToast(msg, type);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, yRes, pRes, depRes, semRes, secRes, subRes, offRes, hRes, brRes, batRes, curRes] = await Promise.all([
        api.getAcademicDashboard(),
        api.getAcademicYears(),
        api.getProgrammes(),
        api.getDepartments(),
        api.getSemesters(),
        api.getSections(),
        api.getSubjects('', ''),
        api.getCourseOfferings(),
        api.getAcademicHistory(),
        api.getBranches(),
        api.getAdmissionBatches(),
        api.getCurricula(),
      ]);
      if (dRes?.data) setDash(dRes.data);
      if (yRes?.data) setSessions(yRes.data);
      if (pRes?.data) setProgrammes(pRes.data);
      if (depRes?.data) setDepartments(depRes.data);
      if (semRes?.data) setSemesters(semRes.data);
      if (secRes?.data) setSections(secRes.data);
      if (Array.isArray(subRes?.data)) setSubjects(subRes.data);
      else if (Array.isArray(subRes)) setSubjects(subRes);
      if (offRes?.data) setOfferings(offRes.data);
      if (hRes?.data) setHistory(hRes.data);
      if (brRes?.data) setBranches(brRes.data);
      if (batRes?.data) setBatches(batRes.data);
      if (curRes?.data) setCurricula(curRes.data);
    } catch (e) {
      notify(e.message || 'Failed to load academic structure', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleExportSubjects = async () => {
    try {
      const res = await api.exportSubjectsCsv();
      if (!res?.csv) return;
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName || 'subjects.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Subject catalogue exported.');
    } catch (e) { notify(e.message || 'Export failed', 'error'); }
  };

  return (
    <div>
      <div className="admin-view-header">
        <div>
          <h2>Academic Structure Management</h2>
          <p>Centralized PostgreSQL source of truth for sessions, programmes, semesters, sections, subjects, offerings, and progression.</p>
        </div>
        <button className="admin-table-action-btn" onClick={loadAll} title="Refresh"><RefreshCw size={15} /></button>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={subTab === t.id ? 'admin-action-btn-primary' : 'admin-table-action-btn'}
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.5rem' }}>Refreshing live database records...</div>}

      {subTab === 'dashboard' && dash && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
          {[
            { label: 'Active Session', val: dash.activeAcademicSession || 'Not Set', color: '#1e3a8a' },
            { label: 'Programmes', val: dash.totalProgrammes, color: '#0369a1' },
            { label: 'Departments', val: dash.totalDepartments, color: '#0f766e' },
            { label: 'Semesters', val: dash.totalSemesters, color: '#4338ca' },
            { label: 'Sections', val: dash.totalSections, color: '#6d28d9' },
            { label: 'Subjects', val: dash.totalSubjects, color: '#9333ea' },
            { label: 'Course Offerings', val: dash.totalCourseOfferings, color: '#059669' },
            { label: 'Unassigned Offerings', val: dash.unassignedSubjects, color: dash.unassignedSubjects > 0 ? '#d97706' : '#059669' },
            { label: 'Enrolled Students', val: dash.enrolledStudents, color: '#1d4ed8' },
            { label: 'Assigned Faculty', val: `${dash.assignedFaculty} / ${dash.totalFaculty}`, color: '#0f172a' },
          ].map((k) => (
            <div key={k.label} className="admin-card" style={{ marginBottom: 0, padding: '0.85rem 1rem' }}>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: k.color }}>{k.val}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{k.label}</div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'sessions' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.9rem' }}>
            <input value={newYear} onChange={(e) => setNewYear(e.target.value)} placeholder="e.g. 2027-28" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!newYear.trim()) return;
              try { await api.createAcademicYear({ year: newYear.trim() }); setNewYear(''); notify('Academic session created.'); await loadAll(); }
              catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add Session</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Session</th><th>Status</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.year}</strong></td>
                    <td><span className={`admin-badge ${s.isCurrent ? 'active' : 'inactive'}`}>{s.isCurrent ? 'Active' : 'Historical'}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      {!s.isCurrent && (
                        <button className="admin-table-action-btn" onClick={async () => {
                          try { await api.activateAcademicYear(s.id); notify(`Session ${s.year} activated.`); await loadAll(); }
                          catch (e) { notify(e.message, 'error'); }
                        }}><CheckCircle2 size={14} /> Activate</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'programmes' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input value={progCode} onChange={(e) => setProgCode(e.target.value)} placeholder="Code (e.g. MTECH-AI)" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={progName} onChange={(e) => setProgName(e.target.value)} placeholder="Programme Name" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6, flex: 1 }} />
            <select value={progDept} onChange={(e) => setProgDept(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="">Department</option>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
            </select>
            <input type="number" min="1" max="6" value={progYears} onChange={(e) => setProgYears(e.target.value)} style={{ width: 70, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!progCode.trim() || !progName.trim()) return;
              try {
                await api.createProgramme({ code: progCode.trim().toUpperCase(), name: progName.trim(), departmentCode: progDept || departments[0]?.code || 'CSE', durationYears: Number(progYears), totalSemesters: Number(progYears) * 2 });
                setProgCode(''); setProgName(''); notify('Programme created.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Programme</th><th>Dept</th><th>Duration</th><th>Status</th></tr></thead>
              <tbody>
                {programmes.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.code}</strong></td><td>{p.name}</td><td>{p.departmentCode}</td>
                    <td>{p.durationYears} yrs ({p.totalSemesters} sem)</td>
                    <td><span className={`admin-badge ${p.status === 'Active' ? 'active' : 'inactive'}`}>{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'branches' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input value={brCode} onChange={(e) => setBrCode(e.target.value)} placeholder="Code (e.g. CSE-AI)" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={brName} onChange={(e) => setBrName(e.target.value)} placeholder="Branch / Specialization Name" style={{ flex: 1, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={brDept} onChange={(e) => setBrDept(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="">Parent Dept</option>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
            </select>
            <input type="number" min="1" value={brCap} onChange={(e) => setBrCap(e.target.value)} style={{ width: 80, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!brCode.trim() || !brName.trim()) return;
              try {
                await api.createBranch({ code: brCode.trim().toUpperCase(), name: brName.trim(), departmentCode: brDept || departments[0]?.code || 'CSE', intakeCapacity: Number(brCap) });
                setBrCode(''); setBrName(''); notify('Branch created.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add Branch</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Branch Name</th><th>Department</th><th>Intake</th><th>Status</th></tr></thead>
              <tbody>
                {branches.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No branches configured yet.</td></tr>}
                {branches.map((b) => (
                  <tr key={b.id}><td><strong>{b.code}</strong></td><td>{b.name}</td><td>{b.departmentCode}</td><td>{b.intakeCapacity ?? '—'}</td><td><span className="admin-badge active">{b.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'batches' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input value={batCode} onChange={(e) => setBatCode(e.target.value)} placeholder="Batch (e.g. 2026-2030)" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input type="number" value={batStart} onChange={(e) => setBatStart(e.target.value)} style={{ width: 90, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input type="number" value={batEnd} onChange={(e) => setBatEnd(e.target.value)} style={{ width: 90, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!batCode.trim()) return;
              try {
                await api.createAdmissionBatch({ batchCode: batCode.trim(), admissionYear: Number(batStart), expectedGraduationYear: Number(batEnd) });
                setBatCode(''); notify('Admission batch created.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add Batch</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Batch</th><th>Admission Year</th><th>Expected Graduation</th><th>Status</th></tr></thead>
              <tbody>
                {batches.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No admission batches configured yet.</td></tr>}
                {batches.map((b) => (
                  <tr key={b.id}><td><strong>{b.batchCode}</strong></td><td>{b.admissionYear}</td><td>{b.expectedGraduationYear}</td><td><span className="admin-badge active">{b.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'curricula' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input value={curCode} onChange={(e) => setCurCode(e.target.value)} placeholder="Code (e.g. R2026-CSE)" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={curName} onChange={(e) => setCurName(e.target.value)} placeholder="Curriculum Name" style={{ flex: 1, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!curCode.trim() || !curName.trim()) return;
              try {
                await api.createCurriculum({ code: curCode.trim().toUpperCase(), name: curName.trim() });
                setCurCode(''); setCurName(''); notify('Curriculum created.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Create Curriculum</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Name</th><th>Versions</th></tr></thead>
              <tbody>
                {curricula.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No curricula defined yet.</td></tr>}
                {curricula.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.code}</strong></td><td>{c.name}</td>
                    <td>{c.versions?.length ? c.versions.map((v) => `${v.versionLabel} (${v.status}, ${v.subjects?.length || 0} subj)`).join(', ') : 'No versions yet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'semesters' && (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead><tr><th>#</th><th>Label</th><th>Study Year</th><th>Session</th><th>Status</th></tr></thead>
            <tbody>
              {semesters.map((s) => (
                <tr key={s.id}><td>{s.number}</td><td><strong>{s.label}</strong></td><td>{s.year}</td><td>{s.academicYear}</td><td><span className="admin-badge active">{s.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'sections' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <select value={secDept} onChange={(e) => setSecDept(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="">Department</option>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
            </select>
            <input value={secSem} onChange={(e) => setSecSem(e.target.value)} placeholder="Semester 1" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={secName} onChange={(e) => setSecName(e.target.value)} placeholder="Section C" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!secName.trim()) return;
              try {
                await api.createSection({ department: secDept || departments[0]?.code || 'CSE', semester: secSem, section: secName.trim() });
                setSecName(''); notify('Section created.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add Section</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Section</th><th>Semester</th><th>Department</th><th>Room</th><th>Advisor</th></tr></thead>
              <tbody>
                {sections.map((s) => (
                  <tr key={s.id}><td><strong>{s.section}</strong></td><td>{s.semester}</td><td>{s.department}</td><td>{s.room || '—'}</td><td>{s.facultyCoordinator || 'Unassigned'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'subjects' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
            <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code" style={{ width: 100, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject Name" style={{ flex: 1, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={subDept} onChange={(e) => setSubDept(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="">Dept</option>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
            </select>
            <input value={subSem} onChange={(e) => setSubSem(e.target.value)} style={{ width: 110, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <select value={subType} onChange={(e) => setSubType(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option>Theory</option><option>Laboratory</option><option>Theory + Lab</option><option>Elective</option><option>Project</option>
            </select>
            <input type="number" min="1" max="10" value={subCredits} onChange={(e) => setSubCredits(e.target.value)} style={{ width: 65, padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              if (!subCode.trim() || !subName.trim()) return;
              try {
                await api.createSubject({ code: subCode.trim().toUpperCase(), name: subName.trim(), department: subDept || departments[0]?.code || 'CSE', semester: subSem, credits: Number(subCredits), type: subType });
                setSubCode(''); setSubName(''); notify('Subject added.'); await loadAll();
              } catch (e) { notify(e.message, 'error'); }
            }}><Plus size={14} /> Add</button>
            <button className="admin-table-action-btn" onClick={handleExportSubjects}><Download size={14} /> CSV</button>
          </div>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Subject Name</th><th>Dept</th><th>Semester</th><th>Type</th><th>Credits</th><th>Status</th></tr></thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id}><td><strong>{s.code}</strong></td><td>{s.name}</td><td>{s.department}</td><td>{s.semester}</td><td>{s.type}</td><td>{s.credits}</td><td><span className="admin-badge active">{s.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'offerings' && (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead><tr><th>Subject</th><th>Dept</th><th>Semester</th><th>Session</th><th>Type</th><th>Assigned Faculty</th></tr></thead>
            <tbody>
              {offerings.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No course offerings configured yet.</td></tr>}
              {offerings.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.subjectCode}</strong> — {o.subjectName}</td>
                  <td>{o.department}</td><td>{o.semester}</td><td>{o.academicYear}</td><td>{o.type}</td>
                  <td>{o.facultyAssignments?.length > 0 ? o.facultyAssignments.map((a) => `${a.faculty?.name || 'Assigned'} (${a.section})`).join(', ') : <span style={{ color: '#d97706', fontWeight: 600 }}>Faculty assignment pending</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'promotion' && (
        <div>
          <div className="admin-card" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.9rem' }}>
            <select value={promoDept} onChange={(e) => setPromoDept(e.target.value)} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
              <option value="All">All Departments</option>
              {departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
            </select>
            <input value={promoFrom} onChange={(e) => setPromoFrom(e.target.value)} placeholder="Current Semester" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <input value={promoTo} onChange={(e) => setPromoTo(e.target.value)} placeholder="Target Semester" style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            <button className="admin-action-btn-primary" onClick={async () => {
              try {
                const res = await api.previewSemesterPromotion({ department: promoDept, semester: promoFrom, targetSemester: promoTo });
                setPromoPreview(res?.data || null);
                notify(`Preview loaded: ${res?.data?.totalCandidates ?? 0} candidate(s).`);
              } catch (e) { notify(e.message, 'error'); }
            }}><ArrowUpCircle size={14} /> Preview Promotion</button>
          </div>
          {promoPreview && (
            <div className="admin-card">
              <strong>Preview: {promoPreview.sourceSemester} → {promoPreview.targetSemester}</strong>
              <p style={{ fontSize: '0.84rem', color: '#475569' }}>
                Candidates: <strong>{promoPreview.totalCandidates}</strong> · Active/Eligible: <strong>{promoPreview.eligibleCount}</strong> · Review Required: <strong>{promoPreview.reviewRequiredCount}</strong>
              </p>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Promotion requires explicit confirmation per student and never runs automatically.</div>
            </div>
          )}
        </div>
      )}

      {subTab === 'history' && (
        <div className="admin-card">
          <h4 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 6 }}><History size={16} /> Academic &amp; Promotion Audit Trail</h4>
          {history.auditEvents?.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>No academic audit events recorded yet.</p>
          ) : (
            <ul style={{ fontSize: '0.82rem', paddingLeft: '1.2rem' }}>
              {history.auditEvents.map((ev) => (
                <li key={ev.id}><strong>{ev.action}</strong> — {ev.reason} <span style={{ color: '#64748b' }}>({ev.user}, {ev.changedAt})</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

