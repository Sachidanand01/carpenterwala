'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import styles from './join.module.css';

const TRADE_OPTIONS = [
  { id: 'carpentry', label: 'Carpenter', labelHi: 'कारपेंटर' },
  { id: 'painting', label: 'Painter', labelHi: 'पेंटर' },
  { id: 'electrical', label: 'Electrician', labelHi: 'इलेक्ट्रीशियन' },
  { id: 'plumbing', label: 'Plumber', labelHi: 'प्लंबर' },
  { id: 'AC Technician', label: 'AC Technician', labelHi: 'एसी तकनीशियन' },
  { id: 'Mason', label: 'Mason', labelHi: 'राजमिस्त्री' },
  { id: 'Welder', label: 'Welder', labelHi: 'वेल्डर' },
  { id: 'Gardener', label: 'Gardener', labelHi: 'माली' },
  { id: 'Barber', label: 'Barber', labelHi: 'नाई' },
  { id: 'Pest Control', label: 'Pest Control', labelHi: 'पेस्ट कंट्रोल' },
  { id: 'Deep Cleaning', label: 'Deep Cleaning', labelHi: 'डीप क्लीनिंग' },
  { id: 'Roofer', label: 'Roofer', labelHi: 'रूफर' },
  { id: 'Flooring Expert', label: 'Flooring Expert', labelHi: 'फ्लोरिंग एक्सपर्ट' },
  { id: 'Tank & Sump Cleaner', label: 'Tank & Sump Cleaner', labelHi: 'टैंक और संप सफाई' }
];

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

const EXPERIENCE_SUGGESTIONS = [
  { val: 2, label: '2 Years', labelHi: '2 साल' },
  { val: 5, label: '5 Years', labelHi: '5 साल' },
  { val: 8, label: '8 Years', labelHi: '8 साल' },
  { val: 12, label: '10+ Years', labelHi: '10+ साल' }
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
  content:
    'नमस्ते! मैं कारपेंटरवाला का AI सहायक हूँ। यहाँ कारीगरों को 0% कमीशन पर सीधे कस्टमर कॉल मिलते हैं।\n\nकृपया अपना पूरा नाम, काम (कारपेंटर, पेंटर, इलेक्ट्रीशियन, प्लंबर, वेल्डर, एसी तकनीशियन आदि), इलाका, 10 अंकों का मोबाइल नंबर और ईमेल बोलकर या लिखकर बताएं।',
  contentEn:
    'Welcome! I am Carpenterwala’s AI Assistant. Connect directly with customers across India with 0% commission.\n\nPlease speak or type your full name, trade (Carpenter, Painter, Electrician, Plumber, Welder, AC Technician, or any custom trade), locality, 10-digit mobile number, and email address.',
  timestamp: ''
};

/* ── Unified Monochrome SVG Glyphs (1.75px stroke, single currentColor) ── */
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

function formatTradeLabel(rawTrade) {
  if (!rawTrade) return '';
  const trimmed = String(rawTrade).trim();
  const match = TRADE_OPTIONS.find(
    (t) => t.id.toLowerCase() === trimmed.toLowerCase() || t.label.toLowerCase() === trimmed.toLowerCase()
  );
  if (match) return match.label;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export default function JoinClient() {
  const [lang, setLang] = useState('hi'); // 'hi' (Hindi/Hinglish) or 'en' (English)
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

  // UI ergonomics state (zero impact on API contracts)
  const [showAllTrades, setShowAllTrades] = useState(false);
  const [selectedQuickTab, setSelectedQuickTab] = useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [focusedFieldHint, setFocusedFieldHint] = useState('');

  const messagesViewportRef = useRef(null);
  const inputRef = useRef(null);
  const mobileToggleRef = useRef(null);
  const recognitionRef = useRef(null);
  const pollTimerRef = useRef(null);
  const handleSendMessageRef = useRef(null);
  const messagesRef = useRef(messages);
  const currentDataRef = useRef(currentData);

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

    setInputMessage('');
    setSpeechError('');
    setFocusedFieldHint('');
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
          messages: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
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
        content:
          lang === 'hi'
            ? 'माफ़ कीजिये, संदेश भेजने में समस्या हुई। कृपया दोबारा प्रयास करें।'
            : 'Sorry, there was an issue sending your message. Please try again.',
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

  // Initialize Web Speech API
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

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
          setSpeechError(
            lang === 'hi'
              ? 'कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति (Permission) दें।'
              : 'Please allow microphone access in your browser.'
          );
        } else if (event.error === 'no-speech') {
          setSpeechError(
            lang === 'hi'
              ? 'आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।'
              : 'No speech was detected. Please try again.'
          );
        } else {
          setSpeechError(
            lang === 'hi'
              ? 'माइक्रोफ़ोन त्रुटि। आप नीचे टाइप भी कर सकते हैं।'
              : 'Microphone error. You can also type below.'
          );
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
      setSpeechError(
        lang === 'hi'
          ? 'आपके ब्राउज़र में वॉइस रिकग्निशन उपलब्ध नहीं है। कृपया टाइप करें।'
          : 'Voice recognition is not supported in this browser. Please type below.'
      );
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
          recognitionRef.current.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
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
        setStatusFeedback(
          lang === 'hi'
            ? 'दस्तावेज़ अभी अपलोड नहीं हुए हैं। कृपया ऊपर दिए लिंक पर जाकर आधार कार्ड की फ़ोटो अपलोड करें।'
            : 'Documents are not uploaded yet. Open the upload link above to submit your Aadhaar card.'
        );
      }
    } catch (_) {
      setStatusFeedback(
        lang === 'hi'
          ? 'स्टेटस जांचने में समस्या हुई। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।'
          : 'Could not check status right now. Please try again in a few seconds.'
      );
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
    setFocusedFieldHint('');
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
      label: lang === 'hi' ? 'पूरा नाम' : 'Full Name',
      value: hasName ? currentData.full_name : '',
      icon: <SvgUser size={14} />,
      hint: lang === 'hi' ? 'अपना पूरा नाम लिखें या बोलें (जैसे: रमेश कुमार)' : 'Type or speak your full name (e.g. Ramesh Kumar)'
    },
    {
      key: 'trade',
      done: hasTrade,
      label: lang === 'hi' ? 'मुख्य काम' : 'Trade',
      value: hasTrade ? formatTradeLabel(currentData.trade) : '',
      icon: <SvgWrench size={14} />,
      hint: lang === 'hi' ? 'अपना काम चुनें या बोलें (जैसे: कारपेंटर, वेल्डर)' : 'Pick or speak your trade (e.g. Carpenter, Welder)'
    },
    {
      key: 'locality',
      done: hasLocality,
      label: lang === 'hi' ? 'इलाका और शहर' : 'Area & City',
      value: hasLocality
        ? [currentData.locality, currentData.city].filter(Boolean).join(', ')
        : '',
      icon: <SvgMapPin size={14} />,
      hint: lang === 'hi' ? 'अपना इलाका लिखें या बोलें (जैसे: Whitefield, Bangalore)' : 'Type or speak your locality (e.g. Whitefield, Bangalore)'
    },
    {
      key: 'phone_number',
      done: hasPhone,
      label: lang === 'hi' ? 'मोबाइल नंबर' : 'Mobile Number',
      value: hasPhone ? `+91 ${currentData.phone_number}` : '',
      icon: <SvgPhone size={14} />,
      hint: lang === 'hi' ? 'अपना 10 अंकों का मोबाइल नंबर लिखें (जैसे: 9876543210)' : 'Type or speak your 10-digit mobile number (e.g. 9876543210)'
    },
    {
      key: 'email',
      done: hasEmail,
      label: lang === 'hi' ? 'ईमेल पता' : 'Email Address',
      value: hasEmail ? currentData.email : '',
      icon: <SvgMail size={14} />,
      hint: lang === 'hi' ? 'अपना ईमेल पता लिखें (जैसे: ramesh@gmail.com)' : 'Type your email address (e.g. ramesh@gmail.com)'
    }
  ];

  const completedCount = profileFields.filter((f) => f.done).length;
  const progressPct = Math.round((completedCount / profileFields.length) * 100);
  const canReset = messages.length > 1 || completedCount > 0 || Boolean(onboardingSession);

  // Determine available quick-suggestion categories
  const quickCategories = [];
  if (!hasTrade) {
    quickCategories.push({ id: 'trade', label: lang === 'hi' ? 'काम चुनें' : 'Trade' });
  }
  if (!hasLocality) {
    quickCategories.push({ id: 'locality', label: lang === 'hi' ? 'इलाका' : 'Locality' });
  }
  if (!currentData.experience_years) {
    quickCategories.push({ id: 'experience', label: lang === 'hi' ? 'अनुभव' : 'Experience' });
  }

  const effectiveQuickTab = quickCategories.some((c) => c.id === selectedQuickTab)
    ? selectedQuickTab
    : quickCategories[0]?.id || null;

  const visibleTrades = showAllTrades ? TRADE_OPTIONS : TRADE_OPTIONS.slice(0, 6);
  const hiddenTradeCount = TRADE_OPTIONS.length - 6;

  // Dynamic helpful placeholder based on next missing field
  const nextMissingField = profileFields.find((f) => !f.done);
  const inputPlaceholder = isListening
    ? lang === 'hi'
      ? 'सुन रहे हैं... स्पष्ट बोलें...'
      : 'Listening... speak clearly...'
    : focusedFieldHint
    ? focusedFieldHint
    : nextMissingField && completedCount > 0
    ? nextMissingField.hint
    : lang === 'hi'
    ? 'नाम, काम, इलाका, मोबाइल या ईमेल लिखें...'
    : 'Type or speak name, trade, area, mobile, email...';

  const handleFieldRowClick = (field) => {
    setFocusedFieldHint(field.hint);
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
              <span className={styles.fieldPending}>
                {lang === 'hi' ? 'बाकी' : 'Needed'}
              </span>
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
                <span className={styles.fieldLabel}>
                  {lang === 'hi' ? 'अनुभव' : 'Experience'}
                </span>
                <span className={styles.fieldValue}>
                  {lang === 'hi'
                    ? `${currentData.experience_years} साल`
                    : `${currentData.experience_years} years`}
                </span>
              </span>
            </span>
          </div>
        </li>
      ) : null}
    </ul>
  );

  const renderPollStatusLabel = () => {
    if (pollStatus === 'VERIFIED') {
      return lang === 'hi' ? 'प्रोफ़ाइल 100% सत्यापित हो गई' : 'Profile verified and live';
    }
    if (pollStatus === 'EXPIRED') {
      return lang === 'hi' ? 'अपलोड लिंक की समय सीमा समाप्त' : 'Upload link expired';
    }
    return lang === 'hi'
      ? 'आधार अपलोड की प्रतीक्षा (हर 3 सेकंड में जाँच)'
      : 'Waiting for Aadhaar upload (auto-checking)';
  };

  return (
    <section className={styles.page} aria-label={lang === 'hi' ? 'प्रो ऑनबोर्डिंग' : 'Pro Onboarding'}>
      {/* Top Task Bar (Clean document flow directly under global Navbar) */}
      <div className={styles.topBand}>
        <h1 className={styles.pageTitle}>
          {lang === 'hi' ? 'वेरिफाइड प्रो बनकर जुड़ें' : 'Join as a Verified Pro'}
        </h1>
        <p className={styles.pageLead}>
          {lang === 'hi'
            ? 'बोलकर या लिखकर 5 जानकारी दें — 0% कमीशन पर सीधे ग्राहकों के कॉल पाएं।'
            : 'Speak or type 5 details to get your 0% commission profile link.'}
        </p>

        <div className={styles.topControls}>
          <div
            className={styles.langSwitch}
            role="group"
            aria-label={lang === 'hi' ? 'भाषा चुनें' : 'Choose language'}
          >
            <button
              type="button"
              onClick={() => setLang('hi')}
              aria-pressed={lang === 'hi'}
              className={`${styles.langBtn} ${lang === 'hi' ? styles.langBtnActive : ''}`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`${styles.langBtn} ${lang === 'en' ? styles.langBtnActive : ''}`}
            >
              English
            </button>
          </div>

          <Link href="/pro/login" className={styles.loginLink}>
            <span>{lang === 'hi' ? 'प्रो लॉगिन' : 'Pro Login'}</span>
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
              {lang === 'hi' ? `जानकारी: ${completedCount}/5` : `Details: ${completedCount}/5`}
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
            <span>
              {mobileDrawerOpen
                ? lang === 'hi' ? 'बंद करें' : 'Hide'
                : lang === 'hi' ? 'देखें' : 'View'}
            </span>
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
              <span>{lang === 'hi' ? 'पहले से रजिस्टर्ड हैं?' : 'Already registered?'}</span>
              <Link href="/pro/login" style={{ color: 'var(--join-accent)', fontWeight: 700 }}>
                {lang === 'hi' ? 'प्रो लॉगिन →' : 'Pro Login →'}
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
                <h2 className={styles.assistantTitle}>
                  {lang === 'hi' ? 'कारपेंटरवाला AI सहायक' : 'Carpenterwala Assistant'}
                </h2>
                <p className={styles.assistantSub}>
                  {lang === 'hi'
                    ? '0% कमीशन • हिन्दी और English वॉइस सपोर्ट'
                    : '0% commission • Hindi & English voice support'}
                </p>
              </div>
            </div>

            <div className={styles.chatHeaderRight}>
              {isListening && (
                <span className={styles.listeningTag} role="status">
                  <span className={styles.listeningDot} aria-hidden="true" />
                  <span>{lang === 'hi' ? 'सुन रहा है' : 'Listening'}</span>
                </span>
              )}

              {canReset && (
                <button
                  type="button"
                  onClick={handleStartOver}
                  className={styles.resetBtn}
                  aria-label={lang === 'hi' ? 'नई शुरुआत करें' : 'Start over'}
                >
                  <SvgRotateCcw size={13} />
                  <span>{lang === 'hi' ? 'रीसेट' : 'Reset'}</span>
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
              const content = lang === 'en' && msg.contentEn ? msg.contentEn : msg.content;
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
                              <h3 className={styles.handoffTitle}>
                                {lang === 'hi'
                                  ? 'आपकी 0% कमीशन प्रोफ़ाइल लिंक तैयार है'
                                  : 'Your 0% Commission Profile Link is Ready'}
                              </h3>
                              <p className={styles.handoffExpiry}>
                                {lang === 'hi'
                                  ? 'यह सुरक्षित लिंक 60 मिनट तक वैध है'
                                  : 'Secure upload link valid for 60 minutes'}
                              </p>
                            </div>
                          </div>

                          <div className={styles.handoffSummary}>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>
                                {lang === 'hi' ? 'नाम' : 'Name'}
                              </span>
                              <span className={styles.summaryValue}>
                                {msg.onboarding.session?.full_name || currentData.full_name}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>
                                {lang === 'hi' ? 'काम' : 'Trade'}
                              </span>
                              <span className={styles.summaryValue}>
                                {formatTradeLabel(msg.onboarding.session?.trade || currentData.trade)}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>
                                {lang === 'hi' ? 'मोबाइल' : 'Mobile'}
                              </span>
                              <span className={styles.summaryValue}>
                                +91 {msg.onboarding.session?.phone_number || currentData.phone_number}
                              </span>
                            </div>
                            <div className={styles.summaryPair}>
                              <span className={styles.summaryLabel}>
                                {lang === 'hi' ? 'इलाका' : 'Location'}
                              </span>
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
                                <span className={styles.summaryLabel}>
                                  {lang === 'hi' ? 'ईमेल' : 'Email'}
                                </span>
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
                              <span>
                                {lang === 'hi'
                                  ? 'आधार कार्ड अपलोड करें'
                                  : 'Upload Aadhaar Card'}
                              </span>
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleCopyVerifyUrl(msg.onboarding.verify_url)}
                              className={styles.copyBtn}
                            >
                              {copiedUrl ? <SvgCheck size={15} /> : <SvgCopy size={15} />}
                              <span>
                                {copiedUrl
                                  ? lang === 'hi' ? 'कॉपी हो गया' : 'Copied'
                                  : lang === 'hi' ? 'लिंक कॉपी करें' : 'Copy link'}
                              </span>
                            </button>
                          </div>

                          <p className={styles.uploadHint}>
                            {lang === 'hi'
                              ? 'बिना पासवर्ड या लॉगिन के खुलेगा • फ़ोन कैमरा से सीधे फ़ोटो अपलोड करें'
                              : 'Opens without a password • Take a photo directly from your phone camera'}
                          </p>

                          {/* Expandable QR Code (Always accessible, never clutters mobile screen) */}
                          {msg.onboarding.qr_code_url ? (
                            <details className={styles.inlineQrDetails}>
                              <summary className={styles.inlineQrSummary}>
                                <SvgQr size={15} />
                                <span>
                                  {lang === 'hi'
                                    ? 'कंप्यूटर पर हैं? फ़ोन से स्कैन करने के लिए QR कोड खोलें'
                                    : 'On a computer? Show QR code to scan with your phone'}
                                </span>
                              </summary>
                              <div className={styles.inlineQrBody}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={msg.onboarding.qr_code_url}
                                  alt={
                                    lang === 'hi'
                                      ? 'दस्तावेज़ अपलोड करने के लिए QR कोड स्कैन करें'
                                      : 'Scan QR code to upload Aadhaar document'
                                  }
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
                                <span>
                                  {isCheckingStatus
                                    ? lang === 'hi' ? 'जाँच हो रही है...' : 'Checking...'
                                    : lang === 'hi' ? 'अभी चेक करें' : 'Check status'}
                                </span>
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
                              <h4 className={styles.verifiedHeading}>
                                {lang === 'hi'
                                  ? 'बधाई हो! आपकी प्रोफ़ाइल लाइव है'
                                  : 'Your profile is now live'}
                              </h4>
                              <p className={styles.verifiedSub}>
                                {lang === 'hi'
                                  ? 'अब आपके इलाके के ग्राहक आपको सीधे 0% कमीशन पर कॉल कर सकते हैं।'
                                  : 'Customers in your area can now call you directly with 0% commission.'}
                              </p>
                              {verifiedProfile?.profile_url && (
                                <Link
                                  href={verifiedProfile.profile_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.verifiedCta}
                                >
                                  <span>
                                    {lang === 'hi'
                                      ? 'अपनी प्रोफ़ाइल देखें'
                                      : 'View public profile'}
                                  </span>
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
                  <span className={styles.quickTitle}>
                    {lang === 'hi' ? 'त्वरित विकल्प' : 'Quick options'}
                  </span>

                  {quickCategories.length > 1 && (
                    <div className={styles.quickTabs} role="tablist" aria-label="Quick option categories">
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
                          onClick={() =>
                            handleQuickChipClick(
                              lang === 'hi'
                                ? `मैं ${tr.labelHi} का काम करता हूँ`
                                : `I work as a ${tr.label}`
                            )
                          }
                          className={styles.chip}
                        >
                          {lang === 'hi' ? tr.labelHi : tr.label}
                        </button>
                      ))}

                      <button
                        type="button"
                        aria-expanded={showAllTrades}
                        onClick={() => setShowAllTrades((prev) => !prev)}
                        className={`${styles.chip} ${styles.chipMore}`}
                      >
                        {showAllTrades
                          ? lang === 'hi' ? 'कम दिखाएं' : 'Show fewer'
                          : lang === 'hi'
                          ? `+${hiddenTradeCount} और काम`
                          : `+${hiddenTradeCount} more trades`}
                      </button>
                    </div>
                    <p className={styles.quickFootnote}>
                      {lang === 'hi'
                        ? 'कोई अन्य काम? नीचे लिखकर या बोलकर बताएं।'
                        : 'Another trade? Speak or type any custom trade below.'}
                    </p>
                  </>
                )}

                {effectiveQuickTab === 'locality' && !hasLocality && (
                  <div className={styles.chipGrid}>
                    {LOCALITY_SUGGESTIONS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          handleQuickChipClick(
                            lang === 'hi'
                              ? `मैं ${loc} इलाके में काम करता हूँ`
                              : `I work in ${loc}`
                          )
                        }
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
                        onClick={() =>
                          handleQuickChipClick(
                            lang === 'hi'
                              ? `मुझे ${exp.labelHi} का अनुभव है`
                              : `I have ${exp.label} experience`
                          )
                        }
                        className={styles.chip}
                      >
                        <SvgClock size={13} />
                        <span>{lang === 'hi' ? exp.labelHi : exp.label}</span>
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
                <span>
                  {lang === 'hi' ? 'सहायक जवाब तैयार कर रहा है...' : 'Assistant is replying...'}
                </span>
              </div>
            )}
          </div>

          {/* Docked Voice & Text Composer (contained inside chatPanel, never covers site Footer) */}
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
                aria-label={
                  isListening
                    ? lang === 'hi' ? 'सुनना बंद करें' : 'Stop listening'
                    : lang === 'hi' ? 'बोलना शुरू करें' : 'Start speaking'
                }
                aria-pressed={isListening}
                className={`${styles.micBtn} ${isListening ? styles.micBtnListening : ''}`}
              >
                {isListening ? <SvgStop size={16} /> : <SvgMic size={18} />}
                <span className={styles.micBtnLabel}>
                  {isListening
                    ? lang === 'hi' ? 'रोकें' : 'Stop'
                    : lang === 'hi' ? 'बोलें' : 'Speak'}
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
                  {lang === 'hi'
                    ? 'अपनी जानकारी लिखें'
                    : 'Type your onboarding details'}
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
                  aria-label={lang === 'hi' ? 'संदेश भेजें' : 'Send message'}
                  className={styles.sendBtn}
                >
                  <SvgSend size={17} />
                </button>
              </form>
            </div>

            <div className={styles.composerMeta}>
              <span>
                {isListening
                  ? lang === 'hi'
                    ? 'माइक्रोफ़ोन चालू है • स्पष्ट बोलें'
                    : 'Microphone active • Speak clearly'
                  : lang === 'hi'
                  ? 'बोलने के लिए माइक बटन दबाएं या लिखकर भेजें'
                  : 'Press Speak for voice input or type below'}
              </span>
              <span>{lang === 'hi' ? 'वॉइस: hi-IN' : 'Voice: en-IN'}</span>
            </div>
          </div>
        </div>

        {/* Secondary Column: Desktop Live Profile Inspector & Verification Rail */}
        <aside
          className={styles.inspectorColumn}
          aria-label={lang === 'hi' ? 'प्रोफ़ाइल प्रगति' : 'Profile progress'}
        >
          {/* Card 1: Live 5-Field Draft Checklist */}
          <div className={styles.inspectorCard}>
            <div className={styles.inspectorHeader}>
              <h2 className={styles.inspectorTitle}>
                {lang === 'hi' ? 'आपकी जानकारी' : 'Profile details'}
              </h2>
              <span
                className={`${styles.progressCount} ${
                  completedCount === profileFields.length ? styles.progressCountDone : ''
                }`}
              >
                {lang === 'hi'
                  ? `${completedCount} / ${profileFields.length} पूर्ण`
                  : `${completedCount} of ${profileFields.length}`}
              </span>
            </div>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={profileFields.length}
              aria-label={lang === 'hi' ? 'ऑनबोर्डिंग प्रगति' : 'Onboarding progress'}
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
                    ? lang === 'hi' ? 'सत्यापन पूर्ण' : 'Verification complete'
                    : lang === 'hi' ? 'आधार अपलोड करें' : 'Upload Aadhaar'}
                </h2>
              </div>

              {pollStatus === 'VERIFIED' ? (
                <div className={styles.verifiedBanner}>
                  <h3 className={styles.verifiedHeading}>
                    {lang === 'hi' ? 'प्रोफ़ाइल लाइव है' : 'Your profile is live'}
                  </h3>
                  <p className={styles.verifiedSub}>
                    {lang === 'hi'
                      ? 'अब ग्राहक सीधे 0% कमीशन पर कॉल कर सकते हैं।'
                      : 'Customers can now call you directly at 0% commission.'}
                  </p>
                  {verifiedProfile?.profile_url && (
                    <Link
                      href={verifiedProfile.profile_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.verifiedCta}
                    >
                      <span>{lang === 'hi' ? 'प्रोफ़ाइल देखें' : 'View profile'}</span>
                      <SvgExternal size={14} />
                    </Link>
                  )}
                </div>
              ) : (
                <>
                  {onboardingSession.qr_code_url ? (
                    <div className={styles.inspectorQrWrap}>
                      <p className={styles.inspectorQrLabel}>
                        {lang === 'hi'
                          ? 'फ़ोन कैमरा से QR स्कैन करें'
                          : 'Scan with your phone camera'}
                      </p>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={onboardingSession.qr_code_url}
                        alt={
                          lang === 'hi'
                            ? 'दस्तावेज़ अपलोड करने के लिए QR कोड'
                            : 'QR code to upload Aadhaar document'
                        }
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
                    <span>
                      {lang === 'hi' ? 'आधार अपलोड खोलें' : 'Open Aadhaar upload'}
                    </span>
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
                      <span>
                        {isCheckingStatus
                          ? lang === 'hi' ? 'जाँच...' : 'Checking...'
                          : lang === 'hi' ? 'चेक करें' : 'Check'}
                      </span>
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
              <h2 className={styles.inspectorTitle}>
                {lang === 'hi' ? 'प्रोफ़ाइल कैसे एक्टिव होती है' : 'How activation works'}
              </h2>
              <ul className={styles.guideList}>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgMic size={14} />
                  </span>
                  <span>
                    <strong>
                      {lang === 'hi' ? '5 जानकारी साझा करें' : 'Share 5 details'}
                    </strong>
                    <span className={styles.guideCaption}>
                      {lang === 'hi'
                        ? 'नाम, काम, इलाका, मोबाइल और ईमेल बोलें या लिखें।'
                        : 'Name, trade, locality, mobile, and email by voice or text.'}
                    </span>
                  </span>
                </li>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgUpload size={14} />
                  </span>
                  <span>
                    <strong>
                      {lang === 'hi' ? 'आधार फ़ोटो अपलोड करें' : 'Upload Aadhaar photo'}
                    </strong>
                    <span className={styles.guideCaption}>
                      {lang === 'hi'
                        ? 'तुरंत मिलने वाले 1-टैप लिंक या QR कोड से।'
                        : 'Via the instant 1-tap link or QR code—no password needed.'}
                    </span>
                  </span>
                </li>
                <li className={styles.guideItem}>
                  <span className={styles.guideIcon} aria-hidden="true">
                    <SvgShieldCheck size={14} />
                  </span>
                  <span>
                    <strong>
                      {lang === 'hi' ? 'सीधे कस्टमर कॉल पाएं' : 'Get direct customer calls'}
                    </strong>
                    <span className={styles.guideCaption}>
                      {lang === 'hi'
                        ? '0% कमीशन — कोई प्लेटफ़ॉर्म शुल्क नहीं।'
                        : '0% commission with zero platform fees.'}
                    </span>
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
