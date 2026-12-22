import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, 
  MicOff, 
  X, 
  Sparkles, 
  ShoppingBag, 
  Check, 
  AlertCircle, 
  Volume2, 
  VolumeX, 
  Plus, 
  RotateCcw,
  Globe,
  UtensilsCrossed
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useCart } from '../../context/CartContext';
import { Dish } from '../../data/menuData';
import { REGIONAL_THALIS } from '../heritage/RegionalThaliMasonry';
import { soundEffects } from '../../utils/soundEffects';
import { triggerHaptic } from '../../utils/haptics';

// TypeScript interfaces for Web Speech API
interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultListItem {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionResultItem;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventInterface extends Event {
  resultIndex: number;
  results: {
    length: number;
    item(index: number): SpeechRecognitionResultListItem;
    [index: number]: SpeechRecognitionResultListItem;
  };
}

interface SpeechRecognitionErrorEventInterface extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventInterface) => any) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventInterface) => any) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => any) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface VoiceOrderAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

const NUMBER_WORDS_MAP: Record<string, number> = {
  'one': 1, 'a': 1, 'an': 1, 'single': 1, 'ek': 1, '1': 1,
  'two': 2, 'couple': 2, 'double': 2, 'do': 2, '2': 2,
  'three': 3, 'teen': 3, '3': 3,
  'four': 4, 'char': 4, 'chaar': 4, '4': 4,
  'five': 5, 'panch': 5, 'paanch': 5, '5': 5,
  'six': 6, 'che': 6, 'chhah': 6, '6': 6,
  'seven': 7, 'saat': 7, '7': 7,
  'eight': 8, 'aath': 8, '8': 8,
  'nine': 9, 'nau': 9, '9': 9,
  'ten': 10, 'das': 10, '10': 10,
};

const FILLER_WORDS = [
  'please', 'add', 'order', 'i want', 'i need', 'give me', 'bring me', 'put in cart',
  'include', 'bhaiya', 'chahiye', 'mangwao', 'karo', 'can i get', 'i would like', 'extra',
  'also', 'plate', 'plates', 'bowl', 'bowls', 'glass', 'glasses', 'portion', 'portions',
  'serving', 'servings'
];

export const VoiceOrderAssistant: React.FC<VoiceOrderAssistantProps> = ({ isOpen, onClose }) => {
  const { dishes } = useMenu();
  const { addToCart, setIsCartOpen } = useCart();

  // Combine regular dishes with regional thalis for comprehensive voice recognition
  const allSearchableDishes = useMemo<Dish[]>(() => {
    const regionalAsDishes: Dish[] = REGIONAL_THALIS.map(thali => ({
      id: thali.id,
      name: thali.name,
      region: thali.region,
      category: ['main-course'],
      subcategory: 'Regional Thali & Platters',
      tags: ['no-onion-garlic', 'sattvic'],
      description: thali.description,
      price: thali.price,
      components: thali.katoris.map(k => ({ name: k.name, quantity: k.portion, adjustable: false })),
      hasSpiceLevel: false,
      hasSweetnessLevel: false,
      image: thali.image
    }));

    const existingIds = new Set(dishes.map(d => d.id));
    const extra = regionalAsDishes.filter(d => !existingIds.has(d.id));
    return [...dishes, ...extra];
  }, [dishes]);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<'en-IN' | 'hi-IN' | 'en-US'>('en-IN');
  const [voiceFeedbackEnabled, setVoiceFeedbackEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastConfirmationText, setLastConfirmationText] = useState<string | null>(null);
  const [matchedDish, setMatchedDish] = useState<{ dish: Dish; quantity: number } | null>(null);
  const [candidateDishes, setCandidateDishes] = useState<Dish[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Initialize SpeechRecognition and cache available Web Speech Synthesis voices
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setIsSupported(false);
    }

    if ('speechSynthesis' in window) {
      const loadVoices = () => {
        try {
          voicesRef.current = window.speechSynthesis.getVoices() || [];
        } catch {
          voicesRef.current = [];
        }
      };
      loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore cleanup error
        }
      };
    }
  }, []);

  // Text-to-Speech response via Web Speech Synthesis API
  const speakResponse = useCallback((text: string) => {
    setLastConfirmationText(text);
    if (!voiceFeedbackEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsSpeaking(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedLanguage;
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const availableVoices = voicesRef.current.length > 0
        ? voicesRef.current
        : (window.speechSynthesis.getVoices() || []);
      const exactVoice = availableVoices.find(v => v.lang.toLowerCase() === selectedLanguage.toLowerCase())
        || availableVoices.find(v => v.lang.toLowerCase().startsWith(selectedLanguage.split('-')[0].toLowerCase()));
      if (exactVoice) {
        utterance.voice = exactVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, [voiceFeedbackEnabled, selectedLanguage]);

  const speakCartConfirmation = useCallback((dish: Dish, quantity: number) => {
    const lineTotal = Math.round((Number(dish.price) || 0) * quantity);
    const confirmationText =
      selectedLanguage === 'hi-IN'
        ? `${quantity} ${dish.name} कार्ट में जोड़ दिया गया है। कुल ${lineTotal} रुपये।`
        : `Confirmed! Added ${quantity} ${dish.name} to your cart for ${lineTotal} rupees.`;
    speakResponse(confirmationText);
  }, [selectedLanguage, speakResponse]);

  // Natural Language Voice Parser
  const parseVoiceCommand = useCallback((phrase: string) => {
    if (!phrase || !phrase.trim()) return;

    const lower = phrase.toLowerCase().trim();
    const words = lower.split(/\s+/);

    // 1. Detect quantity
    let quantity = 1;
    let dishSearchWords: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const word = words[i].replace(/[^a-z0-9]/g, '');
      if (NUMBER_WORDS_MAP[word]) {
        quantity = NUMBER_WORDS_MAP[word];
      } else if (!FILLER_WORDS.includes(word) && word.length > 1) {
        dishSearchWords.push(word);
      }
    }

    const cleanedSearchPhrase = dishSearchWords.join(' ');

    if (!cleanedSearchPhrase) {
      setErrorMessage("Could not identify a dish name. Try saying 'Add 2 Masala Dosa' or 'Rajasthani Thali'.");
      return;
    }

    // 2. Score matches against current active dishes + regional thalis
    const scoredDishes = allSearchableDishes.map(dish => {
      const dishNameLower = dish.name.toLowerCase();
      let score = 0;

      // Exact full match
      if (dishNameLower === cleanedSearchPhrase) score += 100;
      // Exact substring
      else if (dishNameLower.includes(cleanedSearchPhrase)) score += 60;
      else if (cleanedSearchPhrase.includes(dishNameLower)) score += 50;

      // Word matching
      const nameTokens = dishNameLower.split(/\s+/);
      let matchedTokens = 0;
      for (const token of dishSearchWords) {
        if (nameTokens.some(nt => nt.includes(token) || token.includes(nt))) {
          matchedTokens++;
        }
      }
      score += matchedTokens * 20;

      return { dish, score };
    }).filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scoredDishes.length === 0) {
      setMatchedDish(null);
      setCandidateDishes([]);
      setErrorMessage(`No matching dish found for "${cleanedSearchPhrase}". Try another dish or check your pronunciation.`);
      speakResponse(`Sorry, I couldn't find ${cleanedSearchPhrase} on the menu.`);
      return;
    }

    const topMatch = scoredDishes[0];

    // High confidence match
    if (topMatch.score >= 50 || scoredDishes.length === 1) {
      const finalDish = topMatch.dish;
      setMatchedDish({ dish: finalDish, quantity });
      setCandidateDishes([]);
      setErrorMessage(null);

      // Add to cart directly
      addToCart({
        dishId: finalDish.id,
        name: finalDish.name,
        region: finalDish.region || 'Sattvic',
        basePrice: finalDish.price,
        quantity: quantity,
        components: [],
        specialRequest: 'Added via Voice Order'
      });

      soundEffects.playVoiceMatchChime();
      triggerHaptic('success');

      speakCartConfirmation(finalDish, quantity);
    } else {
      // Ambiguous: show multiple candidates
      setMatchedDish(null);
      setCandidateDishes(scoredDishes.slice(0, 3).map(s => s.dish));
      setErrorMessage(`Multiple matches found for "${phrase}". Tap your desired dish below:`);
      speakResponse(`Did you mean ${scoredDishes[0].dish.name}?`);
    }
  }, [allSearchableDishes, addToCart, speakCartConfirmation, speakResponse]);

  // Start listening
  const startListening = useCallback(() => {
    setErrorMessage(null);
    setTranscript('');
    setInterimTranscript('');
    setMatchedDish(null);
    setCandidateDishes([]);

    if (typeof window === 'undefined') return;
    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setIsSupported(false);
      setErrorMessage('Voice speech recognition is not supported in this browser. You can type your order below instead.');
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }

      const recognition = new SpeechRecognitionClass();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = selectedLanguage;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        soundEffects.playMicStartChime();
        triggerHaptic('light');
      };

      recognition.onresult = (event: SpeechRecognitionEventInterface) => {
        let currentInterim = '';
        let finalStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res.isFinal) {
            finalStr += res[0].transcript;
          } else {
            currentInterim += res[0].transcript;
          }
        }

        if (currentInterim) {
          setInterimTranscript(currentInterim);
        }

        if (finalStr) {
          setTranscript(finalStr);
          setInterimTranscript('');
          parseVoiceCommand(finalStr);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventInterface) => {
        console.warn('[VoiceOrder] Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setErrorMessage('Microphone access was denied. Please allow microphone permission in your browser address bar.');
        } else if (event.error === 'no-speech') {
          setErrorMessage("No speech detected. Please tap the microphone and speak clearly.");
        } else {
          setErrorMessage(`Speech recognition error (${event.error}). Please try again.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error('[VoiceOrder] Failed to start recognition:', err);
      setIsListening(false);
      setErrorMessage('Could not initiate speech recognition. Please check microphone permissions.');
    }
  }, [selectedLanguage, parseVoiceCommand]);

  // Stop listening
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  // Handle open/close
  useEffect(() => {
    if (isOpen) {
      // Auto-start listening on open
      startListening();
    } else {
      stopListening();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      setIsSpeaking(false);
    }
    return () => {
      stopListening();
    };
  }, [isOpen, startListening, stopListening]);

  // Handle manual typed order fallback
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualQuery.trim()) {
      setTranscript(manualQuery);
      parseVoiceCommand(manualQuery);
      setManualQuery('');
    }
  };

  const handleSelectCandidate = (dish: Dish) => {
    addToCart({
      dishId: dish.id,
      name: dish.name,
      region: dish.region || 'Sattvic',
      basePrice: dish.price,
      quantity: 1,
      components: [],
      specialRequest: 'Added via Voice Assistant'
    });
    setMatchedDish({ dish, quantity: 1 });
    setCandidateDishes([]);
    setErrorMessage(null);
    soundEffects.playVoiceMatchChime();
    triggerHaptic('success');
    speakCartConfirmation(dish, 1);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        {/* Backdrop click to dismiss */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-lg w-full overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-forest via-forest-dark to-charcoal p-5 text-white flex items-center justify-between border-b border-gold/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-gold/30 text-gold-light">
                <Sparkles className="w-5 h-5 text-gold-light" />
              </div>
              <div>
                <h3 className="font-yatra text-lg tracking-wide flex items-center gap-2">
                  <span>Voice Order Assistant</span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-saffron/30 text-gold-light border border-gold/30">
                    Web Speech API • 100% Free
                  </span>
                </h3>
                <p className="text-xs font-dm text-parchment-light/80">
                  Speak dishes and portions directly into your cart — zero external AI costs or API keys!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const next = !voiceFeedbackEnabled;
                  setVoiceFeedbackEnabled(next);
                  if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                  }
                }}
                title={voiceFeedbackEnabled ? 'Mute Audio Confirmation' : 'Enable Audio Confirmation'}
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                {voiceFeedbackEnabled ? <Volume2 className={`w-4 h-4 ${isSpeaking ? 'text-emerald-300 animate-pulse' : 'text-gold-light'}`} /> : <VolumeX className="w-4 h-4 text-white/40" />}
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Main Visualizer Area */}
          <div className="p-6 overflow-y-auto space-y-5 flex-grow">
            
            {/* Free Web Speech API Architecture Notice */}
            <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-[11px] font-dm flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span><strong>No Paid Keys or Cloud Subscriptions Required:</strong> Native browser-level speech synthesis and recognition.</span>
              </span>
              <span className="text-[10px] font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300 shrink-0">
                W3C Standard
              </span>
            </div>

            {/* Language Selector Bar */}
            <div className="flex items-center justify-between bg-parchment-light p-2 rounded-2xl border border-gold/20">
              <div className="flex items-center gap-2 px-2 text-xs font-dm font-semibold text-charcoal/70">
                <Globe className="w-3.5 h-3.5 text-forest" />
                <span>Recognition Language:</span>
              </div>
              <div className="flex items-center gap-1">
                {(['en-IN', 'hi-IN', 'en-US'] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      setSelectedLanguage(lang);
                      if (isListening) {
                        stopListening();
                        setTimeout(() => startListening(), 200);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-xl text-xs font-dm font-medium transition-all cursor-pointer ${
                      selectedLanguage === lang
                        ? 'bg-forest text-white font-bold shadow-xs'
                        : 'text-charcoal/70 hover:bg-gold/10'
                    }`}
                  >
                    {lang === 'en-IN' ? 'English (India)' : lang === 'hi-IN' ? 'हिन्दी (Hindi)' : 'English (US)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Central Animated Mic Orb */}
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative flex items-center justify-center">
                {/* Outer Ripple Rings when Listening */}
                {isListening && (
                  <>
                    <motion.div
                      animate={{ scale: [1, 1.45, 1], opacity: [0.6, 0.1, 0.6] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute w-32 h-32 rounded-full bg-saffron/20 border border-saffron/40"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0.2, 0.8] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                      className="absolute w-28 h-28 rounded-full bg-forest/20 border border-forest/40"
                    />
                  </>
                )}

                {/* Primary Mic Button */}
                <button
                  onClick={isListening ? stopListening : startListening}
                  className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                    isListening
                      ? 'bg-gradient-to-tr from-saffron to-amber-500 text-white ring-4 ring-saffron/30 scale-105'
                      : 'bg-gradient-to-tr from-forest to-forest-dark text-gold-light hover:scale-105 hover:shadow-2xl'
                  }`}
                >
                  {isListening ? (
                    <Mic className="w-8 h-8 animate-pulse text-white" />
                  ) : (
                    <MicOff className="w-8 h-8 text-gold-light" />
                  )}
                </button>
              </div>

              {/* Status Text & Waveform */}
              <div className="mt-4 text-center space-y-1">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-dm font-bold ${
                  isListening
                    ? 'bg-saffron-light text-saffron-dark animate-pulse border border-saffron/30'
                    : 'bg-charcoal/5 text-charcoal/70'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-saffron' : 'bg-charcoal/30'}`} />
                  {isListening ? 'Listening... Speak your order' : 'Tap microphone to speak'}
                </span>
                <p className="text-xs font-dm text-muted">
                  e.g. <span className="font-semibold text-charcoal">"Add 2 Paneer Butter Masala"</span> or <span className="font-semibold text-charcoal">"Ek Masala Dosa"</span>
                </p>
              </div>
            </div>

            {/* Live Transcript Card */}
            {(transcript || interimTranscript) && (
              <div className="p-4 rounded-2xl bg-parchment-light border border-gold/30 shadow-inner space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-muted">
                  <span>Detected Speech:</span>
                  {isListening && <span className="text-saffron font-bold animate-pulse">Transcribing...</span>}
                </div>
                <p className="font-dm text-sm text-charcoal font-semibold">
                  "{transcript || interimTranscript}"
                </p>
              </div>
            )}

            {/* Error Message Banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs font-dm text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-grow">
                  <p>{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Success Card: Matched Dish Added to Cart */}
            {matchedDish && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-dm font-bold">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Item Added to Cart!</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Qty: {matchedDish.quantity}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {matchedDish.dish.image && (
                    <img 
                      src={matchedDish.dish.image} 
                      alt={matchedDish.dish.name}
                      className="w-14 h-14 object-cover rounded-xl border border-emerald-200" 
                    />
                  )}
                  <div className="flex-grow">
                    <h4 className="font-yatra text-base text-charcoal">{matchedDish.dish.name}</h4>
                    <p className="text-xs font-dm text-muted line-clamp-1">{matchedDish.dish.description}</p>
                    <p className="text-xs font-bold text-forest font-dm mt-0.5">
                      ₹{matchedDish.dish.price * matchedDish.quantity}
                    </p>
                  </div>
                </div>

                {/* Audio Confirmation Feedback Bar */}
                {lastConfirmationText && (
                  <div className="px-3 py-2 rounded-xl bg-white/90 border border-emerald-200 flex items-center justify-between gap-2 text-[11px] font-dm text-emerald-900">
                    <div className="flex items-center gap-2 min-w-0">
                      <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isSpeaking ? 'text-emerald-600 animate-pulse' : 'text-emerald-700'}`} />
                      <span className="truncate">
                        {isSpeaking ? 'Speaking confirmation: ' : 'Audio confirmation: '}
                        <span className="font-semibold">"{lastConfirmationText}"</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakCartConfirmation(matchedDish.dish, matchedDish.quantity)}
                      disabled={!voiceFeedbackEnabled}
                      className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 disabled:opacity-40 text-emerald-800 font-bold text-[10px] shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Replay</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      onClose();
                      setIsCartOpen(true);
                    }}
                    className="flex-1 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>View Cart & Checkout</span>
                  </button>
                  <button
                    onClick={startListening}
                    className="px-3 py-2 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100/50 rounded-xl text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Candidate Dishes (If ambiguous match) */}
            {candidateDishes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-dm font-bold text-charcoal">Select from matching dishes:</p>
                <div className="space-y-2">
                  {candidateDishes.map(cand => (
                    <div
                      key={cand.id}
                      onClick={() => handleSelectCandidate(cand)}
                      className="p-3 rounded-xl bg-parchment-light hover:bg-gold/15 border border-gold/30 flex items-center justify-between cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <UtensilsCrossed className="w-4 h-4 text-forest" />
                        <div>
                          <p className="text-xs font-bold font-dm text-charcoal">{cand.name}</p>
                          <p className="text-[11px] font-dm text-muted">₹{cand.price}</p>
                        </div>
                      </div>
                      <button className="px-3 py-1 bg-forest text-white rounded-lg text-xs font-dm font-semibold flex items-center gap-1">
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fallback Text Input for Unsupported Browsers or Quiet Environments */}
            <div className="pt-2 border-t border-gold/20">
              <form onSubmit={handleManualSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Or type order (e.g. 2 Paneer Tikka)..."
                  className="flex-1 px-3 py-2 bg-parchment-light border border-gold/30 rounded-xl font-dm text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest"
                />
                <button
                  type="submit"
                  disabled={!manualQuery.trim()}
                  className="px-4 py-2 bg-forest hover:bg-forest-dark disabled:opacity-50 text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer"
                >
                  Process
                </button>
              </form>
            </div>
          </div>

          {/* Footer Assistance */}
          <div className="p-3 bg-parchment-dark/70 border-t border-gold/20 text-center">
            <p className="text-[11px] font-dm text-muted">
              Powered by Web Speech API · No audio recordings are permanently stored
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
