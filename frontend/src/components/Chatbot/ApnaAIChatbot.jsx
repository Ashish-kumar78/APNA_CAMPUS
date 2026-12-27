import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Send,
  X,
  Maximize2,
  Minimize2,
  RotateCcw,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../services/api.js';
import './ApnaAIChatbot.css';

const MAX_HISTORY_ITEMS = 20;
const MAX_INPUT_CHARS = 600;

export default function ApnaAIChatbot({ account = null, activeTab = '', hideTrigger = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [feedbackState, setFeedbackState] = useState({});
  const [suggestions, setSuggestions] = useState([]);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const isAuthenticated = Boolean(account && account.id);
  const userRole = String(account?.role || 'guest').toLowerCase();
  const userName = account?.name || (isAuthenticated ? 'Campus User' : 'Visitor');
  const userId = account?.id || null;
  // Strictly isolated by authenticated user ID (never shared by role name!)
  const storageKey = userId ? `apna_ai_chat_v2_${userId}` : null;

  const getInitialWelcomeMessage = useCallback(
    () => ({
      role: 'assistant',
      content: isAuthenticated
        ? `Hello **${userName}**! I am **Apna AI Assistant** for GIFT Autonomous, Bhubaneswar.\n\nI provide role-scoped information strictly from your authorized account:\n• View records & schedules permitted for **${userRole.toUpperCase()}**\n• Receive clear guidance on portal workflows\n• Zero fabricated data — if a record is unavailable, I will let you know honestly.`
        : `Hello! Please **sign in to your Apna Campus account** to use Apna AI Assistant.\n\nFor security and student privacy, campus records are accessible only to authenticated users.`,
      source: 'campus-knowledge-base',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }),
    [isAuthenticated, userName, userRole],
  );

  const [messages, setMessages] = useState(() => [getInitialWelcomeMessage()]);

  // Reload isolated history whenever the authenticated user changes (prevents cross-user leakage)
  useEffect(() => {
    setLastFailedPrompt(null);
    setFeedbackState({});
    setInputMessage('');

    if (!storageKey) {
      setMessages([getInitialWelcomeMessage()]);
      return;
    }

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-MAX_HISTORY_ITEMS));
          return;
        }
      }
    } catch {
      // ignore malformed cache
    }
    setMessages([getInitialWelcomeMessage()]);
  }, [storageKey, getInitialWelcomeMessage]);

  // Persist bounded, non-sensitive message history only for authenticated user
  useEffect(() => {
    if (!storageKey) return;
    try {
      const sanitizedForStorage = messages
        .slice(-MAX_HISTORY_ITEMS)
        .filter((m) => m.source !== 'access-denied')
        .map(({ role, content, source, actionLink, time }) => ({
          role,
          content,
          source,
          actionLink,
          time,
        }));
      localStorage.setItem(storageKey, JSON.stringify(sanitizedForStorage));
    } catch {
      // ignore storage quota errors
    }
  }, [messages, storageKey]);

  // Clear in-memory chat immediately on logout or HTTP 401 session expiration
  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleClear = () => {
      setMessages([getInitialWelcomeMessage()]);
      setInputMessage('');
      setLastFailedPrompt(null);
      setFeedbackState({});
    };

    window.addEventListener('open_apna_ai_drawer', handleOpen);
    window.addEventListener('apna-campus:logout', handleClear);
    window.addEventListener('apna-campus:unauthorized', handleClear);
    return () => {
      window.removeEventListener('open_apna_ai_drawer', handleOpen);
      window.removeEventListener('apna-campus:logout', handleClear);
      window.removeEventListener('apna-campus:unauthorized', handleClear);
    };
  }, [getInitialWelcomeMessage]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [messages, loading, isOpen]);

  // Role-specific safe suggestions
  useEffect(() => {
    const tab = (activeTab || '').toLowerCase();
    if (!isAuthenticated) {
      setSuggestions([]);
      return;
    }
    if (tab.includes('attendance')) {
      setSuggestions(
        userRole === 'student'
          ? ['What is my attendance percentage?', 'Show latest campus notices']
          : ['Which students have attendance below 75%?', 'How do I mark attendance?'],
      );
      return;
    }
    switch (userRole) {
      case 'student':
        setSuggestions([
          'What is my attendance percentage?',
          'Show my published marks',
          'Check my fee status',
          'Show my timetable',
          'Show my exam schedule',
          'Show my hostel complaints',
          'Show latest campus notices',
        ]);
        break;
      case 'faculty':
        setSuggestions([
          'Show my assigned subjects',
          'Show my timetable',
          'Which students have attendance below 75%?',
          'How do I mark attendance?',
          'Show latest campus notices',
        ]);
        break;
      case 'hod':
        setSuggestions([
          'Show marks pending approval',
          'How many students are in my department?',
          'Which students have attendance below 75%?',
          'Show latest campus notices',
        ]);
        break;
      case 'principal':
      case 'management':
        setSuggestions([
          'Show institutional statistics',
          'Show marks pending approval',
          'Which students have attendance below 75%?',
          'Show fee verification summary',
          'Show latest campus notices',
        ]);
        break;
      case 'accounts':
        setSuggestions(['Show fee verification summary', 'Show latest campus notices']);
        break;
      case 'warden':
      case 'hostel':
      case 'mess_manager':
        setSuggestions(['Show hostel complaint summary', 'Show latest campus notices']);
        break;
      default:
        setSuggestions(['Show latest campus notices', 'What features are available on this page?']);
    }
  }, [userRole, activeTab, isAuthenticated]);

  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend !== null ? textToSend : inputMessage).trim();
    if (!text || loading) return;

    if (!isAuthenticated) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Please sign in first to ask questions about your Apna Campus account.',
          source: 'access-denied',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    if (text.length > MAX_INPUT_CHARS) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Please shorten your question to ${MAX_INPUT_CHARS} characters or fewer.`,
          source: 'data-unavailable',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    const userMsg = {
      role: 'user',
      content: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setLastFailedPrompt(null);
    setMessages((prev) => [...prev.slice(-(MAX_HISTORY_ITEMS - 1)), userMsg]);
    setInputMessage('');
    setLoading(true);

    const historyPayload = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-6)
      .map((m) => ({ role: m.role, content: String(m.content || '').slice(0, 1000) }));

    const contextPayload = {
      page: activeTab || (typeof window !== 'undefined' ? window.location.hash.replace('#', '') : ''),
      tab: activeTab,
    };

    try {
      // Never pass `account` / role / student records — backend derives identity strictly from JWT
      const res = await api.askChatbot(text, historyPayload, contextPayload);
      if (res && res.success && res.reply) {
        setMessages((prev) => [
          ...prev.slice(-(MAX_HISTORY_ITEMS - 1)),
          {
            role: 'assistant',
            content: res.reply,
            source: res.source || 'campus-knowledge-base',
            suggestions: res.suggestions || [],
            actionLink: res.actionLink || null,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        if (Array.isArray(res.suggestions) && res.suggestions.length > 0) {
          setSuggestions(res.suggestions);
        }
      } else {
        throw new Error(res?.message || 'Unable to process your request.');
      }
    } catch (err) {
      let friendlyMsg =
        'Unable to reach the Apna Campus assistant right now. Please try again.';
      if (err?.status === 401) {
        friendlyMsg = 'Your session has expired. Please sign in again to continue.';
      } else if (err?.status === 403) {
        friendlyMsg = 'You do not have permission to perform this request.';
      } else if (err?.status === 429) {
        friendlyMsg = 'Too many requests in a short time. Please wait a moment and try again.';
      } else if (err?.status === 400 && err?.message) {
        friendlyMsg = err.message;
      }

      if (err?.status !== 401 && err?.status !== 403) {
        setLastFailedPrompt(text);
      }

      setMessages((prev) => [
        ...prev.slice(-(MAX_HISTORY_ITEMS - 1)),
        {
          role: 'assistant',
          content: friendlyMsg,
          source: 'data-unavailable',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleFeedback = (idx, type) => {
    setFeedbackState((prev) => ({ ...prev, [idx]: type }));
  };

  const handleNewConversation = () => {
    const fresh = [getInitialWelcomeMessage()];
    setMessages(fresh);
    setLastFailedPrompt(null);
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
  };

  const handleActionNavigation = (actionLink) => {
    if (!actionLink) return;
    if (actionLink.tab) {
      window.dispatchEvent(
        new CustomEvent('switch_campus_tab', { detail: { tab: actionLink.tab } }),
      );
    }
    if (actionLink.page && typeof window !== 'undefined') {
      window.location.hash = actionLink.page;
    }
    setIsOpen(false);
  };

  // Safe pure-JSX markdown rendering (plain React elements only, no raw HTML sinks)
  const renderInlineFormatting = (text) => {
    const parts = String(text || '').split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={pIdx}>{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  const renderFormattedContent = (content) => {
    if (!content) return null;
    const lines = String(content).split('\n');
    return (
      <div className="apna-ai-content">
        {lines.map((line, lIdx) => {
          if (!line.trim()) {
            return <div key={lIdx} style={{ height: '6px' }} />;
          }
          if (line.startsWith('• ') || line.startsWith('- ')) {
            return (
              <div key={lIdx} style={{ display: 'flex', gap: '6px', marginBottom: '3px' }}>
                <span style={{ color: '#2563eb', fontWeight: 800 }}>•</span>
                <span>{renderInlineFormatting(line.substring(2))}</span>
              </div>
            );
          }
          const numMatch = line.match(/^(\d+)\.\s+(.*)/);
          if (numMatch) {
            return (
              <div key={lIdx} style={{ display: 'flex', gap: '6px', marginBottom: '3px' }}>
                <span style={{ color: '#2563eb', fontWeight: 700, minWidth: '16px' }}>
                  {numMatch[1]}.
                </span>
                <span>{renderInlineFormatting(numMatch[2])}</span>
              </div>
            );
          }
          if (line.startsWith('### ') || line.startsWith('## ')) {
            return (
              <div
                key={lIdx}
                style={{ fontWeight: 800, fontSize: '0.94rem', margin: '8px 0 4px 0', color: '#0f172a' }}
              >
                {renderInlineFormatting(line.replace(/^#+\s*/, ''))}
              </div>
            );
          }
          return <p key={lIdx}>{renderInlineFormatting(line)}</p>;
        })}
      </div>
    );
  };

  return (
    <>
      {!isOpen && !hideTrigger && (
        <button
          className="apna-ai-floating-trigger"
          type="button"
          onClick={() => setIsOpen(true)}
          title={`Apna AI Assistant (${userRole}) • Click to view`}
          aria-label="Open Apna AI Assistant"
        >
          <div className="apna-ai-icon-container">
            <Sparkles size={22} color="#ffffff" />
            <span className="apna-ai-pulse-beacon" />
          </div>
        </button>
      )}

      {isOpen && (
        <aside
          className={`apna-ai-chat-window ${isMaximized ? 'maximized' : ''}`}
          aria-label="Apna AI Assistant Dialog"
        >
          <header className="apna-ai-header">
            <div className="apna-ai-header-brand">
              <div className="apna-ai-logo-wrap">
                <img src="/logo.png" alt="Apna Campus Logo" />
              </div>
              <div className="apna-ai-header-titles">
                <h3>
                  Apna AI Assistant <Sparkles size={14} color="#60a5fa" />
                </h3>
                <p>
                  <span className="apna-ai-status-indicator" /> Live Campus OS • {userRole.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="apna-ai-header-controls">
              <button
                className="apna-ai-header-btn"
                type="button"
                onClick={handleNewConversation}
                title="New Conversation"
                aria-label="New Conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                className="apna-ai-header-btn"
                type="button"
                onClick={() => setIsMaximized(!isMaximized)}
                title={isMaximized ? 'Restore Size' : 'Maximize Window'}
                aria-label="Maximize or Restore Window"
              >
                {isMaximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button
                className="apna-ai-header-btn"
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close Assistant"
                aria-label="Close Assistant"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div className="apna-ai-context-strip">
            <span className="apna-ai-context-badge">
              📍 {activeTab ? `On: ${activeTab}` : 'Dashboard Overview'}
            </span>
            <span className="apna-ai-user-badge">{userName}</span>
          </div>

          <div className="apna-ai-messages-container">
            {messages.map((msg, idx) => (
              <div key={idx} className={`apna-ai-msg-row ${msg.role}`}>
                <div className="apna-ai-bubble">
                  {renderFormattedContent(msg.content)}

                  {msg.source === 'campus-live-data' && (
                    <div className="apna-ai-live-badge">
                      <Check size={12} /> Verified DB Record
                    </div>
                  )}

                  {msg.source === 'data-unavailable' && (
                    <div className="apna-ai-live-badge" style={{ color: '#b45309' }}>
                      <AlertCircle size={12} /> Data unavailable
                    </div>
                  )}

                  {msg.actionLink && (
                    <button
                      className="apna-ai-action-btn"
                      type="button"
                      onClick={() => handleActionNavigation(msg.actionLink)}
                    >
                      👉 {msg.actionLink.label} <ExternalLink size={12} />
                    </button>
                  )}
                </div>

                <div className="apna-ai-msg-actions">
                  {msg.time && <span className="apna-ai-msg-time">{msg.time}</span>}
                  {msg.role === 'assistant' && (
                    <>
                      <button
                        className="apna-ai-tiny-btn"
                        type="button"
                        onClick={() => handleCopy(msg.content, idx)}
                        title="Copy response"
                      >
                        {copiedIndex === idx ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
                        {copiedIndex === idx ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        className={`apna-ai-tiny-btn ${feedbackState[idx] === 'up' ? 'active' : ''}`}
                        type="button"
                        onClick={() => handleFeedback(idx, 'up')}
                        title="Helpful response"
                      >
                        <ThumbsUp size={12} />
                      </button>
                      <button
                        className={`apna-ai-tiny-btn ${feedbackState[idx] === 'down' ? 'active' : ''}`}
                        type="button"
                        onClick={() => handleFeedback(idx, 'down')}
                        title="Not helpful"
                      >
                        <ThumbsDown size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {lastFailedPrompt && !loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', padding: '4px 0' }}>
                <button
                  type="button"
                  className="apna-ai-action-btn"
                  onClick={() => handleSendMessage(lastFailedPrompt)}
                >
                  <RefreshCw size={12} /> Retry last question
                </button>
              </div>
            )}

            {loading && (
              <div className="apna-ai-typing-indicator">
                <div className="apna-ai-dots">
                  <span className="apna-ai-dot" />
                  <span className="apna-ai-dot" />
                  <span className="apna-ai-dot" />
                </div>
                <span className="apna-ai-typing-text">Checking authorized campus records...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {suggestions.length > 0 && (
            <div className="apna-ai-suggestions-bar">
              <span className="apna-ai-suggestions-title">💡 Suggested Questions:</span>
              <div className="apna-ai-chips-scroll">
                {suggestions.map((sug, sIdx) => (
                  <button
                    key={sIdx}
                    className="apna-ai-chip"
                    type="button"
                    onClick={() => handleSendMessage(sug)}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            className="apna-ai-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <textarea
              ref={inputRef}
              className="apna-ai-input-field"
              placeholder={
                isAuthenticated
                  ? `Ask Apna AI about your ${userRole} portal...`
                  : 'Sign in to use Apna AI Assistant...'
              }
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              rows={1}
              maxLength={MAX_INPUT_CHARS}
              disabled={!isAuthenticated || loading}
            />

            <button
              className="apna-ai-send-btn"
              type="submit"
              disabled={!isAuthenticated || !inputMessage.trim() || loading}
              title="Send message (Enter)"
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
