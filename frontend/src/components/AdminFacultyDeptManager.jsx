import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Edit2, Download, Search, RefreshCw, UserCheck, ArrowRightLeft,
  UserX, Mail, Eye, Upload, CheckCircle2, AlertCircle, Building2, Shield, BookOpen,
} from 'lucide-react';
import { api } from '../services/api';

const EMPTY_FAC = {
  name: '', email: '', phone: '', department: '', designation: 'Assistant Professor',
  employmentType: 'Full-Time', joiningDate: '', qualification: '', specialization: '',
  experience: '', researchInterests: '', employeeId: '',
};

export function AdminFacultyPanel({ showToast, onStatsChanged }) {
  const [faculty, setFaculty] = useState([]);
  const [stats, setStats] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [designationFilter, setDesignationFilter] = useState('All');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Multi-step Registration Modal (5 steps)
  const [regOpen, setRegOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FAC);
  const [docFile, setDocFile] = useState(null);
  const [docType, setDocType] = useState('qualification_cert');
  const [submitting, setSubmitting] = useState(false);
  const [regError, setRegError] = useState('');

  // Profile / Transfer / HOD / Edit Modals
  const [viewFac, setViewFac] = useState(null);
  const [transferFac, setTransferFac] = useState(null);
  const [transferDept, setTransferDept] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [hodFac, setHodFac] = useState(null);
  const [hodDeptCode, setHodDeptCode] = useState('');
  const [hodQual, setHodQual] = useState('Ph.D');
  const [hodExp, setHodExp] = useState('10+ Years');

  const notify = (msg, type = 'success') => {
    if (showToast) showToast(msg, type);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (deptFilter !== 'All') params.department = deptFilter;
      if (statusFilter !== 'All') params.status = statusFilter;
      if (designationFilter !== 'All') params.designation = designationFilter;
      const [facRes, statsRes, deptRes] = await Promise.all([
        api.getAdminFaculty(params),
        api.getAdminFacultyStats(),
        api.getDepartments(),
      ]);
      if (facRes?.data) setFaculty(facRes.data);
      if (statsRes?.data) {
        setStats(statsRes.data);
        if (onStatsChanged) onStatsChanged(statsRes.data);
      }
      if (deptRes?.data) setDepartments(deptRes.data);
    } catch (e) {
      notify(e.message || 'Failed to load faculty directory', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, statusFilter, designationFilter]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const totalPages = Math.max(1, Math.ceil(faculty.length / PAGE_SIZE));
  const pagedFaculty = faculty.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleExportCsv = async () => {
    try {
      const res = await api.exportAdminFacultyCsv({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(deptFilter !== 'All' ? { department: deptFilter } : {}),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
      });
      if (!res?.csv) return notify('No CSV data returned', 'error');
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName || 'faculty-directory.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Faculty directory exported to CSV.');
    } catch (e) {
      notify(e.message || 'CSV export failed', 'error');
    }
  };

  const handleRegisterSubmit = async () => {
    setRegError('');
    if (!form.name.trim() || !form.email.trim() || !form.department) {
      setRegError('Full name, official email, and department are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        department: form.department,
        designation: form.designation,
        ...(form.employeeId.trim() ? { employeeId: form.employeeId.trim() } : {}),
      };
      const res = await api.createAdminFaculty(payload);
      const empId = res?.data?.employeeId;
      if (docFile && empId) {
        const reader = new FileReader();
        const dataUrl = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(docFile);
        });
        await api.uploadFacultyDocument(empId, {
          docType,
          fileName: docFile.name,
          mimeType: docFile.type || 'application/pdf',
          dataUrl,
        });
      }
      notify(`Faculty registered: ${empId}. Activation link dispatched to development mailbox.`);
      setRegOpen(false);
      setForm(EMPTY_FAC);
      setDocFile(null);
      setStep(1);
      await loadAll();
    } catch (e) {
      setRegError(e.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransfer = async () => {
    if (!transferFac || !transferDept) return;
    try {
      const res = await api.transferFacultyDepartment(transferFac.employeeId, transferDept, transferReason);
      notify(res?.message || 'Faculty transferred successfully.');
      setTransferFac(null);
      setTransferReason('');
      await loadAll();
    } catch (e) {
      notify(e.message || 'Transfer failed', 'error');
    }
  };

  const handleAssignHod = async () => {
    if (!hodFac || !hodDeptCode) return;
    try {
      const res = await api.assignHodFromFaculty({
        facultyEmployeeId: hodFac.employeeId,
        departmentCode: hodDeptCode,
        qualification: hodQual,
        experience: hodExp,
      });
      notify(res?.message || 'HOD appointed successfully.');
      setHodFac(null);
      await loadAll();
    } catch (e) {
      notify(e.message || 'HOD appointment failed', 'error');
    }
  };

  const handleToggleStatus = async (f) => {
    const isActive = String(f.status).toLowerCase() === 'active';
    const ok = window.confirm(
      isActive
        ? `Deactivate ${f.name} (${f.employeeId})? Login will be blocked while academic assignments remain preserved.`
        : `Reactivate ${f.name} (${f.employeeId})?`,
    );
    if (!ok) return;
    try {
      const res = isActive
        ? await api.deactivateFaculty(f.employeeId, 'Deactivated from Admin Portal')
        : await api.reactivateFaculty(f.employeeId);
      notify(res?.message || 'Status updated.');
      await loadAll();
    } catch (e) {
      notify(e.message || 'Status update failed', 'error');
    }
  };

  const handleResend = async (f) => {
    try {
      const res = await api.resendFacultyActivation(f.employeeId);
      notify(res?.message || 'Activation link refreshed.');
    } catch (e) {
      notify(e.message || 'Resend failed', 'error');
    }
  };

  const openViewProfile = async (f) => {
    try {
      const res = await api.getAdminFacultyById(f.employeeId);
      setViewFac(res?.data || f);
    } catch {
      setViewFac(f);
    }
  };

  return (
    <div>
      <div className="admin-view-header">
        <div>
          <h2>Faculty Management</h2>
          <p>Database-backed faculty registration, activation, transfers, HOD appointment, and academic history.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="admin-table-action-btn" onClick={loadAll} title="Refresh"><RefreshCw size={15} /></button>
          <button className="admin-table-action-btn" onClick={handleExportCsv} title="Export CSV" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '0.45rem 0.75rem' }}>
            <Download size={14} /> CSV
          </button>
          <button
            className="admin-action-btn-primary"
            onClick={() => {
              setForm({ ...EMPTY_FAC, department: departments[0]?.name || '' });
              setStep(1);
              setRegError('');
              setDocFile(null);
              setRegOpen(true);
            }}
          >
            <Plus size={15} /> Register Faculty
          </button>
        </div>
      </div>

      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
          {[
            { label: 'Total Faculty', val: stats.totalFaculty, color: '#1e3a8a' },
            { label: 'Active', val: stats.activeFaculty, color: '#059669' },
            { label: 'Inactive', val: stats.inactiveFaculty, color: '#dc2626' },
            { label: 'Pending Activation', val: stats.pendingActivation, color: '#d97706' },
          ].map((k) => (
            <div key={k.label} className="admin-card" style={{ marginBottom: 0, padding: '0.85rem 1rem' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: k.color }}>{k.val}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{k.label}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search by name, employee ID, or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: '100%', padding: '0.45rem 0.75rem 0.45rem 2rem', border: '1px solid #cbd5e1', borderRadius: 6 }}
          />
        </div>
        <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
          <option value="All">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.name}>{d.code} — {d.name}</option>)}
        </select>
        <select value={designationFilter} onChange={(e) => { setDesignationFilter(e.target.value); setPage(1); }} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
          <option value="All">All Designations</option>
          <option value="Professor">Professor</option>
          <option value="Associate Professor">Associate Professor</option>
          <option value="Assistant Professor">Assistant Professor</option>
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Faculty Name</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Assignments</th>
              <th>Activation</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={8} style={{ textAlign: 'center', padding: '1.5rem' }}>Loading faculty directory...</td></tr>}
            {!loading && pagedFaculty.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b' }}>No faculty records match the current filters.</td></tr>
            )}
            {!loading && pagedFaculty.map((f) => (
              <tr key={f.employeeId}>
                <td><strong>{f.employeeId}</strong></td>
                <td>
                  <div style={{ fontWeight: 600 }}>{f.name}</div>
                  <small style={{ color: '#64748b' }}>{f.email}</small>
                </td>
                <td>{f.department}</td>
                <td><span className="admin-badge active">{f.designation}</span></td>
                <td>{f.activeAssignmentsCount ?? 0}</td>
                <td>
                  <span className={`admin-badge ${f.accountActivated ? 'active' : 'inactive'}`}>
                    {f.accountActivated ? 'Activated' : 'Pending'}
                  </span>
                </td>
                <td>
                  <span className={`admin-badge ${String(f.status).toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                    {f.status}
                  </span>
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button className="admin-table-action-btn" title="View Profile" onClick={() => openViewProfile(f)}><Eye size={14} /></button>
                  <button className="admin-table-action-btn" title="Transfer Department" onClick={() => { setTransferFac(f); setTransferDept(''); }}><ArrowRightLeft size={14} /></button>
                  <button className="admin-table-action-btn" title="Appoint as HOD" onClick={() => { setHodFac(f); setHodDeptCode(departments[0]?.code || ''); }}><Shield size={14} /></button>
                  {!f.accountActivated && (
                    <button className="admin-table-action-btn" title="Resend Activation Link" onClick={() => handleResend(f)}><Mail size={14} /></button>
                  )}
                  <button className="admin-table-action-btn" title={String(f.status).toLowerCase() === 'active' ? 'Deactivate' : 'Reactivate'} onClick={() => handleToggleStatus(f)}>
                    {String(f.status).toLowerCase() === 'active' ? <UserX size={14} /> : <UserCheck size={14} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', fontSize: '0.82rem', color: '#64748b' }}>
        <span>Showing {pagedFaculty.length} of {faculty.length} faculty</span>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="admin-table-action-btn">Prev</button>
          <span style={{ padding: '0.35rem 0.5rem' }}>Page {page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="admin-table-action-btn">Next</button>
        </div>
      </div>

      {/* MULTI-STEP FACULTY REGISTRATION MODAL (5 STEPS) */}
      {regOpen && (
        <div className="admin-modal-overlay" onClick={() => !submitting && setRegOpen(false)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620, width: '95%' }}>
            <h3 style={{ marginTop: 0 }}>Register Faculty — Step {step} of 5</h3>
            <div style={{ display: 'flex', gap: 6, marginBottom: '1rem' }}>
              {['Personal', 'Employment', 'Academic', 'Documents', 'Review'].map((label, i) => (
                <div
                  key={label}
                  style={{
                    flex: 1, textAlign: 'center', fontSize: '0.72rem', padding: '0.3rem', borderRadius: 4,
                    background: step === i + 1 ? '#1e3a8a' : step > i + 1 ? '#dcfce7' : '#f1f5f9',
                    color: step === i + 1 ? '#fff' : step > i + 1 ? '#166534' : '#475569',
                    fontWeight: 600,
                  }}
                >
                  {i + 1}. {label}
                </div>
              ))}
            </div>

            {regError && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '0.6rem 0.75rem', borderRadius: 6, marginBottom: '0.75rem', fontSize: '0.82rem', display: 'flex', gap: 6, alignItems: 'center' }}>
                <AlertCircle size={15} /> {regError}
              </div>
            )}

            {step === 1 && (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <label>Full Name *<input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. / Prof. Full Name" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
                <label>Personal / Official Email *<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="faculty@campus.edu.in" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
                <label>Mobile Number<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 9XXXXXXXXX" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <label>Employee ID (leave blank for automatic sequence)<input type="text" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} placeholder="Auto-generated e.g. FAC-CSE-0001" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
                <label>Department *
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                    <option value="">Select Department</option>
                    {departments.map((d) => <option key={d.id} value={d.name}>{d.code} — {d.name}</option>)}
                  </select>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <label>Designation
                    <select value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                      <option>Assistant Professor</option>
                      <option>Associate Professor</option>
                      <option>Professor</option>
                    </select>
                  </label>
                  <label>Joining Date
                    <input type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
                  </label>
                </div>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <label>Highest Qualification<input type="text" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="Ph.D / M.Tech" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
                <label>Specialization<input type="text" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="AI, Systems, VLSI..." style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
                <label>Teaching Experience<input type="text" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g. 8 Years" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
              </div>
            )}

            {step === 4 && (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <label>Document Type
                  <select value={docType} onChange={(e) => setDocType(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                    <option value="qualification_cert">Qualification Certificate</option>
                    <option value="appointment_letter">Appointment Letter</option>
                    <option value="profile_photo">Profile Photograph</option>
                  </select>
                </label>
                <label style={{ border: '2px dashed #cbd5e1', borderRadius: 8, padding: '1.25rem', textAlign: 'center', cursor: 'pointer' }}>
                  <Upload size={22} style={{ color: '#1e3a8a' }} />
                  <div style={{ fontSize: '0.85rem', marginTop: 4 }}>{docFile ? docFile.name : 'Select PDF / JPG / PNG (max 5 MB)'}</div>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            )}

            {step === 5 && (
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 8, fontSize: '0.85rem', display: 'grid', gap: 4 }}>
                <div><strong>Name:</strong> {form.name}</div>
                <div><strong>Email:</strong> {form.email}</div>
                <div><strong>Phone:</strong> {form.phone || '—'}</div>
                <div><strong>Employee ID:</strong> {form.employeeId || 'Auto-generated sequence'}</div>
                <div><strong>Department:</strong> {form.department}</div>
                <div><strong>Designation:</strong> {form.designation}</div>
                <div><strong>Document:</strong> {docFile ? `${docType}: ${docFile.name}` : 'None attached'}</div>
                <div style={{ marginTop: 6, color: '#059669', display: 'flex', gap: 4, alignItems: 'center' }}>
                  <CheckCircle2 size={14} /> Single-use activation link will be sent after commit (no hardcoded password).
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
              <button className="admin-table-action-btn" disabled={submitting} onClick={() => (step === 1 ? setRegOpen(false) : setStep((s) => s - 1))}>
                {step === 1 ? 'Cancel' : 'Previous'}
              </button>
              {step < 5 ? (
                <button className="admin-action-btn-primary" onClick={() => setStep((s) => s + 1)}>Next Step</button>
              ) : (
                <button className="admin-action-btn-primary" disabled={submitting} onClick={handleRegisterSubmit}>
                  {submitting ? 'Registering...' : 'Confirm & Register Faculty'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW PROFILE MODAL */}
      {viewFac && (
        <div className="admin-modal-overlay" onClick={() => setViewFac(null)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, width: '95%' }}>
            <h3 style={{ marginTop: 0 }}>{viewFac.name} ({viewFac.employeeId})</h3>
            <div style={{ fontSize: '0.88rem', display: 'grid', gap: 4, marginBottom: '0.75rem' }}>
              <div><strong>Email:</strong> {viewFac.email}</div>
              <div><strong>Phone:</strong> {viewFac.phone || '—'}</div>
              <div><strong>Department:</strong> {viewFac.department}</div>
              <div><strong>Designation:</strong> {viewFac.designation}</div>
              <div><strong>Status:</strong> {viewFac.status} · Account: {viewFac.accountActivated ? 'Activated' : 'Pending Activation'}</div>
            </div>
            <strong>Course Assignments ({viewFac.courseAssignments?.length ?? viewFac.activeAssignmentsCount ?? 0})</strong>
            {viewFac.courseAssignments?.length > 0 ? (
              <ul style={{ fontSize: '0.82rem', paddingLeft: '1.2rem' }}>
                {viewFac.courseAssignments.map((a) => (
                  <li key={a.id}>{a.subjectCode} — {a.subjectName} ({a.semester}, {a.section}, {a.allocatedHours} hrs/wk)</li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: '0.82rem', color: '#64748b' }}>No academic offerings currently assigned.</p>
            )}
            <div style={{ textAlign: 'right' }}>
              <button className="admin-action-btn-primary" onClick={() => setViewFac(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {transferFac && (
        <div className="admin-modal-overlay" onClick={() => setTransferFac(null)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460, width: '95%' }}>
            <h3 style={{ marginTop: 0 }}>Transfer Faculty Department</h3>
            <p style={{ fontSize: '0.85rem', color: '#475569' }}>
              <strong>{transferFac.name}</strong> ({transferFac.employeeId})<br />
              Current: {transferFac.department} · Preserves employee ID &amp; {transferFac.activeAssignmentsCount ?? 0} assignment(s).
            </p>
            <label style={{ display: 'block', marginBottom: '0.6rem' }}>Destination Department
              <select value={transferDept} onChange={(e) => setTransferDept(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                <option value="">Select destination</option>
                {departments.filter((d) => d.name !== transferFac.department).map((d) => (
                  <option key={d.id} value={d.name}>{d.code} — {d.name}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'block', marginBottom: '0.9rem' }}>Transfer Reason
              <input type="text" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="Administrative requirement" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="admin-table-action-btn" onClick={() => setTransferFac(null)}>Cancel</button>
              <button className="admin-action-btn-primary" disabled={!transferDept} onClick={handleTransfer}>Confirm Transfer</button>
            </div>
          </div>
        </div>
      )}

      {/* APPOINT HOD MODAL */}
      {hodFac && (
        <div className="admin-modal-overlay" onClick={() => setHodFac(null)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460, width: '95%' }}>
            <h3 style={{ marginTop: 0 }}>Appoint as Head of Department</h3>
            <p style={{ fontSize: '0.85rem', color: '#475569' }}>
              <strong>{hodFac.name}</strong> ({hodFac.employeeId}) — existing faculty profile &amp; teaching duties remain intact.
            </p>
            <label style={{ display: 'block', marginBottom: '0.6rem' }}>Department
              <select value={hodDeptCode} onChange={(e) => setHodDeptCode(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                {departments.map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name} (Current: {d.hod})</option>)}
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.9rem' }}>
              <label>Qualification<input value={hodQual} onChange={(e) => setHodQual(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
              <label>Experience<input value={hodExp} onChange={(e) => setHodExp(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="admin-table-action-btn" onClick={() => setHodFac(null)}>Cancel</button>
              <button className="admin-action-btn-primary" disabled={!hodDeptCode} onClick={handleAssignHod}>Confirm Appointment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminDepartmentsPanel({ showToast }) {
  const [departments, setDepartments] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const notify = (msg, type = 'success') => showToast && showToast(msg, type);

  const load = useCallback(async () => {
    try {
      const res = await api.getDepartments();
      if (res?.data) setDepartments(res.data);
    } catch (e) { notify(e.message || 'Failed to load departments', 'error'); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!code.trim() || !name.trim()) return;
    try {
      await api.createDepartment({ code: code.trim().toUpperCase(), name: name.trim() });
      notify(`Department ${code.toUpperCase()} created.`);
      setCreateOpen(false); setCode(''); setName('');
      await load();
    } catch (e) { notify(e.message || 'Create failed', 'error'); }
  };

  const handleToggle = async (d) => {
    const next = d.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.updateDepartment(d.id, { status: next });
      notify(`${d.code} marked ${next}.`);
      await load();
    } catch (e) { notify(e.message || 'Update failed', 'error'); }
  };

  return (
    <div>
      <div className="admin-view-header">
        <div>
          <h2>Department Management</h2>
          <p>Live PostgreSQL department counts, activation status, and HOD governance.</p>
        </div>
        <button className="admin-action-btn-primary" onClick={() => setCreateOpen(true)}><Building2 size={15} /> Create Department</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        {departments.map((d) => (
          <div key={d.id} className="admin-card" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="admin-badge active">{d.code}</span>
              <span className={`admin-badge ${d.status === 'Active' ? 'active' : 'inactive'}`}>{d.status}</span>
            </div>
            <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem' }}>{d.name}</h3>
            <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '0.75rem' }}>HOD: <strong>{d.hod || 'Vacant'}</strong></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', background: '#f8fafc', padding: '0.6rem', borderRadius: 6, textAlign: 'center', marginBottom: '0.6rem' }}>
              <div><strong>{d.studentsCount ?? 0}</strong><div style={{ fontSize: '0.7rem', color: '#64748b' }}>Students</div></div>
              <div><strong>{d.facultyCount ?? 0}</strong><div style={{ fontSize: '0.7rem', color: '#64748b' }}>Faculty</div></div>
              <div><strong>{d.subjectsCount ?? 0}</strong><div style={{ fontSize: '0.7rem', color: '#64748b' }}>Subjects</div></div>
            </div>
            <button className="admin-table-action-btn" onClick={() => handleToggle(d)} style={{ width: '100%' }}>
              {d.status === 'Active' ? 'Deactivate Department' : 'Activate Department'}
            </button>
          </div>
        ))}
      </div>
      {createOpen && (
        <div className="admin-modal-overlay" onClick={() => setCreateOpen(false)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, width: '95%' }}>
            <h3 style={{ marginTop: 0 }}>Create Department</h3>
            <label style={{ display: 'block', marginBottom: '0.6rem' }}>Department Code *<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. AIML" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
            <label style={{ display: 'block', marginBottom: '0.9rem' }}>Department Name *<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Artificial Intelligence & ML" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="admin-table-action-btn" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button className="admin-action-btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAllocationsPanel({ showToast }) {
  const [allocations, setAllocations] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyId, setFacultyId] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [semester, setSemester] = useState('Semester 1');
  const [section, setSection] = useState('Section A');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [hours, setHours] = useState(4);
  const notify = (msg, type = 'success') => showToast && showToast(msg, type);

  const load = useCallback(async () => {
    try {
      const [facRes, deptRes, allocRes] = await Promise.all([
        api.getAdminFaculty(),
        api.getDepartments(),
        api.getHodFacultyAllocations?.() || Promise.resolve({ data: [] }),
      ]);
      if (facRes?.data) setFaculty(facRes.data);
      if (deptRes?.data) setDepartments(deptRes.data);
      if (allocRes?.data) setAllocations(allocRes.data);
    } catch (e) { notify(e.message || 'Load failed', 'error'); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAssign = async () => {
    if (!facultyId || !subjectCode.trim()) return;
    try {
      const res = await api.allocateHodFacultySubject({
        facultyId, deptCode: deptCode || departments[0]?.code || 'CSE',
        semester, section, subjectCode: subjectCode.trim().toUpperCase(),
        subjectName: subjectName.trim() || subjectCode.trim().toUpperCase(),
        allocatedHours: Number(hours) || 4,
      });
      notify(res?.message || 'Subject allocated.');
      setSubjectCode(''); setSubjectName('');
      await load();
    } catch (e) { notify(e.message || 'Allocation failed', 'error'); }
  };

  return (
    <div>
      <div className="admin-view-header">
        <div>
          <h2>Faculty Subject Allocations</h2>
          <p>Database-backed allocation connecting Faculty → Department → Semester → Section → Subject.</p>
        </div>
      </div>
      <div className="admin-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem' }}>
        <label>Faculty<select value={facultyId} onChange={(e) => setFacultyId(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}><option value="">Select</option>{faculty.filter((f) => f.status === 'Active').map((f) => <option key={f.employeeId} value={f.employeeId}>{f.name} ({f.employeeId})</option>)}</select></label>
        <label>Department<select value={deptCode} onChange={(e) => setDeptCode(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}><option value="">Select</option>{departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}</select></label>
        <label>Semester<select value={semester} onChange={(e) => setSemester(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}>{[1,2,3,4,5,6,7,8].map((n) => <option key={n}>{`Semester ${n}`}</option>)}</select></label>
        <label>Section<select value={section} onChange={(e) => setSection(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }}><option>Section A</option><option>Section B</option><option>Section C</option></select></label>
        <label>Subject Code<input value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} placeholder="CS101" style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
        <label>Subject Name<input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Programming" style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
        <label>Hrs/Wk<input type="number" min="1" max="12" value={hours} onChange={(e) => setHours(e.target.value)} style={{ width: '100%', padding: '0.45rem', border: '1px solid #cbd5e1', borderRadius: 6 }} /></label>
        <button className="admin-action-btn-primary" onClick={handleAssign}><BookOpen size={14} /> Assign</button>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead><tr><th>Faculty</th><th>Subject</th><th>Dept</th><th>Cohort</th><th>Hrs/Wk</th></tr></thead>
          <tbody>
            {allocations.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '1rem' }}>No allocations yet.</td></tr>}
            {allocations.map((a) => (
              <tr key={a.id}>
                <td><strong>{a.facultyName}</strong> ({a.facultyId})</td>
                <td>{a.subjectCode} — {a.subjectName}</td>
                <td>{a.branch}</td>
                <td>{a.semester} · {a.section}</td>
                <td>{a.allocatedHours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

