import { hydrateUserPreferences } from './services/userPreferencesStore.js';
import CalendarReminderModal, { clearSessionDismissal } from './components/CalendarReminderModal.jsx';
import { resolveUserId } from './services/calendarNotesStore.js';
import { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Award,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
  UsersRound,
  CreditCard,
  Home,
  Utensils,
  ChevronDown,
  ChevronUp,
  BarChart3,
  LayoutGrid,
  Building2,
  Loader2,
  HardHat,
  Wrench,
  Sun,
  Moon,
  Globe,
} from 'lucide-react'
import './App.css'
import {
  getStoredTheme,
  setTheme,
  subscribeTheme,
  THEME_MODES,
} from './services/themeStore.js';
import {
  getCurrentLanguage,
  setLanguage,
  subscribeLanguage,
  SUPPORTED_LANGUAGES,
} from './services/languageStore.js';
import AccessibilityPanel from './components/Accessibility/AccessibilityPanel.jsx'
import ScreenReaderAnnouncer from './components/Accessibility/ScreenReaderAnnouncer.jsx'
import StudentPortal from './StudentPortal.jsx'
import AdminPortal from './components/AdminPortal.jsx'
import HodPortal from './components/HodPortal.jsx'
import FacultyPortal from './components/FacultyPortal.jsx'
import AccountsPortal from './components/AccountsPortal.jsx'
import HostelPortal from './components/HostelPortal.jsx'
import CanteenPortal from './components/CanteenPortal.jsx'
import SuperAdminPortal from './components/SuperAdminPortal.jsx'
import ManagementPortal from './components/ManagementPortal.jsx'
import PrincipalPortal from './components/PrincipalPortal.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import ExamCellPortal from './components/ExamCellPortal.jsx'
import LibraryPortal from './components/LibraryPortal.jsx'
import TransportPortal from './components/TransportPortal.jsx'
import PlacementPortal from './components/PlacementPortal.jsx'
import StaffPortal from './components/StaffPortal.jsx'
import AdmissionsPortal from './components/AdmissionsPortal.jsx'
import ScholarshipPortal from './components/ScholarshipPortal.jsx'
import CampusOperationsPortal from './components/CampusOperations/CampusOperationsPortal.jsx'
import SecurityPortal from './components/SecurityPortal.jsx'
import MessManagerPortal from './components/MessManagerPortal.jsx'
import AccountActivationModal from './components/AccountActivationModal.jsx'
import ForgotPasswordModal from './components/ForgotPasswordModal.jsx'
import UniversalWhatsAppLauncher from './components/CampusConnect/UniversalWhatsAppLauncher.jsx'
import ApnaAIChatbot from './components/Chatbot/ApnaAIChatbot.jsx'
import UnifiedFloatingAssistant from './components/Common/UnifiedFloatingAssistant.jsx'
import MarksManagementModule from './marks/MarksManagementModule.jsx'
import DigitalAnswerSheetEvaluationSystem from './components/DigitalEvaluation/DigitalAnswerSheetEvaluationSystem.jsx'
import PublicTimetable from './components/PublicTimetable.jsx'
import IdCardVerificationView from './components/InternshipCell/IdCardVerificationView.jsx'
import ApnaCampusSymbol from './components/Branding/ApnaCampusSymbol.jsx'
import AccessDeniedPage from './components/Common/AccessDeniedPage.jsx'
import ComprehensiveAdmissionApplicationModal from './components/AdmissionsModules/ComprehensiveAdmissionApplicationModal.jsx'
import PublicApplicationTrackingModal from './components/AdmissionsModules/PublicApplicationTrackingModal.jsx'
import { api } from './services/api.js'
import { getActiveStudent, setActiveStudent, findStudentByQuery } from './services/studentStore.js'
import { getTimeGreeting, getGreetingDisplayName } from './utils/timeGreeting.js'

const roleCopy = {
  super_admin: { label: 'Super Admin', icon: ShieldCheck },
  management: { label: 'Management', icon: ShieldCheck },
  principal: { label: 'Principal', icon: GraduationCap },
  admin: { label: 'Admin Office', icon: ShieldCheck },
  admissions: { label: 'Admission', icon: GraduationCap },
  hod: { label: 'HOD', icon: ShieldCheck },
  faculty: { label: 'Faculty', icon: BookOpen },
  student: { label: 'Students', icon: GraduationCap },
  exam_cell: { label: 'Examination', icon: ShieldCheck },
  staff: { label: 'Staff Lab', icon: ShieldCheck },
  library: { label: 'Library', icon: BookOpen },
  placement: { label: 'Placement', icon: ShieldCheck },
  accounts: { label: 'Accounts', icon: CreditCard },
  scholarship: { label: 'Scholarship', icon: Award },
  warden: { label: 'Warden', icon: Home },
  hostel_admin: { label: 'Hostel Admin', icon: Home },
  security: { label: 'Campus Security', icon: ShieldCheck },
  transport: { label: 'Transport', icon: ShieldCheck },
  campus_operations: { label: 'Campus Operations', icon: HardHat },
  canteen: { label: 'Canteen', icon: Utensils },
  mess_manager: { label: 'Mess Manager', icon: Utensils },
  mess: { label: 'Mess Manager', icon: Utensils },
}

const demoCategories = [
  {
    id: 'admin',
    categoryCode: 'A',
    title: 'Administration',
    count: '4 Roles',
    color: '#2563eb',
    bg: '#f0f7ff',
    border: '#dbeafe',
    icon: Building2,
    roles: [
      { key: 'super_admin', label: 'Super Admin' },
      { key: 'management', label: 'Management' },
      { key: 'principal', label: 'Principal' },
      { key: 'admin', label: 'Admin Office' },
    ],
  },
  {
    id: 'academics',
    categoryCode: 'B',
    title: 'Academics',
    count: '10 Roles',
    color: '#16a34a',
    bg: '#f0fdf4',
    border: '#dcfce7',
    icon: GraduationCap,
    roles: [
      { key: 'admissions', label: 'Admission' },
      { key: 'hod', label: 'HOD' },
      { key: 'faculty', label: 'Faculty' },
      { key: 'student', label: 'Students' },
      { key: 'exam_cell', label: 'Examination' },
      { key: 'staff', label: 'Staff Lab' },
      { key: 'library', label: 'Library' },
      { key: 'placement', label: 'Placement' },
      { key: 'accounts', label: 'Accounts' },
      { key: 'scholarship', label: 'Scholarship' },
    ],
  },
  {
    id: 'services',
    categoryCode: 'C',
    title: 'Campus Services',
    count: '5 Roles',
    color: '#ea580c',
    bg: '#fff7ed',
    border: '#ffedd5',
    icon: Home,
    roles: [
      { key: 'warden', label: 'Warden' },
      { key: 'hostel_admin', label: 'Hostel Admin' },
      { key: 'security', label: 'Campus Security' },
      { key: 'transport', label: 'Transport' },
      { key: 'mess_manager', label: 'Mess Manager' },
    ],
  },
]

function App() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [account, setAccount] = useState(null)
  const [currentTheme, setCurrentTheme] = useState(() => getStoredTheme())
  const [currentLang, setCurrentLang] = useState(() => getCurrentLanguage())
  const [landingLangOpen, setLandingLangOpen] = useState(false)
  const landingLangRef = useRef(null)

  useEffect(() => {
    hydrateUserPreferences(account)
  }, [account])

  useEffect(() => {
    const unsubTheme = subscribeTheme((t) => setCurrentTheme(t))
    const unsubLang = subscribeLanguage((l) => setCurrentLang(l))
    return () => {
      if (typeof unsubTheme === 'function') unsubTheme()
      if (typeof unsubLang === 'function') unsubLang()
    }
  }, [])

  useEffect(() => {
    function handleOutside(e) {
      if (landingLangRef.current && !landingLangRef.current.contains(e.target)) {
        setLandingLangOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])
  const [error, setError] = useState('')
  const [autoFillNotice, setAutoFillNotice] = useState('')
  const [resetRequested, setResetRequested] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [expandedCategory, setExpandedCategory] = useState('admin')
  const [showDigitalEvaluation, setShowDigitalEvaluation] = useState(false)
  const [digitalEvalRole, setDigitalEvalRole] = useState('faculty')
  const [activationModalOpen, setActivationModalOpen] = useState(false)
  const [activationTokenInput, setActivationTokenInput] = useState('')
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false)
  const [showPublicTimetable, setShowPublicTimetable] = useState(false)
  const [showPublicApplyModal, setShowPublicApplyModal] = useState(false)
  const [showPublicTrackModal, setShowPublicTrackModal] = useState(false)
  const [verificationToken, setVerificationToken] = useState('')
  const [forbiddenState, setForbiddenState] = useState(null)

  function handleRoleSelect(roleKey) {
    clearUrlHash()
    setError('')
    setResetRequested(false)

    const roleLabel = roleCopy[roleKey]?.label || roleKey
    setPassword('')
    setAutoFillNotice(`Enter your assigned ${roleLabel} College ID and password to sign in.`)

    if (typeof document !== 'undefined') {
      const idInput = document.getElementById('identifier')
      if (idInput && typeof idInput.focus === 'function') {
        idInput.focus()
      }
    }
  }

  useEffect(() => {
    let isCancelled = false

    // Handle mid-session HTTP 401 unauthorized events from centralized API client
    const handleUnauthorized = (evt) => {
      if (account) clearSessionDismissal(resolveUserId(account))
      setAccount(null)
      setError(evt?.detail?.message || 'Your session has expired. Please sign in again.')
      setAutoFillNotice('')
    }

    const handleForbidden = (evt) => {
      setForbiddenState({
        message: evt?.detail?.message || 'Access denied. You do not have permission for this action.',
        endpoint: evt?.detail?.endpoint || '',
      })
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('apna-campus:unauthorized', handleUnauthorized)
      window.addEventListener('apna-campus:forbidden', handleForbidden)
    }

    // Strict backend-verified session restoration across refreshes
    const savedToken = typeof localStorage !== 'undefined' ? localStorage.getItem('collegeflow_token') : null
    if (savedToken) {
      api.getMe()
        .then((res) => {
          if (isCancelled) return
          if (res && res.user) {
            setAccount(res.user)
            try {
              localStorage.setItem('collegeflow_user', JSON.stringify(res.user))
            } catch {}
          } else {
            api.logout()
            setAccount(null)
          }
        })
        .catch(() => {
          if (isCancelled) return
          // Never grant access without backend verification
          api.logout()
          setAccount(null)
        })
    } else if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('collegeflow_user')
      localStorage.removeItem('collegeflow_role')
    }

    if (typeof window !== 'undefined') {
      const hash = window.location.hash || ''
      const search = window.location.search || ''
      const pathname = window.location.pathname || ''

      if (pathname.includes('/verify/id-card/')) {
        const tok = pathname.split('/verify/id-card/')[1]?.split('/')[0]?.split('?')[0]
        if (tok) setVerificationToken(tok)
      } else if (hash.includes('verify/id-card/')) {
        const tok = hash.split('verify/id-card/')[1]?.split('&')[0]?.split('?')[0]
        if (tok) setVerificationToken(tok)
      } else if (search.includes('verify=')) {
        const params = new URLSearchParams(search)
        const tok = params.get('verify')
        if (tok) setVerificationToken(tok)
      }

      if (hash.includes('timetable') || search.includes('timetable')) {
        setShowPublicTimetable(true)
      } else if (hash.includes('activate?token=')) {
        const tok = hash.split('activate?token=')[1]?.split('&')[0]
        if (tok) {
          setActivationTokenInput(tok)
          setActivationModalOpen(true)
        }
      } else if (search.includes('token=')) {
        const params = new URLSearchParams(search)
        const tok = params.get('token')
        if (tok) {
          setActivationTokenInput(tok)
          setActivationModalOpen(true)
        }
      }
    }

    return () => {
      isCancelled = true
      if (typeof window !== 'undefined') {
        window.removeEventListener('apna-campus:unauthorized', handleUnauthorized)
        window.removeEventListener('apna-campus:forbidden', handleForbidden)
      }
    }
  }, [])

  async function handleLogin(event) {
    if (event) event.preventDefault()
    clearUrlHash()

    try {
      localStorage.removeItem('apna_sidebar_open')
      localStorage.removeItem('apna_sidebar_collapsed')
    } catch {}

    setError('')
    setAutoFillNotice('')
    setResetRequested(false)

    if (!identifier.trim() || !password) {
      setError('Enter your College ID and password.')
      return
    }

    setIsSubmitting(true)

    try {
      const res = await api.login(identifier.trim(), password)
      if (res && res.success && res.accessToken && res.user) {
        clearSessionDismissal(resolveUserId(res.user))
        localStorage.setItem('collegeflow_token', res.accessToken)
        localStorage.setItem('collegeflow_user', JSON.stringify(res.user))
        setAccount(res.user)
        setPassword('')
        return
      }
      setError(res?.message || 'Invalid credentials. Please check your College ID and password.')
    } catch (apiErr) {
      const isNetworkOrUnavailable =
        apiErr?.name === 'TypeError' ||
        apiErr?.isTimeout ||
        /failed to fetch|networkerror|load failed|can't reach database/i.test(apiErr?.message || '')

      const displayErr = isNetworkOrUnavailable
        ? 'Authentication server is temporarily unavailable. Please verify your connection and try again.'
        : apiErr?.message || 'Invalid credentials. Please check your College ID and password.'

      setError(displayErr)
    } finally {
      setIsSubmitting(false)
    }
  }

  const clearUrlHash = () => {
    if (typeof window !== 'undefined') {
      window.location.hash = ''
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
  }

  function handleLogout() {
    if (account) clearSessionDismissal(resolveUserId(account))
    api.logout()
    clearUrlHash()
    try {
      localStorage.removeItem('collegeflow_token')
      localStorage.removeItem('collegeflow_user')
      localStorage.removeItem('collegeflow_role')
      localStorage.removeItem('apna_sidebar_open')
      localStorage.removeItem('apna_sidebar_collapsed')
    } catch {}
    setAccount(null)
    setIdentifier('')
    setPassword('')
    setError('')
    setAutoFillNotice('')
    setResetRequested(false)
  }

  // Public Timetable View (1-Click access without requiring login or authentication)
  if (showPublicTimetable) {
    return (
      <PublicTimetable
        onClose={() => {
          setShowPublicTimetable(false)
          clearUrlHash()
        }}
      />
    )
  }

  // Digital Answer Sheet Evaluation System Fullscreen Overlay
  if (showDigitalEvaluation) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 100000, background: '#090d16', overflow: 'hidden' }}>
        <DigitalAnswerSheetEvaluationSystem
          initialRole={digitalEvalRole}
          currentUser={account}
          onClose={() => setShowDigitalEvaluation(false)}
        />
      </div>
    )
  }

  // Role-based Router Guard
  if (account) {
    let portal = null
    if (account.role === 'super_admin') {
      portal = <SuperAdminPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'management') {
      portal = <ManagementPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'principal') {
      portal = <PrincipalPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'admin') {
      portal = <AdminPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'hod') {
      portal = <HodPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'faculty') {
      portal = <FacultyPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'accounts') {
      portal = <AccountsPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'scholarship') {
      portal = <ScholarshipPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'exam_cell') {
      portal = <ExamCellPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'library') {
      portal = <LibraryPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'warden' || account.role === 'hostel' || account.role === 'hostel_admin') {
      portal = <HostelPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'transport') {
      portal = <TransportPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'placement') {
      portal = <PlacementPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'staff' || account.role === 'technician' || account.role === 'lab_assistant' || account.role === 'lab_incharge' || account.role === 'lab_staff') {
      portal = <StaffPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'canteen') {
      portal = <CanteenPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'mess_manager' || account.role === 'mess') {
      portal = <MessManagerPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'campus_operations') {
      portal = <CampusOperationsPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'security' || account.role === 'security_guard') {
      portal = <SecurityPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'admissions') {
      portal = <AdmissionsPortal account={account} onLogout={handleLogout} />
    } else if (account.role === 'student') {
      portal = <StudentPortal account={account} onLogout={handleLogout} />
    }

    if (portal) {
      return (
        <ErrorBoundary>
          {forbiddenState && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 110000, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AccessDeniedPage
                message={forbiddenState.message}
                role={account?.role}
                onBack={() => setForbiddenState(null)}
                onLogout={() => {
                  setForbiddenState(null)
                  handleLogout()
                }}
              />
            </div>
          )}
          <UniversalWhatsAppLauncher account={account} hideTrigger={true} />
          <ApnaAIChatbot account={account} hideTrigger={true} />
          <UnifiedFloatingAssistant account={account} />
          <CalendarReminderModal account={account} />
          {verificationToken && (
            <IdCardVerificationView
              token={verificationToken}
              onClose={() => {
                setVerificationToken('')
                clearUrlHash()
              }}
            />
          )}
          <div key={account?.identity || account?.role || 'portal'} className="campus-portal-wrapper">
            {portal}
          </div>
        </ErrorBoundary>
      )
    }
  }

  // Otherwise render the Login Page first
  return (
    <>
      {/* Skip to Login Card for Screen Readers and Keyboard Users */}
      <a href="#main-login-card" className="skip-to-main-link">
        Skip to login form
      </a>
      <ScreenReaderAnnouncer />
      <AccessibilityPanel />
      <UniversalWhatsAppLauncher account={account} hideTrigger={true} />
      <ApnaAIChatbot account={account} hideTrigger={true} />
      <UnifiedFloatingAssistant account={account} />
      {verificationToken && (
        <IdCardVerificationView
          token={verificationToken}
          onClose={() => {
            setVerificationToken('')
            clearUrlHash()
          }}
        />
      )}
      <main className="erp-split-page">
        {/* Left hero panel (Campus photo at golden hour with dark vignette) */}
        <div className="erp-hero-panel">
          <div className="erp-hero-content">
            {/* Top brand header */}
            <header className="erp-top-brand-wrapper">
              <div className="erp-top-brand">
                <div className="erp-logo-box">
                  <ApnaCampusSymbol size={36} />
                </div>
                <div className="erp-brand-titles">
                  <span className="erp-brand-name">APNA CAMPUS</span>
                  <span className="erp-brand-tagline">AUTONOMOUS HIGHER EDUCATION PORTAL</span>
                </div>
              </div>
              <div className="erp-accreditation-chip">
                <ShieldCheck size={14} className="erp-chip-icon" />
                <span>NAAC A++ ACCREDITED</span>
              </div>
            </header>

            {/* Hero Main Content */}
            <div className="erp-hero-body">
              <div className="erp-hero-kicker">
                <span>LEARN</span>
                <span className="erp-kicker-sep">·</span>
                <span>GROW</span>
                <span className="erp-kicker-sep">·</span>
                <span>CONNECT</span>
              </div>

              <h1 className="erp-hero-title">
                A Smarter<br />
                <span className="erp-cyan-text">Campus Experience.</span>
              </h1>

              <div className="erp-hero-pills-row">
                <span>People</span>
                <span className="erp-dot">•</span>
                <span>Academics</span>
                <span className="erp-dot">•</span>
                <span>Administration</span>
                <span className="erp-dot">•</span>
                <span>Opportunities</span>
              </div>

              {/* Feature indicators with clean glass styling */}
              <div className="erp-feature-indicators">
                <div
                  className="erp-feature-item erp-feature-timetable-clickable"
                  onClick={() => setShowPublicTimetable(true)}
                  title="View Public Timetable (Direct Access)"
                >
                  <div className="erp-feature-icon-circle">
                    <Calendar size={15} />
                  </div>
                  <div className="erp-feature-text">
                    <span>Smart Timetable</span>
                  </div>
                </div>

                <div className="erp-feature-item" title="Digital Evaluations">
                  <div className="erp-feature-icon-circle">
                    <BarChart3 size={15} />
                  </div>
                  <div className="erp-feature-text">
                    <span>Digital Evaluations</span>
                  </div>
                </div>

                <div className="erp-feature-item" title="Smart Attendance">
                  <div className="erp-feature-icon-circle">
                    <UsersRound size={15} />
                  </div>
                  <div className="erp-feature-text">
                    <span>Smart Attendance</span>
                  </div>
                </div>
              </div>

              {/* Statistics row at bottom with vertical dividers */}
              <div className="erp-stats-row">
                <div className="erp-stat-col">
                  <div className="erp-stat-num">
                    2,480<span className="erp-stat-plus">+</span>
                  </div>
                  <div className="erp-stat-label">STUDENTS</div>
                </div>

                <div className="erp-stat-divider" />

                <div className="erp-stat-col">
                  <div className="erp-stat-num">
                    146<span className="erp-stat-plus">+</span>
                  </div>
                  <div className="erp-stat-label">FACULTY</div>
                </div>

                <div className="erp-stat-divider" />

                <div className="erp-stat-col">
                  <div className="erp-stat-num">18</div>
                  <div className="erp-stat-label">PROGRAMS</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right login panel: Clean White Floating Card */}
        <section className="erp-login-section" aria-label="Sign In">
          {/* Top Landing Controls: Theme Customization (Light Mode / Dark Mode) & Language Selection */}
          <div className="landing-top-controls-bar">
            {/* Theme Customization Toggle: Light Mode / Dark Mode */}
            <div className="landing-theme-toggle-group" role="radiogroup" aria-label="Theme Customization">
              <button
                type="button"
                className={`landing-theme-btn ${currentTheme === THEME_MODES.LIGHT ? 'active' : ''}`}
                onClick={() => setTheme(THEME_MODES.LIGHT)}
                role="radio"
                aria-checked={currentTheme === THEME_MODES.LIGHT}
                title="Light Mode: Bright interface with clean light backgrounds and dark readable text"
              >
                <Sun size={15} />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                className={`landing-theme-btn ${currentTheme === THEME_MODES.DARK ? 'active' : ''}`}
                onClick={() => setTheme(THEME_MODES.DARK)}
                role="radio"
                aria-checked={currentTheme === THEME_MODES.DARK}
                title="Dark Mode: Dark interface with contrasting elements for comfortable viewing"
              >
                <Moon size={15} />
                <span>Dark Mode</span>
              </button>
            </div>

            {/* Language Selection Dropdown on Landing Page */}
            <div className="landing-lang-container" ref={landingLangRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="landing-lang-btn"
                onClick={() => setLandingLangOpen((prev) => !prev)}
                aria-expanded={landingLangOpen}
                aria-haspopup="true"
                title={`Language: ${SUPPORTED_LANGUAGES.find((l) => l.code === currentLang)?.nativeLabel || 'English'}`}
              >
                <Globe size={15} style={{ color: '#2563eb' }} />
                <span>{SUPPORTED_LANGUAGES.find((l) => l.code === currentLang)?.nativeLabel || 'English'}</span>
                <ChevronDown size={13} />
              </button>
              {landingLangOpen && (
                <div className="landing-lang-menu" role="menu">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const isActive = currentLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        className={`landing-lang-item ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          setLanguage(lang.code);
                          setLandingLangOpen(false);
                        }}
                        role="menuitem"
                      >
                        <span style={{ fontWeight: isActive ? 700 : 500 }}>{lang.nativeLabel}</span>
                        <span style={{ fontSize: '0.72rem', opacity: 0.7, marginLeft: '6px' }}>({lang.label})</span>
                        {isActive && <Check size={14} style={{ color: '#2563eb', marginLeft: 'auto' }} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="erp-login-card" id="main-login-card">
            <div className="erp-card-brand-header" style={{ marginBottom: '18px' }}>
              <div>
                <h2 className="erp-card-title">Welcome Back</h2>
                <p className="erp-card-subtitle">Sign in to your Apna Campus account</p>
              </div>
            </div>

            <form className="erp-login-form" onSubmit={handleLogin} noValidate>
              <div className="erp-field-group">
                <label htmlFor="identifier" className="sr-only">
                  College ID or Registration Number
                </label>
                <div className="erp-input-wrapper">
                  <UserRound className="erp-input-icon" size={17} aria-hidden="true" />
                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="College ID / Registration Number"
                    aria-label="College ID or Registration Number"
                    aria-required="true"
                    aria-invalid={Boolean(error)}
                    value={identifier}
                    onChange={(e) => { setIdentifier(e.target.value); setError(''); setAutoFillNotice(''); }}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="erp-field-group">
                <label htmlFor="password" className="sr-only">
                  Account Password
                </label>
                <div className="erp-input-wrapper">
                  <LockKeyhole className="erp-input-icon" size={17} aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Password"
                    aria-label="Account Password"
                    aria-required="true"
                    aria-invalid={Boolean(error)}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); setAutoFillNotice(''); }}
                    disabled={isSubmitting}
                    required
                  />
                  <button
                    type="button"
                    className="erp-password-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Options row */}
              <div className="erp-options-row">
                <label className="erp-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={isSubmitting}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="erp-text-link"
                  onClick={() => {
                    setError('');
                    setAutoFillNotice('');
                    setShowForgotPasswordModal(true);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {/* Feedback alert (Error or Password Reset feedback) */}
              {(error || resetRequested) && (
                <div
                  className={`erp-alert-box ${error ? 'is-error' : 'is-success'}`}
                  role="alert"
                  aria-live="polite"
                >
                  <span>{error || 'Password reset link sent to your registered college phone.'}</span>
                  <button
                    type="button"
                    className="erp-alert-close"
                    onClick={() => { setError(''); setResetRequested(false); }}
                    aria-label="Dismiss notification"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Auto-fill notification for Administration roles */}
              {autoFillNotice && (
                <div
                  className="erp-alert-box is-autofill"
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #86efac',
                    color: '#15803d',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    marginBottom: '14px',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    lineHeight: 1.4,
                  }}
                  role="status"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
                    <span style={{ fontWeight: 500 }}>{autoFillNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoFillNotice('')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#15803d',
                      cursor: 'pointer',
                      fontSize: '16px',
                      lineHeight: 1,
                      padding: '0 4px',
                    }}
                    aria-label="Dismiss notice"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Cyan-to-blue gradient login button */}
              <button
                type="submit"
                className="erp-primary-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="erp-spin" aria-hidden="true" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>

              {/* Section Divider */}
              <div className="erp-section-divider">
                <span>OR</span>
              </div>

              {/* Explore by Role Section */}
              <div className="erp-demo-section">
                <div className="erp-demo-header">
                  <h3 className="erp-demo-title">Explore by Role</h3>
                  <p className="erp-demo-subtitle">Explore the portal with different roles</p>
                </div>

                {/* 3 Category Cards */}
                <div className="erp-category-cards-grid">
                  {demoCategories.map((cat) => {
                    const CatIcon = cat.icon
                    const isExpanded = expandedCategory === cat.id
                    return (
                      <div
                        key={cat.id}
                        className={`erp-cat-card ${isExpanded ? 'active' : ''}`}
                        onClick={() => setExpandedCategory(isExpanded ? null : cat.id)}
                        role="button"
                        tabIndex={0}
                        style={{ '--cat-bg': cat.bg, '--cat-border': cat.border, '--cat-color': cat.color }}
                      >
                        <div className="erp-cat-top">
                          <div className="erp-cat-icon-box">
                            <CatIcon size={18} />
                          </div>
                          <ArrowRight size={13} className="erp-cat-arrow" />
                        </div>
                        <div className="erp-cat-bottom">
                          <strong className="erp-cat-name">{cat.categoryCode ? `${cat.categoryCode}. ` : ''}{cat.title}</strong>
                          <span className="erp-cat-count">{cat.count}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Expanded Role Selection Popover / Drawer */}
                {expandedCategory && (
                  <div className="erp-expanded-roles-drawer">
                    <div className="erp-drawer-header">
                      <span>
                        Select {demoCategories.find((c) => c.id === expandedCategory)?.categoryCode ? `${demoCategories.find((c) => c.id === expandedCategory)?.categoryCode}. ` : ''}{demoCategories.find((c) => c.id === expandedCategory)?.title} Role:
                      </span>
                      <button
                        type="button"
                        className="erp-drawer-close"
                        onClick={() => setExpandedCategory(null)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="erp-drawer-roles">
                      {demoCategories
                        .find((c) => c.id === expandedCategory)
                        ?.roles.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            className="erp-drawer-role-pill"
                            onClick={() => {
                              handleRoleSelect(r.key, expandedCategory)
                            }}
                          >
                            <span>{r.label}</span>
                            <ArrowRight size={11} />
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* University Portal Footer */}
            <footer className="erp-card-footer">
              <div className="erp-footer-links">
                <a href="#help" onClick={(e) => e.preventDefault()}>Help</a>
                <span className="erp-footer-bar">|</span>
                <a href="#privacy" onClick={(e) => e.preventDefault()}>Privacy</a>
                <span className="erp-footer-bar">|</span>
                <a href="#contact" onClick={(e) => e.preventDefault()}>Contact</a>
              </div>
              <p className="erp-footer-copyright">
                © 2026 Apna Campus
              </p>
            </footer>
          </div>
        </section>
      </main>

      {activationModalOpen && (
        <AccountActivationModal
          initialToken={activationTokenInput}
          onClose={() => setActivationModalOpen(false)}
          onActivationSuccess={(user, token) => {
            if (token) localStorage.setItem('collegeflow_token', token)
            if (user) localStorage.setItem('collegeflow_user', JSON.stringify(user))
            setAccount(user)
            setActivationModalOpen(false)
          }}
        />
      )}

      {/* Public Online Admission Application Wizard */}
      <ComprehensiveAdmissionApplicationModal
        isOpen={showPublicApplyModal}
        onClose={() => setShowPublicApplyModal(false)}
        isStaffMode={false}
        onSuccess={(appData) => {
          setShowPublicApplyModal(false)
        }}
      />

      {/* Public Application Tracking Modal */}
      <PublicApplicationTrackingModal
        isOpen={showPublicTrackModal}
        onClose={() => setShowPublicTrackModal(false)}
      />

      {/* Self-Service Forgot Password Recovery Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        initialIdentifier={identifier}
        onClose={() => setShowForgotPasswordModal(false)}
        onResetSuccess={(resetId, newPass) => {
          if (resetId) setIdentifier(resetId);
          if (newPass) setPassword(newPass);
          setAutoFillNotice('✓ Password updated! You can now click "Sign in to portal".');
        }}
      />
    </>
  )
}

function Dashboard({ account, onLogout }) {
  const { label, icon: RoleIcon } = roleCopy[account.role]

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <a className="dashboard-brand" href="#home" aria-label="Apna Campus">
          <GiftMark size={36} />
          <span>APNA CAMPUS</span>
        </a>
      </header>

      <div className="dashboard-layout">
        <aside className="dashboard-account-rail" aria-label="Signed-in account details">
          <div className="dashboard-rail-emblem"><RoleIcon size={27} /></div>
          <p className="eyebrow">CURRENT ACCOUNT</p>
          <h2>{account.name}</h2>
          <p className="dashboard-rail-detail">{account.detail}</p>
          <dl className="dashboard-rail-details">
            <div>
              <dt>{account.role === 'student' ? 'Registration number' : 'College ID'}</dt>
              <dd>{account.registrationNumber || account.identity}</dd>
            </div>
            <div><dt>Department</dt><dd>{account.department}</dd></div>
            <div><dt>Account type</dt><dd>{label}</dd></div>
          </dl>
          <div className="dashboard-rail-status"><span />Account active</div>
          <button
            type="button"
            onClick={onLogout}
            style={{
              marginTop: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.625rem 1rem',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              background: '#fff',
              color: '#e11d48',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
              width: '100%',
              transition: 'background 0.2s',
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </aside>

        <section className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div className="welcome-row">
            <div>
              <p className="eyebrow"><RoleIcon size={15} />{label}</p>
              <h1>{account.role === 'admin' ? 'Campus overview' : 'Faculty Workspace'}</h1>
              <p className="welcome-detail">{getTimeGreeting()}, {getGreetingDisplayName(account.name)}. Manage student continuous evaluation & assessments.</p>
            </div>
            <div className="today-chip"><CalendarDays size={15} /> Friday, 02 October 2026</div>
          </div>

          <section className="overview-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Academic Portal</p>
                <h2>{account.role === 'admin' ? 'Campus overview' : 'Quick metrics'}</h2>
              </div>
              <span className="live-status"><span />Academic year 2026–27</span>
            </div>
            <div className="overview-grid">
              {getOverview(account.role).map((item) => (
                <article className="overview-item" key={item.label}>
                  <div className={`overview-icon ${item.tone}`}><item.icon size={19} /></div>
                  <div className="overview-copy">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <small>{item.note}</small>
                  </div>
                  <ArrowRight size={16} className="overview-arrow" />
                </article>
              ))}
            </div>
          </section>

          {/* Full Marks Management Module embedded directly for faculty/admin */}
          <div style={{ marginTop: '0.5rem' }}>
            <MarksManagementModule initialRole="teacher" />
          </div>
        </section>
      </div>
    </main>
  )
}

function getOverview(role) {
  if (role === 'admin') {
    return [
      { icon: UsersRound, label: 'Students', value: '2,480', note: 'Across all programs', tone: 'blue' },
      { icon: GraduationCap, label: 'Faculty', value: '146', note: 'Teaching staff', tone: 'green' },
      { icon: BookOpen, label: 'Programs', value: '18', note: 'Active programs', tone: 'gold' },
    ]
  }
  if (role === 'faculty') {
    return [
      { icon: UsersRound, label: 'My students', value: '64', note: 'Across 2 sections', tone: 'blue' },
      { icon: BookOpen, label: 'Courses', value: '3', note: 'Assigned this term', tone: 'green' },
      { icon: CalendarDays, label: 'Next class', value: '10:30 AM', note: 'Data Structures · Room 204', tone: 'gold' },
    ]
  }
  return [
    { icon: BookOpen, label: 'Enrolled courses', value: '6', note: 'Semester 5', tone: 'blue' },
    { icon: CalendarDays, label: 'Next class', value: '10:30 AM', note: 'Data Structures · Room 204', tone: 'green' },
    { icon: Check, label: 'Attendance', value: '92%', note: 'This semester', tone: 'gold' },
  ]
}

function GiftMark({ size = 34 }) {
  return (
    <img
      src="/logo.png"
      alt="Apna Campus Logo"
      className="apna-campus-logo-img"
      style={{
        height: `${size}px`,
        width: 'auto',
        maxHeight: '100%',
        objectFit: 'contain',
        display: 'inline-block',
        verticalAlign: 'middle',
      }}
    />
  )
}

export default App
