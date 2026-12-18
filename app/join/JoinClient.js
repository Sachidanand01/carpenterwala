'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import styles from './join.module.css';
import {
  JOIN_LANGUAGES,
  TRADE_OPTIONS,
  EXPERIENCE_SUGGESTIONS,
  getJoinLanguageConfig,
  getJoinTranslation
} from './translations';

const LOCALITY_SUGGESTIONS = [
  'Whitefield',
  'Koramangala',
  'HSR Layout',
  'Indiranagar',
  'Electronic City',
  'Marathahalli',
  'Jayanagar',
  'Hebbal'
];

const INITIAL_DATA = {
  full_name: '',
  email: '',
  trade: '',
  city: '',
  locality: '',
  pincode: '',
  phone_number: '',
  experience_years: null
};

const INITIAL_WELCOME_MESSAGE = {
  id: 'welcome-1',
  role: 'assistant',
  isWelcome: true,
  content: getJoinTranslation('en').welcomeMessage,
  timestamp: ''
};

/* ── Unified Monochrome SVG Glyphs (1.75px stroke, single currentColor) ── */
function SvgGlobe({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}

function SvgMic({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </svg>
  );
}

function SvgStop({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
    </svg>
  );
}

function SvgSend({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function SvgCheck({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function SvgUser({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function SvgWrench({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
    </svg>
  );
}

function SvgMapPin({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function SvgPhone({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

function SvgMail({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function SvgClock({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function SvgShieldCheck({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SvgUpload({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function SvgCopy({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function SvgQr({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="5" height="5" x="3" y="3" rx="1" />
      <rect width="5" height="5" x="16" y="3" rx="1" />
      <rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
      <path d="M21 21v.01" />
      <path d="M12 7v3a2 2 0 0 1-2 2H7" />
      <path d="M3 12h.01" />
      <path d="M12 3h.01" />
      <path d="M12 16v.01" />
      <path d="M16 12h1" />
      <path d="M21 12v.01" />
      <path d="M12 21v-1" />
    </svg>
  );
}

function SvgRefresh({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

function SvgRotateCcw({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function SvgChevronDown({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function SvgExternal({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function SvgAlert({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function formatTradeLabel(rawTrade, langCode = 'en') {
  if (!rawTrade) return '';
  const trimmed = String(rawTrade).trim();
  const match = TRADE_OPTIONS.find(
    (t) => t.id.toLowerCase() === trimmed.toLowerCase() || t.label.toLowerCase() === trimmed.toLowerCase()
  );
  if (match) return match.labels[langCode] || match.label;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export default function JoinClient() {
  // Default to English ('en'); user can switch anytime across all 7 Indian languages
  const [lang, setLang] = useState('en');
  const [messages, setMessages] = useState([INITIAL_WELCOME_MESSAGE]);

  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState('');

  // Extracted entities state (tracks all 5 backend-required fields + optional experience/city/pincode)
  const [currentData, setCurrentData] = useState(INITIAL_DATA);

  // Onboarding session state from API
  const [onboardingSession, setOnboardingSession] = useState(null);
  const [pollStatus, setPollStatus] = useState('IDLE'); // IDLE | POLLING | VERIFIED | EXPIRED | ERROR
  const [verifiedProfile, setVerifiedProfile] = useState(null);

  // UI ergonomics state
  const [showAllTrades, setShowAllTrades] = useState(false);
  const [selectedQuickTab, setSelectedQuickTab] = useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [focusedFieldKey, setFocusedFieldKey] = useState('');

  const messagesViewportRef = useRef(null);
  const inputRef = useRef(null);
  const mobileToggleRef = useRef(null);
  const recognitionRef = useRef(null);
  const pollTimerRef = useRef(null);
  const handleSendMessageRef = useRef(null);
  const messagesRef = useRef(messages);
  const currentDataRef = useRef(currentData);

  const langConfig = getJoinLanguageConfig(lang);
  const t = getJoinTranslation(lang);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    currentDataRef.current = currentData;
  }, [currentData]);

  // Send message to AI Onboarding Chat API
  const handleSendMessage = useCallback(async (textToSend) => {
    const text = typeof textToSend === 'string' ? textToSend.trim() : inputMessage.trim();
    if (!text || isSending) return;

    const currentT = getJoinTranslation(lang);

    setInputMessage('');
    setSpeechError('');
    setFocusedFieldKey('');
    setStatusFeedback('');
    setIsSending(true);

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...messagesRef.current, userMsg];
    setMessages(updatedHistory);

    try {
      const res = await fetch('/api/ai-onboard-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          messages: updatedHistory.map((m) => ({
            role: m.role,
            content: m.isWelcome ? currentT.welcomeMessage : m.content
          })),
          current_data: currentDataRef.current,
          lang
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to process message.');
      }

      if (data.extracted_data) {
        setCurrentData((prev) => ({
          ...prev,
          ...data.extracted_data
        }));
      }

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        onboarding: data.onboarding || null
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // If onboarding details are complete, initiate session & auto-polling
      if (data.onboarding && data.onboarding.session_token) {
        setOnboardingSession(data.onboarding);
        setPollStatus('POLLING');
        setCopiedUrl(false);
      }
    } catch (err) {
      console.error('[Send Message] Error:', err);
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: currentT.sendError,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  }, [inputMessage, isSending, lang]);

  // Keep ref updated
  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  // Smoothly scroll ONLY the conversation viewport (never jumps outer page on load)
  useEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;
    if (messages.length <= 1 && !interimTranscript && !onboardingSession) return;
    viewport.scrollTo({
      top: viewport.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages, interimTranscript, onboardingSession, pollStatus, isSending]);

  // Initialize Web Speech API with selected language locale
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    const activeConfig = getJoinLanguageConfig(lang);
    const activeT = getJoinTranslation(lang);

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = activeConfig.speechLocale;

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError('');
        setInterimTranscript('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
        }

        if (final) {
          setInterimTranscript('');
          const spoken = final.trim();
          if (spoken) {
            handleSendMessageRef.current?.(spoken);
          }
        }
      };

      recognition.onerror = (event) => {
        console.warn('[WebSpeech API] Error:', event.error);
        setIsListening(false);
        setInterimTranscript('');

        if (event.error === 'not-allowed') {
          setSpeechError(activeT.speechNotAllowed);
        } else if (event.error === 'no-speech') {
          setSpeechError(activeT.speechNoSpeech);
        } else {
          setSpeechError(activeT.speechGenericError);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('[WebSpeech API] Init error:', err);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
    };
  }, [lang]);

  // Toggle Voice Recording
  const toggleSpeechRecognition = () => {
    setSpeechError('');
    const SpeechRecognition = typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

    if (!SpeechRecognition) {
      setSpeechError(t.speechUnsupported);
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
    } else {
      try {
        if (navigator?.vibrate) {
          navigator.vibrate(50);
        }
        if (recognitionRef.current) {
          recognitionRef.current.lang = langConfig.speechLocale;
          recognitionRef.current.start();
        }
      } catch (err) {
        console.warn('[Speech Start] Error:', err);
        try {
          recognitionRef.current?.abort();
          recognitionRef.current?.start();
        } catch (e2) {
          console.error('[Speech Retry] Failed:', e2);
        }
      }
    }
  };

  // Handle language change cleanly (clears stale error/feedback messages in previous language)
  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    setSpeechError('');
    setStatusFeedback('');
  };

  // Quick Chips Selection helper
  const handleQuickChipClick = (text) => {
    handleSendMessage(text);
  };

  // Background Auto-polling for Onboarding Session Status
  useEffect(() => {
    if (!onboardingSession?.session_token || pollStatus !== 'POLLING') {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      return;
    }

    const checkStatus = async () => {
      try {
        const res = await fetch(`/api/onboarding/status/${onboardingSession.session_token}`);
        if (!res.ok) return;

        const data = await res.json();

        if (data.session?.status === 'VERIFIED') {
          setPollStatus('VERIFIED');
          setStatusFeedback('');
          if (data.profile) {
            setVerifiedProfile(data.profile);
          }
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        } else if (data.session?.status === 'EXPIRED') {
          setPollStatus('EXPIRED');
          setStatusFeedback('');
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        }
      } catch (err) {
        console.warn('[Auto-Poll] Warning:', err);
      }
    };

    // Immediate initial check, then poll every 3 seconds
    checkStatus();
    pollTimerRef.current = setInterval(checkStatus, 3000);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [onboardingSession?.session_token, pollStatus]);

  // Manual Status Check Trigger (accessible inline feedback instead of window.alert)
  const handleManualCheckStatus = async () => {
    if (!onboardingSession?.session_token || isCheckingStatus) return;
    setIsCheckingStatus(true);
    setStatusFeedback('');
    try {
      const res = await fetch(`/api/onboarding/status/${onboardingSession.session_token}`);
      if (!res.ok) {
        throw new Error('Status check failed');
      }
      const data = await res.json();
      if (data.session?.status === 'VERIFIED') {
        setPollStatus('VERIFIED');
        if (data.profile) setVerifiedProfile(data.profile);
      } else if (data.session?.status === 'EXPIRED') {
        setPollStatus('EXPIRED');
      } else {
        setStatusFeedback(t.statusPendingFeedback);
      }
    } catch (_) {
      setStatusFeedback(t.statusErrorFeedback);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  // Copy verify URL safely (only confirms after clipboard succeeds)
  const handleCopyVerifyUrl = async (url) => {
    if (!url || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch (_) {
      setCopiedUrl(false);
    }
  };

  // Reset conversation cleanly
  const handleStartOver = () => {
    if (isListening) {
      try {
        recognitionRef.current?.abort();
      } catch (_) {}
      setIsListening(false);
    }
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
    }
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setCurrentData(INITIAL_DATA);
    setOnboardingSession(null);
    setPollStatus('IDLE');
    setVerifiedProfile(null);
    setInputMessage('');
    setInterimTranscript('');
    setSpeechError('');
    setStatusFeedback('');
    setFocusedFieldKey('');
    setShowAllTrades(false);
    setSelectedQuickTab(null);
    setCopiedUrl(false);
    inputRef.current?.focus();
  };

  // Field status calculations (all 5 backend-mandatory fields)
  const hasName = Boolean(currentData.full_name && currentData.full_name.trim().length >= 2);
  const hasTrade = Boolean(currentData.trade);
  const hasLocality = Boolean(currentData.locality);
  const hasPhone = Boolean(currentData.phone_number && /^[6-9]\d{9}$/.test(currentData.phone_number));
  const hasEmail = Boolean(
    currentData.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(currentData.email).trim())
  );

  const profileFields = [
    {
      key: 'full_name',
      done: hasName,
      label: t.fieldName,
      value: hasName ? currentData.full_name : '',
      icon: <SvgUser size={14} />,
      hint: t.hintName
    },
    {
      key: 'trade',
      done: hasTrade,
      label: t.fieldTrade,
      value: hasTrade ? formatTradeLabel(currentData.trade, lang) : '',
      icon: <SvgWrench size={14} />,
      hint: t.hintTrade
    },
    {
      key: 'locality',
      done: hasLocality,
      label: t.fieldLocality,
      value: hasLocality
        ? [currentData.locality, currentData.city].filter(Boolean).join(', ')
        : '',
      icon: <SvgMapPin size={14} />,
      hint: t.hintLocality
    },
    {
      key: 'phone_number',
      done: hasPhone,
      label: t.fieldPhone,
      value: hasPhone ? `+91 ${currentData.phone_number}` : '',
      icon: <SvgPhone size={14} />,
      hint: t.hintPhone
    },
    {
      key: 'email',
      done: hasEmail,
      label: t.fieldEmail,
      value: hasEmail ? currentData.email : '',
      icon: <SvgMail size={14} />,
      hint: t.hintEmail
    }
  ];

  const completedCount = profileFields.filter((f) => f.done).length;
  const progressPct = Math.round((completedCount / profileFields.length) * 100);
  const canReset = messages.length > 1 || completedCount > 0 || Boolean(onboardingSession);

  // Determine available quick-suggestion categories
  const quickCategories = [];
  if (!hasTrade) {
    quickCategories.push({ id: 'trade', label: t.tabTrade });
  }
  if (!hasLocality) {
    quickCategories.push({ id: 'locality', label: t.tabLocality });
  }
  if (!currentData.experience_years) {
    quickCategories.push({ id: 'experience', label: t.tabExperience });
  }

  const effectiveQuickTab = quickCategories.some((c) => c.id === selectedQuickTab)
    ? selectedQuickTab
    : quickCategories[0]?.id || null;

  const visibleTrades = showAllTrades ? TRADE_OPTIONS : TRADE_OPTIONS.slice(0, 6);
  const hiddenTradeCount = TRADE_OPTIONS.length - 6;

  // Dynamic helpful placeholder based on focused or next missing field
  const focusedField = profileFields.find((f) => f.key === focusedFieldKey);
  const nextMissingField = profileFields.find((f) => !f.done);
  const inputPlaceholder = isListening
    ? t.placeholderListening
    : focusedField
    ? focusedField.hint
    : nextMissingField && completedCount > 0
    ? nextMissingField.hint
    : t.placeholderDefault;

  const handleFieldRowClick = (field) => {
    setFocusedFieldKey(field.key);
    if (field.key === 'trade' && !hasTrade) {
      setSelectedQuickTab('trade');
    } else if (field.key === 'locality' && !hasLocality) {
      setSelectedQuickTab('locality');
    }
    if (mobileDrawerOpen) {
      setMobileDrawerOpen(false);
    }
    inputRef.current?.focus();
  };

  const renderFieldChecklist = () => (
    <ul className={styles.fieldList}>
      {profileFields.map((field) => (
        <li key={field.key}>
          <button
            type="button"
            className={`${styles.fieldRowBtn} ${field.done ? styles.fieldRowDone : ''}`}
            onClick={() => handleFieldRowClick(field)}
          >
            <span className={styles.fieldLeft}>
              <span className={`${styles.fieldIcon} ${field.done ? styles.fieldIconDone : ''}`}>
                {field.done ? <SvgCheck size={13} /> : field.icon}
              </span>
              <span className={styles.fieldText}>
                <span className={styles.fieldLabel}>{field.label}</span>
                {field.done ? (
                  <span className={styles.fieldValue}>{field.value}</span>
                ) : null}
              </span>
            </span>
            {!field.done && (
              <span className={styles.fieldPending}>{t.needed}</span>
            )}
          </button>
        </li>
      ))}

      {currentData.experience_years ? (
        <li>
          <div className={`${styles.fieldRowBtn} ${styles.fieldRowDone}`} style={{ cursor: 'default' }}>
            <span className={styles.fieldLeft}>
              <span className={`${styles.fieldIcon} ${styles.fieldIconDone}`}>
                <SvgClock size={13} />
              </span>
              <span className={styles.fieldText}>
                <span className={styles.fieldLabel}>{t.fieldExperience}</span>
                <span className={styles.fieldValue}>
                  {t.expValueLabel(currentData.experience_years)}
                </span>
              </span>
            </span>
          </div>
        </li>
      ) : null}
    </ul>
  );

  const renderPollStatusLabel = () => {
    if (pollStatus === 'VERIFIED') return t.pollVerified;
    if (pollStatus === 'EXPIRED') return t.pollExpired;
    return t.pollWaiting;
  };

  return (
    <section className={styles.page} aria-label={t.pageAria}>
      {/* Top Task Bar (Clean document flow directly under global Navbar) */}
      <div className={styles.topBand}>
        <h1 className={styles.pageTitle}>{t.pageTitle}</h1>
        <p className={styles.pageLead}>{t.pageLead}</p>

        <div className={styles.topControls}>
          <div className={styles.langSelectWrap}>
            <span className={styles.langIcon} aria-hidden="true">
              <SvgGlobe size={15} />
            </span>
            <label htmlFor="join-language-select" className={styles.srOnly}>
              {t.languageLabel}
            </label>
            <select
              id="join-language-select"
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className={styles.langSelect}
              aria-label={t.languageLabel}
            >
              {JOIN_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.optionLabel}
                </option>
              ))}
            </select>
            <span className={styles.langChevron} aria-hidden="true">
              <SvgChevronDown size={14} />
            </span>
          </div>

          <Link href="/pro/login" className={styles.loginLink}>
            <span>{t.proLogin}</span>
          </Link>
        </div>
      </div>

      {/* Mobile Collapsible Progress Strip (Visible < 960px) */}
      <div className={styles.mobileDrawerWrap}>
        <button
          ref={mobileToggleRef}
          type="button"
          className={styles.mobileSummaryBtn}
          aria-expanded={mobileDrawerOpen}
          aria-controls="join-mobile-checklist"
          onClick={() => setMobileDrawerOpen((prev) => !prev)}
        >
          <span className={styles.mobileSummaryLeft}>
            <span className={styles.mobileSummaryCount}>
              {t.detailsLabel(completedCount, profileFields.length)}
            </span>
            <span className={styles.mobileTicks} aria-hidden="true">
              {profileFields.map((f) => (
                <span
                  key={f.key}
                  className={`${styles.mobileTick} ${f.done ? styles.mobileTickDone : ''}`}
                />
              ))}
            </span>
          </span>
          <span className={styles.mobileSummaryAction}>
            <span>{mobileDrawerOpen ? t.hide : t.view}</span>
            <SvgChevronDown
              size={15}
              className={`${styles.mobileChevron} ${mobileDrawerOpen ? styles.mobileChevronOpen : ''}`}
            />
          </span>
        </button>

        {mobileDrawerOpen && (
          <div id="join-mobile-checklist" className={styles.mobileDrawerBody}>
            {renderFieldChecklist()}
            <div style={{ marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid var(--join-line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--join-muted)' }}>
              <span>{t.alreadyRegistered}</span>
              <Link href="/pro/login" style={{ color: 'var(--join-accent)', fontWeight: 700 }}>
                {t.proLogin} →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Workspace */}
      <div className={styles.workspace}>
        {/* Primary Column: Conversational Worktop */}
        <div className={styles.chatPanel}>
          <div className={styles.chatHeader}>
            <div className={styles.assistantMeta}>
              <span className={styles.assistantMark} aria-hidden="true">
                <SvgMic size={16} />
              </span>
              <div>
                <h2 className={styles.assistantTitle}>{t.assistantTitle}</h2>
                <p className={styles.assistantSub}>{t.assistantSub}</p>
              </div>
            </div>

            <div className={styles.chatHeaderRight}>
              {isListening && (
                <span className={styles.listeningTag} role="status">
                  <span className={styles.listeningDot} aria-hidden="true" />
                  <span>{t.listening}</span>
                </span>
              )}

              {canReset && (
                <button
                  type="button"
                  onClick={handleStartOver}
                  className={styles.resetBtn}
                  aria-label={t.resetAria}
                >
                  <SvgRotateCcw size={13} />
                  <span>{t.reset}</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Message Feed */}
          <div
            ref={messagesViewportRef}
            className={styles.messagesViewport}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const content = msg.isWelcome ? t.welcomeMessage : msg.content;
              const hasCard = Boolean(msg.onboarding);

              return (
                <div
                  key={msg.id}
                  className={`${styles.messageRow} ${isUser ? styles.messageRowUser : ''}`}
                >
                  <div
                    className={`${styles.messageGroup} ${isUser ? styles.messageGroupUser : ''} ${
                      hasCard ? styles.messageGroupWide : ''
                    }`}
                  >
                    <div
                      className={`${styles.avatar} ${
                        isUser ? styles.avatarUser : styles.avatarAssistant
                      }`}
                      aria-hidden="true"
                    >
                      {isUser ? <SvgUser size={15} /> : <SvgShieldCheck size={15} />}
                    </div>

                    <div
                      className={`${styles.bubble} ${
                        isUser ? styles.bubbleUser : styles.bubbleAssistant
                      }`}
                    >
                      {content}

                      {/* Inline Onboarding Handoff Card */}
                      {msg.onboarding && (
                        <div className={styles.handoffCard}>
                          <div className={styles.handoffTop}>
                            <div>
                              <h3 className={styles.handoffTitle}>{t.handoffTitle}</h3>
                              <p className={styles.handoffExpiry}>{t.handoffExpiry}</p>
                            </div>
                          </div>

                          <div className={styles.handoffSummary}>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>{t.summaryName}</span>
                              <span className={styles.summaryValue}>
                                {msg.onboarding.session?.full_name || currentData.full_name}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>{t.summaryTrade}</span>
                              <span className={styles.summaryValue}>
                                {formatTradeLabel(msg.onboarding.session?.trade || currentData.trade, lang)}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>{t.summaryMobile}</span>
                              <span className={styles.summaryValue}>
                                +91 {msg.onboarding.session?.phone_number || currentData.phone_number}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>{t.summaryLocation}</span>
                              <span className={styles.summaryValue}>
                                {[
                                  msg.onboarding.session?.locality || currentData.locality,
                                  msg.onboarding.session?.city || currentData.city
                                ]
                                  .filter(Boolean)
                                  .join(', ')}
                              </span>
                            </div>
                            {(msg.onboarding.session?.email || currentData.email) ? (
                              <div className={styles.summaryPair}>
                                <span className={styles.summaryLabel}>{t.summaryEmail}</span>
                                <span className={styles.summaryValue}>
                                  {msg.onboarding.session?.email || currentData.email}
                                </span>
                              </div>
                            ) : null}
                          </div>

                          {/* Primary 1-Tap Upload CTA + Copy Link */}
                          <div className={styles.handoffActions}>
                            <Link
                              href={msg.onboarding.verify_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.primaryUploadBtn}
                            >
                              <SvgUpload size={16} />
                              <span>{t.uploadAadhaar}</span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleCopyVerifyUrl(msg.onboarding.verify_url)}
                              className={styles.copyBtn}
                            >
                              {copiedUrl ? <SvgCheck size={15} /> : <SvgCopy size={15} />}
                              <span>{copiedUrl ? t.copied : t.copyLink}</span>
                            </button>
                          </div>

                          <p className={styles.uploadHint}>{t.uploadHint}</p>

                          {/* Expandable QR Code */}
                          {msg.onboarding.qr_code_url ? (
                            <details className={styles.inlineQrDetails}>
                              <summary className={styles.inlineQrSummary}>
                                <SvgQr size={15} />
                                <span>{t.qrToggleLabel}</span>
                              </summary>
                              <div className={styles.inlineQrBody}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={msg.onboarding.qr_code_url}
                                  alt={t.qrAlt}
                                  className={styles.qrImage}
                                />
                                <span className={styles.verifyUrlText}>
                                  {msg.onboarding.verify_url}
                                </span>
                              </div>
                            </details>
                          ) : null}

                          {/* Live Auto-Polling Status Bar */}
                          <div
                            className={`${styles.pollBar} ${
                              pollStatus === 'VERIFIED'
                                ? styles.pollBarVerified
                                : pollStatus === 'EXPIRED'
                                ? styles.pollBarExpired
                                : ''
                            }`}
                          >
                            <span className={styles.pollStatusText}>
                              <span
                                className={`${styles.pollDot} ${
                                  pollStatus === 'POLLING' ? styles.pollDotPulse : ''
                                }`}
                                aria-hidden="true"
                              />
                              <span>{renderPollStatusLabel()}</span>
                            </span>

                            {pollStatus !== 'VERIFIED' && (
                              <button
                                type="button"
                                onClick={handleManualCheckStatus}
                                disabled={isCheckingStatus}
                                className={styles.checkNowBtn}
                              >
                                <SvgRefresh size={13} />
                                <span>{isCheckingStatus ? t.checking : t.checkStatus}</span>
                              </button>
                            )}
                          </div>

                          {statusFeedback && pollStatus !== 'VERIFIED' ? (
                            <p className={styles.statusFeedback} role="status">
                              {statusFeedback}
                            </p>
                          ) : null}

                          {/* Verified Celebratory Banner */}
                          {pollStatus === 'VERIFIED' && (
                            <div className={styles.verifiedBanner}>
                              <h4 className={styles.verifiedHeading}>{t.verifiedHeading}</h4>
                              <p className={styles.verifiedSub}>{t.verifiedSub}</p>
                              {verifiedProfile?.profile_url && (
                                <Link
                                  href={verifiedProfile.profile_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.verifiedCta}
                                >
                                  <span>{t.viewPublicProfile}</span>
                                  <SvgExternal size={14} />
                                </Link>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {msg.timestamp ? (
                    <span
                      className={`${styles.timestamp} ${isUser ? styles.timestampUser : ''}`}
                    >
                      {msg.timestamp}
                    </span>
                  ) : null}
                </div>
              );
            })}

            {/* Context-Aware Progressive Quick Options */}
            {!onboardingSession && quickCategories.length > 0 && (
              <div className={styles.quickBox}>
                <div className={styles.quickHeader}>
                  <span className={styles.quickTitle}>{t.quickTitle}</span>

                  {quickCategories.length > 1 && (
                    <div className={styles.quickTabs} role="tablist" aria-label={t.quickTitle}>
                      {quickCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={effectiveQuickTab === cat.id}
                          onClick={() => setSelectedQuickTab(cat.id)}
                          className={`${styles.quickTab} ${
                            effectiveQuickTab === cat.id ? styles.quickTabActive : ''
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {effectiveQuickTab === 'trade' && !hasTrade && (
                  <>
                    <div className={styles.chipGrid}>
                      {visibleTrades.map((tr) => (
                        <button
                          key={tr.id}
                          type="button"
                          disabled={isSending}
                          onClick={() => handleQuickChipClick(t.tradeChipMsg(tr))}
                          className={styles.chip}
                        >
                          {tr.labels[lang] || tr.label}
                        </button>
                      ))}

                      <button
                        type="button"
                        aria-expanded={showAllTrades}
                        onClick={() => setShowAllTrades((prev) => !prev)}
                        className={`${styles.chip} ${styles.chipMore}`}
                      >
                        {showAllTrades ? t.showFewer : t.moreTrades(hiddenTradeCount)}
                      </button>
                    </div>
                    <p className={styles.quickFootnote}>{t.customTradeFootnote}</p>
                  </>
                )}

                {effectiveQuickTab === 'locality' && !hasLocality && (
                  <div className={styles.chipGrid}>
                    {LOCALITY_SUGGESTIONS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        disabled={isSending}
                        onClick={() => handleQuickChipClick(t.localityChipMsg(loc))}
                        className={styles.chip}
                      >
                        <SvgMapPin size={13} />
                        <span>{loc}</span>
                      </button>
                    ))}
                  </div>
                )}

                {effectiveQuickTab === 'experience' && !currentData.experience_years && (
                  <div className={styles.chipGrid}>
                    {EXPERIENCE_SUGGESTIONS.map((exp) => (
                      <button
                        key={exp.val}
                        type="button"
                        disabled={isSending}
                        onClick={() => handleQuickChipClick(t.expChipMsg(exp.val, exp.isPlus))}
                        className={styles.chip}
                      >
                        <SvgClock size={13} />
                        <span>{t.expChipLabel(exp.val, exp.isPlus)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Interim Live Speech Preview */}
            {interimTranscript && (
              <div className={styles.interimBubble} role="status">
                <SvgMic size={15} />
                <span>{interimTranscript} ...</span>
              </div>
            )}

            {/* AI Processing Indicator */}
            {isSending && (
              <div className={styles.typingBubble} role="status">
                <span className={styles.typingDots} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span>{t.thinking}</span>
              </div>
            )}
          </div>

          {/* Docked Voice & Text Composer */}
          <div className={styles.composer}>
            {speechError && (
              <div className={styles.errorBanner} role="alert">
                <SvgAlert size={15} />
                <span>{speechError}</span>
              </div>
            )}

            <div className={styles.composerRow}>
              <button
                type="button"
                onClick={toggleSpeechRecognition}
                aria-label={isListening ? t.stopAria : t.speakAria}
                aria-pressed={isListening}
                className={`${styles.micBtn} ${isListening ? styles.micBtnListening : ''}`}
              >
                {isListening ? <SvgStop size={16} /> : <SvgMic size={18} />}
                <span className={styles.micBtnLabel}>
                  {isListening ? t.stop : t.speak}
                </span>
                {isListening && <span className={styles.micRing} aria-hidden="true" />}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className={styles.composerForm}
              >
                <label htmlFor="join-chat-input" className={styles.srOnly}>
                  {t.inputAria}
                </label>
                <input
                  id="join-chat-input"
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={inputPlaceholder}
                  className={styles.composerInput}
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isSending}
                  aria-label={t.sendAria}
                  className={styles.sendBtn}
                >
                  <SvgSend size={17} />
                </button>
              </form>
            </div>

            <div className={styles.composerMeta}>
              <span>{isListening ? t.helperListening : t.helperIdle}</span>
              <span>{t.voiceLocaleLabel(langConfig.speechLocale)}</span>
            </div>
          </div>
        </div>

        {/* Secondary Column: Desktop Live Profile Inspector & Verification Rail */}
        <aside className={styles.inspectorColumn} aria-label={t.profileDetailsHeading}>
          {/* Card 1: Live 5-Field Draft Checklist */}
          <div className={styles.inspectorCard}>
            <div className={styles.inspectorHeader}>
              <h2 className={styles.inspectorTitle}>{t.profileDetailsHeading}</h2>
              <span
                className={`${styles.progressCount} ${
                  completedCount === profileFields.length ? styles.progressCountDone : ''
                }`}
              >
                {t.progressCount(completedCount, profileFields.length)}
              </span>
            </div>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={profileFields.length}
              aria-label={t.profileProgressAria}
            >
              <div
                className={`${styles.progressFill} ${
                  completedCount === profileFields.length ? styles.progressFillDone : ''
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {renderFieldChecklist()}
          </div>

          {/* Card 2: Dynamic Handoff QR Panel (once ready) OR Factual 3-Step Guide */}
          {onboardingSession ? (
            <div className={styles.inspectorCard}>
              <div className={styles.inspectorHeader}>
                <h2 className={styles.inspectorTitle}>
                  {pollStatus === 'VERIFIED'
                    ? t.inspectorVerifiedHeading
                    : t.inspectorQrHeading}
                </h2>
              </div>

              {pollStatus === 'VERIFIED' ? (
                <div className={styles.verifiedBanner}>
                  <h3 className={styles.verifiedHeading}>{t.verifiedHeading}</h3>
                  <p className={styles.verifiedSub}>{t.verifiedSubShort}</p>
                  {verifiedProfile?.profile_url && (
                    <Link
                      href={verifiedProfile.profile_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.verifiedCta}
                    >
                      <span>{t.viewProfileShort}</span>
                      <SvgExternal size={14} />
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  {onboardingSession.qr_code_url ? (
                    <div className={styles.inspectorQrWrap}>
                      <p className={styles.inspectorQrLabel}>{t.inspectorQrPrompt}</p>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={onboardingSession.qr_code_url}
                        alt={t.qrAlt}
                        className={styles.qrImage}
                      />
                    </div>
                  ) : null}

                  <Link
                    href={onboardingSession.verify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.primaryUploadBtn}
                  >
                    <SvgUpload size={16} />
                    <span>{t.openAadhaarUpload}</span>
                  </Link>

                  <div
                    className={`${styles.pollBar} ${
                      pollStatus === 'EXPIRED' ? styles.pollBarExpired : ''
                    }`}
                  >
                    <span className={styles.pollStatusText}>
                      <span
                        className={`${styles.pollDot} ${
                          pollStatus === 'POLLING' ? styles.pollDotPulse : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{renderPollStatusLabel()}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleManualCheckStatus}
                      disabled={isCheckingStatus}
                      className={styles.checkNowBtn}
                    >
                      <SvgRefresh size={13} />
                      <span>{isCheckingStatus ? t.checking : t.checkShort}</span>
                    </button>
                  </div>

                  {statusFeedback ? (
                    <p className={styles.statusFeedback} role="status">
                      {statusFeedback}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className={`${styles.inspectorCard} ${styles.inspectorCardAccent}`}>
              <h2 className={styles.inspectorTitle}>{t.guideHeading}</h2>
              <ul className={styles.guideList}>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgMic size={14} />
                  </span>
                  <span>
                    <strong>{t.guideStep1Title}</strong>
                    <span className={styles.guideCaption}>{t.guideStep1Desc}</span>
                  </span>
                </li>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgUpload size={14} />
                  </span>
                  <span>
                    <strong>{t.guideStep2Title}</strong>
                    <span className={styles.guideCaption}>{t.guideStep2Desc}</span>
                  </span>
                </li>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgShieldCheck size={14} />
                  </span>
                  <span>
                    <strong>{t.guideStep3Title}</strong>
                    <span className={styles.guideCaption}>{t.guideStep3Desc}</span>
                  </span>
                </li>
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
