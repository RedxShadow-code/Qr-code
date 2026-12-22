/**
 * Kitchen KDS Text-to-Speech (TTS) Notification Service
 * 
 * Provides loud, clear, audible voice announcements for kitchen staff during busy hours,
 * specially tuned for high-priority tickets, rush orders, and noisy kitchen environments.
 */

import { DispatchOrder } from '../context/MenuContext';
import { playKitchenChime } from './kitchenChimeEngine';

export interface KitchenTtsSettings {
  enabled: boolean;
  highPriorityOnly: boolean;
  volume: number; // 0.1 to 1.0
  rate: number;   // 0.7 to 1.5
  pitch: number;  // 0.8 to 1.3
  preferredVoiceUri: string;
  playChimeBeforeSpeech: boolean;
  repeatHighPriority: boolean;
  highPriorityThresholdAmount: number; // e.g. 800
}

export const DEFAULT_TTS_SETTINGS: KitchenTtsSettings = {
  enabled: true,
  highPriorityOnly: true, // Default to alerting high-priority/rush orders so it doesn't fatigue chefs
  volume: 1.0,
  rate: 1.0,
  pitch: 1.0,
  preferredVoiceUri: '',
  playChimeBeforeSpeech: true,
  repeatHighPriority: false,
  highPriorityThresholdAmount: 800
};

const STORAGE_KEY = 'sri_harivansh_kds_tts_settings';

/**
 * Load TTS settings from localStorage
 */
export function getStoredTtsSettings(): KitchenTtsSettings {
  if (typeof window === 'undefined') return DEFAULT_TTS_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TTS_SETTINGS;
    return { ...DEFAULT_TTS_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_TTS_SETTINGS;
  }
}

/**
 * Save TTS settings to localStorage
 */
export function saveTtsSettings(settings: KitchenTtsSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save KDS TTS settings:', err);
  }
}

/**
 * Determines if an order is high-priority based on explicit tags, value, or special instructions.
 */
export function isOrderHighPriority(
  order: DispatchOrder, 
  thresholdAmount: number = 800
): { isHighPriority: boolean; reasons: string[] } {
  const reasons: string[] = [];

  // 1. Explicit priority tag
  if (order.priority === 'high' || order.priority === 'urgent' || order.isPriority === true) {
    reasons.push('Marked as Rush / High Priority');
  }

  // 2. High ticket value
  if (order.totalAmount >= thresholdAmount) {
    reasons.push(`High Value Ticket (₹${order.totalAmount})`);
  }

  // 3. Keywords in itemsSummary or address/notes
  const textToCheck = `${order.itemsSummary || ''} ${order.address || ''} ${order.customerName || ''}`.toLowerCase();
  const rushKeywords = ['vip', 'rush', 'urgent', 'priority', 'fast', 'immediate', 'emergency', 'chef special'];
  for (const kw of rushKeywords) {
    if (textToCheck.includes(kw)) {
      reasons.push(`Contains "${kw.toUpperCase()}" instruction`);
      break;
    }
  }

  return {
    isHighPriority: reasons.length > 0,
    reasons
  };
}

/**
 * Play resonant kitchen chime before speech synthesis
 */
export const playAcousticAlertChime = (isHighPriority: boolean = false): void => {
  playKitchenChime({ isHighPriority, bypassEnabled: true });
};

/**
 * Cleans item summary for natural speech
 */
function cleanItemSummaryForSpeech(summary: string): string {
  if (!summary) return 'Food items';

  return summary
    .replace(/(\d+)\s*x\s*/gi, '$1 portions of ') // e.g. "2x Thali" -> "2 portions of Thali"
    .replace(/₹\s*\d+/g, '') // remove price tags inside items summary
    .replace(/[•\*\-#]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Constructs the spoken announcement text
 */
export function buildOrderSpeechText(order: DispatchOrder, isHighPriority: boolean): string {
  const ticketId = order.id.slice(-4) || order.id; // Last 4 digits for fast verbal identification
  const channel = order.orderType === 'dine-in'
    ? (order.address ? `Table ${order.address.replace(/table/i, '').trim()}` : 'Dine-in Table')
    : order.orderType === 'delivery'
    ? 'Delivery Order'
    : 'Takeaway Pickup';

  const cleanedItems = cleanItemSummaryForSpeech(order.itemsSummary);
  const noteClause = order.notes && order.notes.trim()
    ? ` Order notes: ${order.notes.trim()}.`
    : '';

  if (isHighPriority) {
    return `Attention Kitchen! High Priority Rush Ticket! Order ${ticketId}, for ${channel}. Items: ${cleanedItems}.${noteClause} Immediate preparation required!`;
  }

  return `New ticket received! Order ${ticketId}, for ${channel}. Items: ${cleanedItems}.${noteClause}`;
}

/**
 * Speaks an order announcement via Web Speech API
 */
export function speakOrderAnnouncement(
  order: DispatchOrder,
  settings: KitchenTtsSettings,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err: any) => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Web Speech Synthesis not supported in this browser environment.');
    return false;
  }

  const { isHighPriority } = isOrderHighPriority(order, settings.highPriorityThresholdAmount);

  // If high-priority only mode is on and order is not high priority, skip speech
  if (settings.highPriorityOnly && !isHighPriority) {
    return false;
  }

  // Optional acoustic chime before voice speaks
  if (settings.playChimeBeforeSpeech) {
    playAcousticAlertChime(isHighPriority);
  }

  const textToSpeak = buildOrderSpeechText(order, isHighPriority);

  // Stop any pending speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  utterance.volume = Math.max(0.1, Math.min(1.0, settings.volume));
  utterance.rate = Math.max(0.7, Math.min(1.5, settings.rate));
  utterance.pitch = Math.max(0.8, Math.min(1.3, settings.pitch));

  // Voice selection
  const voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) {
    let chosenVoice: SpeechSynthesisVoice | undefined;

    if (settings.preferredVoiceUri) {
      chosenVoice = voices.find(v => v.voiceURI === settings.preferredVoiceUri);
    }

    // Fallback: prefer English (India), then English (UK/US)
    if (!chosenVoice) {
      chosenVoice = voices.find(v => v.lang === 'en-IN' || v.lang.startsWith('en-IN')) ||
                    voices.find(v => v.lang === 'en-GB') ||
                    voices.find(v => v.lang.startsWith('en')) ||
                    voices[0];
    }

    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }
  }

  utterance.onstart = () => {
    callbacks?.onStart?.();
  };

  utterance.onend = () => {
    callbacks?.onEnd?.();

    // If repeat is enabled for high priority rush tickets
    if (isHighPriority && settings.repeatHighPriority) {
      setTimeout(() => {
        if ('speechSynthesis' in window && !window.speechSynthesis.speaking) {
          const repeatUtterance = new SpeechSynthesisUtterance(`Reminder! Rush Ticket ${order.id.slice(-4)} is waiting.`);
          repeatUtterance.volume = settings.volume;
          repeatUtterance.rate = settings.rate;
          window.speechSynthesis.speak(repeatUtterance);
        }
      }, 3500);
    }
  };

  utterance.onerror = (err) => {
    console.warn('Speech synthesis utterance error:', err);
    callbacks?.onError?.(err);
  };

  // Give a 200ms breather so the acoustic chime tone completes cleanly before voice begins
  setTimeout(() => {
    window.speechSynthesis.speak(utterance);
  }, settings.playChimeBeforeSpeech ? 280 : 50);

  return true;
}

/**
 * Stops current speech immediately
 */
export function cancelSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Test voice announcement for kitchen speaker check
 */
export function testKitchenTtsVoice(
  settings: KitchenTtsSettings,
  isHighPriorityTest: boolean = true,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  const dummyOrder: DispatchOrder = {
    id: 'KDS-TEST-99',
    customerName: 'VIP Guest',
    phone: '9876543210',
    orderType: 'dine-in',
    itemsSummary: '2 portions of Royal Harivansh Special Thali, 1 portion of Kesariya Kheer',
    totalAmount: 1250,
    address: 'Table 04 (AC Hall)',
    status: 'received',
    createdAt: new Date().toISOString(),
    priority: isHighPriorityTest ? 'high' : 'normal',
    isPriority: isHighPriorityTest
  };

  speakOrderAnnouncement(dummyOrder, { ...settings, enabled: true }, callbacks);
}
