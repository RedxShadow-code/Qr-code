import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  ChefHat, 
  ExternalLink, 
  Clock, 
  Flame, 
  CheckCircle2, 
  Bell, 
  BellOff, 
  Keyboard,
  Volume2, 
  RefreshCw, 
  Database, 
  Utensils, 
  Bike, 
  ShoppingBag, 
  AlertCircle, 
  Eye, 
  Phone, 
  MapPin, 
  Check, 
  Layers,
  LogOut,
  User,
  Printer,
  Mic,
  Sliders,
  VolumeX,
  Zap,
  Square,
  Radio,
  Sparkles
} from 'lucide-react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  Unsubscribe,
  doc,
  updateDoc,
  setDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useMenu, DispatchOrder } from '../context/MenuContext';
import { 
  updateOrderStatusInFirestore, 
  handleFirestoreError, 
  OperationType 
} from '../services/firebaseSyncService';
import { useToast } from '../context/ToastContext';
import { LiveDispatchTab } from '../components/admin/LiveDispatchTab';
import { EmptyOrdersState } from '../components/EmptyState';
import { PanelAuthGate } from '../components/auth/PanelAuthGate';
import { useAuth } from '../context/AuthContext';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { OrderReceiptPrintModal } from '../components/admin/OrderReceiptPrintModal';
import { 
  KitchenTtsSettings, 
  getStoredTtsSettings, 
  saveTtsSettings, 
  speakOrderAnnouncement, 
  cancelSpeech, 
  isOrderHighPriority,
  playAcousticAlertChime,
  testKitchenTtsVoice 
} from '../utils/kitchenSpeechService';
import { KitchenTtsSettingsModal } from '../components/admin/KitchenTtsSettingsModal';
import { 
  StaffMember, 
  getActiveStaffSession, 
  clearActiveStaffSession 
} from '../services/staffRosterService';
import { KitchenPerformanceChart } from '../components/kitchen/KitchenPerformanceChart';
import { KitchenChimeControls } from '../components/kitchen/KitchenChimeControls';
import { KitchenShortcutsBar } from '../components/kitchen/KitchenShortcutsBar';
import {
  ChimeTonePreset,
  KitchenAudioState,
  KitchenChimeSettings,
  getKitchenAudioState,
  getStoredChimeSettings,
  isChimeSnoozed,
  playKitchenChime,
  saveChimeSettings,
  shouldPlayChimeForOrderType,
  unlockKitchenAudio
} from '../utils/kitchenChimeEngine';
import {
  computeAveragePrepThresholdMinutes,
  getOrderElapsedMinutes,
  isOrderExceedingPrepThreshold
} from '../utils/kitchenPrepThreshold';
import { KitchenTicketCard } from '../components/kitchen/KitchenTicketCard';

export const KitchenKds: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isDemoSandbox = searchParams.get('demo') === 'true';
  const { restaurantName, activeTenant, activeTenantId, currencySymbol, dishes, categories } = useMenu();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();
  const { user, isSuperAdmin } = useAuth();

  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(() => {
    const session = getActiveStaffSession();
    if (session && (session.role === 'kitchen' || session.role === 'owner' || session.role === 'manager')) {
      return {
        id: session.memberId,
        memberId: session.memberId,
        name: session.name,
        email: session.email,
        role: session.role,
        panelUrl: '/kitchen',
        pin: '',
        password: '',
        isPasswordSet: true,
        status: 'active',
        createdAt: session.authenticatedAt
      };
    }
    return null;
  });

  const isSuperOnly = !activeStaff && (isSuperAdmin || user?.role === 'super-admin');
  const isOwnerOrStaff = !isSuperOnly && (user?.role === 'owner' || user?.role === 'manager' || user?.role === 'kitchen' || user?.role === 'admin');
  const isAuthorized = Boolean(activeStaff || isOwnerOrStaff);
  const canViewScreen = isAuthorized || isDemoSandbox;

  const tenantId = activeTenantId || 'sri-harivansh';

  // Live Orders state fed directly by Firestore onSnapshot
  const [liveOrders, setLiveOrders] = useState<DispatchOrder[]>([]);
  const [isFirestoreConnected, setIsFirestoreConnected] = useState<boolean>(true);
  const [chimeSettings, setChimeSettings] = useState<KitchenChimeSettings>(getStoredChimeSettings);
  const [audioState, setAudioState] = useState<KitchenAudioState>(() => getKitchenAudioState());
  const [isChimePopoverOpen, setIsChimePopoverOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [chimePulse, setChimePulse] = useState<boolean>(false);
  const [activeStationFilter, setActiveStationFilter] = useState<'all' | 'dine-in' | 'delivery' | 'pickup'>('all');
  const [viewMode, setViewMode] = useState<'kds-board' | 'table-dispatch'>('kds-board');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const prepThresholdStorageKey = `kds_prep_threshold_${tenantId}`;
  const [customPrepThresholdMinutes, setCustomPrepThresholdMinutes] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(`kds_prep_threshold_${tenantId}`);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed >= 1 && parsed <= 60 ? parsed : null;
    } catch {
      return null;
    }
  });

  // Reload persisted prep threshold when switching tenant
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(prepThresholdStorageKey);
      if (!raw) {
        setCustomPrepThresholdMinutes(null);
        return;
      }
      const parsed = Number(raw);
      setCustomPrepThresholdMinutes(Number.isFinite(parsed) && parsed >= 1 && parsed <= 60 ? parsed : null);
    } catch {
      setCustomPrepThresholdMinutes(null);
    }
  }, [prepThresholdStorageKey]);

  const persistPrepThreshold = (val: number | null) => {
    setCustomPrepThresholdMinutes(val);
    if (typeof window === 'undefined') return;
    try {
      if (val === null) window.localStorage.removeItem(prepThresholdStorageKey);
      else window.localStorage.setItem(prepThresholdStorageKey, String(val));
    } catch {
      // ignore storage quota errors
    }
  };

  useEffect(() => {
    const tickMs = isChimeSnoozed(chimeSettings, Date.now()) ? 1000 : 15000;
    const intervalId = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (chimeSettingsRef.current.mutedUntilMs > 0 && chimeSettingsRef.current.mutedUntilMs <= current) {
        setChimeSettings((prev) => {
          const next = { ...prev, mutedUntilMs: 0 };
          saveChimeSettings(next);
          return next;
        });
      }
    }, tickMs);
    return () => window.clearInterval(intervalId);
  }, [chimeSettings.mutedUntilMs]);

  // Text-to-Speech & Priority Order Voice Announcement State
  const [ttsSettings, setTtsSettings] = useState<KitchenTtsSettings>(getStoredTtsSettings);
  const [isTtsModalOpen, setIsTtsModalOpen] = useState<boolean>(false);
  const [isSpeakingTts, setIsSpeakingTts] = useState<boolean>(false);
  const [currentlySpeakingOrder, setCurrentlySpeakingOrder] = useState<DispatchOrder | null>(null);

  interface OrderAlertPayload {
    id: string;
    title: string;
    isHighPriority: boolean;
    reasons: string[];
    order: DispatchOrder;
  }
  const [newOrderAlert, setNewOrderAlert] = useState<OrderAlertPayload | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<DispatchOrder | null>(null);

  // Keep track of known order IDs to detect newly arrived orders
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef<boolean>(true);
  const chimeSettingsRef = useRef<KitchenChimeSettings>(chimeSettings);
  const ttsSettingsRef = useRef<KitchenTtsSettings>(ttsSettings);
  const toastSuccessRef = useRef(toastSuccess);
  const chimePulseTimerRef = useRef<number | null>(null);
  const alertDismissTimerRef = useRef<number | null>(null);

  useEffect(() => {
    chimeSettingsRef.current = chimeSettings;
  }, [chimeSettings]);

  useEffect(() => {
    ttsSettingsRef.current = ttsSettings;
  }, [ttsSettings]);

  useEffect(() => {
    toastSuccessRef.current = toastSuccess;
  }, [toastSuccess]);

  const triggerChimePulse = () => {
    setChimePulse(true);
    if (chimePulseTimerRef.current) window.clearTimeout(chimePulseTimerRef.current);
    chimePulseTimerRef.current = window.setTimeout(() => setChimePulse(false), 1800);
  };

  useEffect(() => {
    return () => {
      if (chimePulseTimerRef.current) window.clearTimeout(chimePulseTimerRef.current);
      if (alertDismissTimerRef.current) window.clearTimeout(alertDismissTimerRef.current);
    };
  }, []);

  // Unlock browser AudioContext automatically on the chef's first pointer/key interaction
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getKitchenAudioState() === 'unavailable') {
      setAudioState('unavailable');
      return;
    }

    const handleFirstGesture = () => {
      unlockKitchenAudio().then((state) => {
        setAudioState(state);
      });
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);


  // Keyboard shortcuts for fast hands-busy kitchen operation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === '1') setActiveStationFilter('all');
      else if (key === '2') setActiveStationFilter('dine-in');
      else if (key === '3') setActiveStationFilter('delivery');
      else if (key === '4') setActiveStationFilter('pickup');
      else if (key === 'm') {
        const nextEnabled = !chimeSettingsRef.current.enabled;
        updateChimeSettings({ enabled: nextEnabled, mutedUntilMs: 0 });
        toastInfo(nextEnabled ? 'Kitchen order chime enabled' : 'Kitchen order chime muted');
      } else if (key === 't') {
        unlockKitchenAudio().then((state) => {
          setAudioState(state);
          const active = chimeSettingsRef.current;
          const played = playKitchenChime({
            isHighPriority: false,
            tone: active.tone,
            volume: active.volume,
            bypassEnabled: true
          });
          if (played) triggerChimePulse();
        });
      } else if (key === '?') {
        setIsShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toastInfo]);

  const updateChimeSettings = (patch: Partial<KitchenChimeSettings>) => {
    setChimeSettings((prev) => {
      const next = { ...prev, ...patch };
      saveChimeSettings(next);
      return next;
    });
  };

  const handleToggleChimeEnabled = async () => {
    const currentlySnoozed = isChimeSnoozed(chimeSettings, Date.now());
    const nextEnabled = currentlySnoozed ? true : !chimeSettings.enabled;
    updateChimeSettings({ enabled: nextEnabled, mutedUntilMs: 0 });
    if (nextEnabled) {
      const state = await unlockKitchenAudio();
      setAudioState(state);
      playKitchenChime({
        isHighPriority: false,
        tone: chimeSettings.tone,
        volume: chimeSettings.volume,
        bypassEnabled: true
      });
      triggerChimePulse();
      toastInfo('Kitchen order chime enabled');
    } else {
      toastInfo('Kitchen order chime muted');
    }
  };

  const handlePreviewChimeTone = async (tone: ChimeTonePreset, isHighPriority: boolean, escalate: boolean = true) => {
    const state = await unlockKitchenAudio();
    setAudioState(state);
    const played = playKitchenChime({
      tone,
      volume: chimeSettings.volume,
      isHighPriority,
      escalateRushToTriple: escalate ? chimeSettings.escalateRushToTriple : false,
      bypassEnabled: true
    });
    if (played) triggerChimePulse();
  };

  const handleSnoozeChimeMinutes = (minutes: number) => {
    const until = Date.now() + minutes * 60_000;
    updateChimeSettings({ enabled: true, mutedUntilMs: until });
    setNowMs(Date.now());
    toastInfo(`Kitchen chime snoozed for ${minutes} minutes`);
  };

  const handleClearChimeSnooze = () => {
    updateChimeSettings({ mutedUntilMs: 0 });
    setNowMs(Date.now());
    toastInfo('Kitchen chime resumed');
  };

  const triggerIncomingOrderAlert = (incomingOrder: DispatchOrder, burstCount: number = 1) => {
    const activeTts = ttsSettingsRef.current;
    const activeChime = chimeSettingsRef.current;
    const { isHighPriority, reasons } = isOrderHighPriority(incomingOrder, activeTts.highPriorityThresholdAmount);
    const title = burstCount > 1
      ? `${burstCount} New Orders (Latest: #${incomingOrder.id})`
      : `Order #${incomingOrder.id} (${incomingOrder.customerName})`;
    const chimeAllowed = shouldPlayChimeForOrderType(activeChime, incomingOrder.orderType, Date.now());

    // 1. Text-to-speech announcement
    let ttsSpoke = false;
    if (activeTts.enabled && !isChimeSnoozed(activeChime, Date.now())) {
      ttsSpoke = speakOrderAnnouncement(incomingOrder, activeTts, {
        onStart: () => {
          setIsSpeakingTts(true);
          setCurrentlySpeakingOrder(incomingOrder);
        },
        onEnd: () => {
          setIsSpeakingTts(false);
          setCurrentlySpeakingOrder(null);
        },
        onError: () => {
          setIsSpeakingTts(false);
          setCurrentlySpeakingOrder(null);
        }
      });
    }

    // 2. Always play acoustic chime when allowed (master ON, not snoozed, station active), avoiding double-ring
    const ttsAlreadyChimed = ttsSpoke && activeTts.playChimeBeforeSpeech;
    if (chimeAllowed && !ttsAlreadyChimed) {
      const played = playKitchenChime({
        isHighPriority,
        tone: activeChime.tone,
        volume: activeChime.volume,
        escalateRushToTriple: activeChime.escalateRushToTriple,
        orderCount: burstCount,
        bypassEnabled: true
      });
      setAudioState(getKitchenAudioState());
      if (played) triggerChimePulse();
    } else if (ttsAlreadyChimed) {
      triggerChimePulse();
    }

    // 3. Visual Top Banner Alert
    setNewOrderAlert({
      id: incomingOrder.id,
      title,
      isHighPriority,
      reasons,
      order: incomingOrder
    });

    if (isHighPriority) {
      toastSuccessRef.current(`HIGH PRIORITY RUSH TICKET: #${incomingOrder.id} (${reasons[0] || 'Urgent'})`);
    } else if (burstCount > 1) {
      toastSuccessRef.current(`${burstCount} new tickets arrived in kitchen queue`);
    } else {
      toastSuccessRef.current(`New Ticket Arrived: ${title}`);
    }

    if (alertDismissTimerRef.current) window.clearTimeout(alertDismissTimerRef.current);
    alertDismissTimerRef.current = window.setTimeout(() => setNewOrderAlert(null), 8000);
  };

  // --------------------------------------------------------------------------
  // Real-time Firestore onSnapshot Listener
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (isDemoSandbox && !isAuthorized) {
      setIsFirestoreConnected(false);
      setLiveOrders([
        {
          id: 'DEMO-101',
          tenantId,
          customerName: 'Table 04 (Main Hall)',
          phone: 'Dine-in Guest',
          orderType: 'dine-in',
          address: 'Main Dining Hall · Table 04',
          itemsSummary: '2× Royal Rajasthani Baati Thali, 1× Kesaria Thandai',
          totalAmount: 1188,
          status: 'received',
          createdAt: new Date(Date.now() - 4 * 60000).toISOString(),
          priority: 'high',
          isPriority: true,
        },
        {
          id: 'DEMO-102',
          tenantId,
          customerName: 'Table 07 (Verandah)',
          phone: 'Dine-in Guest',
          orderType: 'dine-in',
          address: 'Royal Verandah · Table 07',
          itemsSummary: '1× Kathiyawadi Undhiyu Platter, 2× Masala Chaas',
          totalAmount: 520,
          status: 'preparing',
          createdAt: new Date(Date.now() - 11 * 60000).toISOString(),
          prepStartedAt: new Date(Date.now() - 8 * 60000).toISOString(),
        },
      ]);
      return;
    }
    setIsFirestoreConnected(true);
    setLiveOrders([]); // Immediately isolate memory state to prevent previous tenant ticket leaks
    knownOrderIdsRef.current = new Set();
    isFirstLoadRef.current = true;
    const ordersColRef = collection(db, 'tenants', tenantId, 'orders');

    // Subscribe to the live orders collection in Firestore
    const unsubscribe: Unsubscribe = onSnapshot(
      ordersColRef,
      (snapshot) => {
        const ordersList: DispatchOrder[] = [];
        let hasNewlyAddedOrder = false;
        const newlyArrivedTickets: DispatchOrder[] = [];

        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as DispatchOrder;
          // Verify tenant boundary
          if (!data.tenantId || data.tenantId === tenantId) {
            const order: DispatchOrder = {
              ...data,
              id: docSnap.id,
              tenantId: data.tenantId || tenantId
            };
            ordersList.push(order);

            // Check if this is a newly arrived order (not seen on first load)
            if (!isFirstLoadRef.current && !knownOrderIdsRef.current.has(order.id) && order.status === 'received') {
              hasNewlyAddedOrder = true;
              newlyArrivedTickets.push(order);
            }
          }
        });

        // Update known IDs ref
        const newSet = new Set<string>();
        ordersList.forEach(o => newSet.add(o.id));
        knownOrderIdsRef.current = newSet;

        // Trigger real-time audio chime, TTS announcement, and banner for newly arrived orders
        if (hasNewlyAddedOrder && newlyArrivedTickets.length > 0) {
          const priorityTicket = newlyArrivedTickets.find((t) =>
            isOrderHighPriority(t, ttsSettingsRef.current.highPriorityThresholdAmount).isHighPriority
          ) || newlyArrivedTickets[0];
          triggerIncomingOrderAlert(priorityTicket, newlyArrivedTickets.length);
        }

        isFirstLoadRef.current = false;
        setLiveOrders(ordersList);
        setIsFirestoreConnected(true);
      },
      (error) => {
        console.error('[KitchenKds] Firestore onSnapshot error:', error);
        setIsFirestoreConnected(false);
        handleFirestoreError(error, OperationType.LIST, `tenants/${tenantId}/orders`);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [tenantId, isDemoSandbox, isAuthorized]);

  // Dynamic Status Update Handler (writes straight to Firestore)
  const handleUpdateOrderStatus = async (orderId: string, newStatus: DispatchOrder['status']) => {
    setUpdatingOrderId(orderId);
    const nowIso = new Date().toISOString();
    try {
      // 1. Optimistic UI update with live preparation timestamps
      setLiveOrders(prev =>
        prev.map(o =>
          o.id === orderId
            ? {
                ...o,
                status: newStatus,
                updatedAt: nowIso,
                ...(newStatus === 'preparing' ? { prepStartedAt: nowIso } : {}),
                ...(newStatus === 'dispatched' ? { readyAt: nowIso } : {}),
                ...(newStatus === 'delivered' ? { readyAt: o.readyAt || nowIso, completedAt: nowIso } : {})
              }
            : o
        )
      );

      // 2. Direct Firestore update (skipped in read-only sandbox preview)
      if (!isDemoSandbox || isAuthorized) {
        await updateOrderStatusInFirestore(tenantId, orderId, newStatus);
      }
      
      const statusLabels: Record<string, string> = {
        preparing: 'Preparation started 🔥',
        dispatched: 'Marked ready for dispatch ✨',
        delivered: 'Completed & handed over ✓'
      };

      toastSuccess(`Ticket #${orderId}: ${statusLabels[newStatus] || newStatus}`);
    } catch (err) {
      console.error('Failed to update status in Firestore:', err);
      toastError(`Failed to update ticket #${orderId} in Firestore`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Filter orders by station / channel
  const filteredOrders = useMemo(() => {
    if (activeStationFilter === 'all') return liveOrders;
    return liveOrders.filter(o => o.orderType === activeStationFilter);
  }, [liveOrders, activeStationFilter]);

  // Lanes
  const receivedOrders = useMemo(() => {
    return filteredOrders
      .filter(o => o.status === 'received')
      .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
  }, [filteredOrders]);

  const preparingOrders = useMemo(() => {
    return filteredOrders
      .filter(o => o.status === 'preparing')
      .sort((a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime());
  }, [filteredOrders]);

  const readyOrders = useMemo(() => {
    return filteredOrders
      .filter(o => o.status === 'dispatched')
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [filteredOrders]);

  const completedTodayCount = useMemo(() => {
    return liveOrders.filter(o => o.status === 'delivered').length;
  }, [liveOrders]);

  const { thresholdMinutes: autoAvgPrepThreshold, source: avgThresholdSource } = useMemo(
    () => computeAveragePrepThresholdMinutes(liveOrders),
    [liveOrders]
  );

  const activeAvgPrepThreshold = customPrepThresholdMinutes ?? autoAvgPrepThreshold;

  const delayedPriorityCount = useMemo(() => {
    return liveOrders.filter(o => isOrderExceedingPrepThreshold(o, activeAvgPrepThreshold, nowMs)).length;
  }, [liveOrders, activeAvgPrepThreshold, nowMs]);

  // Repeat reminder chime while unacknowledged incoming tickets remain in the queue
  useEffect(() => {
    if (!chimeSettings.enabled || chimeSettings.repeatIntervalSec <= 0) return;
    if (receivedOrders.length === 0) return;

    const intervalId = window.setInterval(() => {
      const active = chimeSettingsRef.current;
      if (!active.enabled) return;
      const hasRushWaiting = receivedOrders.some(
        (o) => isOrderHighPriority(o, ttsSettingsRef.current.highPriorityThresholdAmount).isHighPriority
      );
      const played = playKitchenChime({
        isHighPriority: hasRushWaiting,
        tone: active.tone,
        volume: active.volume * 0.85,
        escalateRushToTriple: active.escalateRushToTriple,
        orderCount: receivedOrders.length,
        bypassEnabled: true
      });
      if (played) triggerChimePulse();
    }, chimeSettings.repeatIntervalSec * 1000);

    return () => window.clearInterval(intervalId);
  }, [chimeSettings.enabled, chimeSettings.repeatIntervalSec, receivedOrders]);

  // Elapsed time helper
  const getElapsedMinutes = (createdAtString?: string) => {
    return getOrderElapsedMinutes({ createdAt: createdAtString || '' }, nowMs);
  };

  // Speak a specific ticket on demand
  const handleSpeakTicket = (order: DispatchOrder) => {
    const { isHighPriority } = isOrderHighPriority(order, ttsSettings.highPriorityThresholdAmount);
    speakOrderAnnouncement(
      order, 
      { ...ttsSettings, enabled: true, highPriorityOnly: false }, 
      {
        onStart: () => {
          setIsSpeakingTts(true);
          setCurrentlySpeakingOrder(order);
        },
        onEnd: () => {
          setIsSpeakingTts(false);
          setCurrentlySpeakingOrder(null);
        },
        onError: () => {
          setIsSpeakingTts(false);
          setCurrentlySpeakingOrder(null);
        }
      }
    );
  };

  // Stop currently playing speech announcement
  const handleStopCurrentSpeech = () => {
    cancelSpeech();
    setIsSpeakingTts(false);
    setCurrentlySpeakingOrder(null);
    toastInfo('Voice announcement stopped');
  };

  // Elevate or toggle an order to High Priority / Rush status
  const handleToggleOrderPriority = async (order: DispatchOrder) => {
    const isNowPriority = !(order.priority === 'high' || order.isPriority);
    const newPriority = isNowPriority ? 'high' : 'normal';

    // 1. Optimistic local update
    setLiveOrders(prev => prev.map(o => o.id === order.id ? { ...o, priority: newPriority, isPriority: isNowPriority } : o));

    // 2. Announce over speaker if promoted
    if (isNowPriority && ttsSettings.enabled) {
      speakOrderAnnouncement({ ...order, priority: 'high', isPriority: true }, { ...ttsSettings, highPriorityOnly: false }, {
        onStart: () => {
          setIsSpeakingTts(true);
          setCurrentlySpeakingOrder(order);
        },
        onEnd: () => {
          setIsSpeakingTts(false);
          setCurrentlySpeakingOrder(null);
        }
      });
    }

    try {
      // 3. Firestore persistence (skipped in read-only sandbox preview)
      if (!isDemoSandbox || isAuthorized) {
        const orderRef = doc(db, 'tenants', tenantId, 'orders', order.id);
        await updateDoc(orderRef, {
          priority: newPriority,
          isPriority: isNowPriority
        });
      }
      toastSuccess(isNowPriority ? `⚡ Ticket #${order.id} elevated to HIGH PRIORITY / RUSH` : `Ticket #${order.id} set to standard priority`);
    } catch (err) {
      console.warn('Priority update Firestore note:', err);
    }
  };

  // Simulate incoming high priority order for kitchen testing & speaker calibration
  const handleSimulateRushOrder = async () => {
    const sampleTables = ['T-02 (AC Hall)', 'T-04 (VIP Suite)', 'T-07 (Family Dining)', 'T-09 (Patio Terrace)'];
    const sampleTable = sampleTables[Math.floor(Math.random() * sampleTables.length)];
    const mockOrder: DispatchOrder = {
      id: `KDS-${Math.floor(100 + Math.random() * 900)}`,
      customerName: 'VIP Table Guest',
      phone: '+91 98765 43210',
      orderType: 'dine-in',
      address: sampleTable,
      itemsSummary: '2 portions of Royal Harivansh Special Thali, 1 portion of Kesariya Kheer, 4 portions of Tandoori Roti (No Onion Garlic)',
      totalAmount: 1450,
      status: 'received',
      createdAt: new Date().toISOString(),
      priority: 'high',
      isPriority: true
    };

    if (isDemoSandbox && !isAuthorized) {
      setLiveOrders(prev => [mockOrder, ...prev]);
      triggerIncomingOrderAlert(mockOrder, 1);
      return;
    }

    try {
      const orderRef = doc(db, 'tenants', tenantId, 'orders', mockOrder.id);
      await setDoc(orderRef, mockOrder);
      toastSuccess(`High-Priority simulated ticket #${mockOrder.id} dispatched to kitchen`);
    } catch (err) {
      console.warn('Simulated order fallback to local state:', err);
      setLiveOrders(prev => [mockOrder, ...prev]);
      triggerIncomingOrderAlert(mockOrder, 1);
    }
  };

  // Toggle TTS Master Switch
  const handleToggleTtsMaster = () => {
    const updated = { ...ttsSettings, enabled: !ttsSettings.enabled };
    setTtsSettings(updated);
    saveTtsSettings(updated);
    toastInfo(updated.enabled 
      ? (updated.highPriorityOnly ? '🔊 Voice Alerts: Rush & High Priority Only' : '🔊 Voice Alerts: All Incoming Orders') 
      : '🔇 Voice Announcements Muted');
  };

  if (!canViewScreen) {
    return (
      <PanelAuthGate
        requiredRole="kitchen"
        panelTitle="Kitchen Display System (KDS)"
        panelSubtitle="Restricted to kitchen chefs and food preparation staff. Whitelisted Google Gmail ID or Kitchen PIN required."
        panelPath="/kitchen"
        onAuthenticated={(member) => setActiveStaff(member)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 select-none font-sans">
      {isDemoSandbox && !isAuthorized && (
        <div
          data-testid="kds-sandbox-banner"
          className="bg-amber-950/90 border-b border-amber-500/40 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-3"
        >
          <span>
            <strong>Kitchen KDS Sandbox Preview:</strong> Simulated prep queue for evaluation. Changes remain local and do not touch live restaurant orders.
          </span>
          <Link to="/product" className="underline font-bold text-amber-300 hover:text-white shrink-0">
            Back to Product
          </Link>
        </div>
      )}
      <OfflineIndicator 
        variant="dark" 
        offlineMessage="Kitchen Display Offline: Operating on local order queue. Live ticket sync paused until WiFi reconnects." 
      />
      <div className="p-3 sm:p-6">
      
      {/* 1. KDS Top Navigation & Control Bar */}
      <header className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-stone-800 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="p-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition-colors cursor-pointer"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
            <ChefHat className="w-6 h-6" />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-yatra text-xl sm:text-2xl text-white tracking-wide">
                {restaurantName || activeTenant?.name || 'Kitchen KDS'}
              </h1>
              
              {/* Live onSnapshot Indicator */}
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase flex items-center gap-1.5 ${
                isFirestoreConnected 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isFirestoreConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                {isFirestoreConnected ? 'Firestore onSnapshot Live' : 'Reconnecting...'}
              </span>

              <span className="px-2 py-0.5 rounded-md bg-stone-800 text-stone-400 text-[10px] font-mono">
                Tenant: {tenantId}
              </span>
            </div>

            <p className="text-xs text-stone-400 font-dm mt-0.5">
              High-speed kitchen display queue • Real-time order synchronization • Touch-friendly action controls
            </p>
          </div>
        </div>

        {/* Controls: Audio Toggle, TTS Toggle, Voice Settings, Test Chime, Simulate, Mode Switcher, Admin Link */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* TTS Voice Announcement Master Toggle */}
          <button
            type="button"
            onClick={handleToggleTtsMaster}
            className={`px-3 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
              ttsSettings.enabled 
                ? 'bg-amber-500 text-stone-950 border-amber-400 shadow-sm' 
                : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-750'
            }`}
            title="Toggle Text-to-Speech voice notifications for kitchen tickets"
          >
            {ttsSettings.enabled ? <Mic className="w-4 h-4 text-stone-950" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {ttsSettings.enabled ? (ttsSettings.highPriorityOnly ? 'Voice: Rush Only' : 'Voice: All') : 'Voice Muted'}
            </span>
          </button>

          {/* TTS Settings Modal Launcher */}
          <button
            type="button"
            onClick={() => setIsTtsModalOpen(true)}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 hover:text-amber-400 transition-colors cursor-pointer"
            title="TTS Voice & Speaker Settings (Volume, Speed, Threshold)"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Test Sound / Announcement Button */}
          <button
            type="button"
            onClick={async () => {
              const state = await unlockKitchenAudio();
              setAudioState(state);
              if (ttsSettings.enabled) {
                testKitchenTtsVoice(ttsSettings, true, {
                  onStart: () => setIsSpeakingTts(true),
                  onEnd: () => setIsSpeakingTts(false)
                });
                triggerChimePulse();
                toastInfo('Testing High-Priority Voice Announcement');
              } else {
                const played = playKitchenChime({
                  isHighPriority: false,
                  tone: chimeSettings.tone,
                  volume: chimeSettings.volume,
                  bypassEnabled: true
                });
                if (played) triggerChimePulse();
                toastInfo('Testing Kitchen Audio Chime');
              }
            }}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 transition-colors cursor-pointer"
            title="Test speaker loudness & voice alert"
            aria-label="Test kitchen audio alert"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {/* Real-Time Audio Chime Controls (Modular) */}
          <KitchenChimeControls
            chimeSettings={chimeSettings}
            chimePulse={chimePulse}
            isOpen={isChimePopoverOpen}
            nowMs={nowMs}
            onToggleOpen={() => setIsChimePopoverOpen((open) => !open)}
            onClose={() => setIsChimePopoverOpen(false)}
            onToggleEnabled={handleToggleChimeEnabled}
            onUpdateSettings={updateChimeSettings}
            onPreviewTone={handlePreviewChimeTone}
            onSnoozeMinutes={handleSnoozeChimeMinutes}
            onClearSnooze={handleClearChimeSnooze}
          />

          {/* Keyboard Shortcuts Helper Toggle */}
          <button
            type="button"
            data-testid="kds-shortcuts-toggle"
            onClick={() => setIsShortcutsOpen((prev) => !prev)}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isShortcutsOpen
                ? 'bg-amber-500 text-stone-950 border-amber-400'
                : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-300'
            }`}
            title="Keyboard shortcuts (?)"
            aria-label="Toggle keyboard shortcuts"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {/* Simulate High Priority Order (Quick Kitchen Test) */}
          <button
            type="button"
            onClick={handleSimulateRushOrder}
            className="px-3 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/90 text-rose-300 border border-rose-700/60 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Simulate receiving an incoming High-Priority / Rush ticket to test audible alert"
          >
            <Zap className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">Simulate Rush Order</span>
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-stone-900 p-1 rounded-xl border border-stone-800">
            <button
              type="button"
              onClick={() => setViewMode('kds-board')}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                viewMode === 'kds-board' ? 'bg-amber-500 text-stone-950 shadow-sm' : 'text-stone-400 hover:text-white'
              }`}
            >
              KDS Pipeline ({receivedOrders.length + preparingOrders.length + readyOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table-dispatch')}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                viewMode === 'table-dispatch' ? 'bg-amber-500 text-stone-950 shadow-sm' : 'text-stone-400 hover:text-white'
              }`}
            >
              Dining Hall Dispatch
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 bg-stone-900 px-3 py-1.5 rounded-xl border border-stone-800 text-xs font-dm">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <div>
              <span className="font-bold text-stone-200">{activeStaff?.name || user?.name || 'Chef Station'}</span>
              <span className="text-[10px] text-stone-400 block font-mono">
                {activeStaff?.memberId || 'KTC-ACTIVE'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              clearActiveStaffSession();
              setActiveStaff(null);
            }}
            className="p-2 rounded-xl bg-stone-800 hover:bg-rose-950/40 text-stone-400 hover:text-rose-400 border border-stone-700 transition-all cursor-pointer"
            title="Sign out of kitchen station"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <Link
            to="/owner"
            className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-dm font-bold text-stone-200 transition-all flex items-center gap-1.5"
          >
            <span>Owner Panel</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <KitchenShortcutsBar isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {/* Browser Audio Autoplay Unlock Banner */}
      {chimeSettings.enabled && audioState === 'suspended' && (
        <div
          data-testid="kds-audio-unlock-banner"
          className="max-w-7xl mx-auto mb-4 px-4 py-2.5 rounded-2xl bg-amber-950/80 border border-amber-500/40 flex items-center justify-between gap-3 text-xs font-dm"
        >
          <div className="flex items-center gap-2 text-amber-200">
            <Bell className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Browser audio is paused until your first tap. Enable sound so new orders chime immediately.
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              const state = await unlockKitchenAudio();
              setAudioState(state);
              if (state === 'running') {
                playKitchenChime({
                  isHighPriority: false,
                  tone: chimeSettings.tone,
                  volume: chimeSettings.volume,
                  bypassEnabled: true
                });
                triggerChimePulse();
                toastSuccess('Kitchen audio chime armed');
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold shrink-0 cursor-pointer transition-colors"
          >
            Enable Audio Chime
          </button>
        </div>
      )}

      {/* Live Active Voice Announcement Indicator */}
      <AnimatePresence>
        {isSpeakingTts && (
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="max-w-7xl mx-auto mb-4 p-3 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-between shadow-xl border border-amber-300 font-dm"
          >
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-stone-950 text-amber-400 text-xs font-mono font-bold">
                <span className="w-1.5 h-3.5 bg-amber-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-5 bg-amber-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1.5 h-3 bg-amber-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider font-bold block opacity-85">
                  Live Audible Kitchen Broadcast
                </span>
                <span className="text-xs sm:text-sm font-bold text-stone-950">
                  {currentlySpeakingOrder 
                    ? `Announcing Ticket #${currentlySpeakingOrder.id} • ${currentlySpeakingOrder.address || currentlySpeakingOrder.orderType}`
                    : 'Broadcasting Voice Announcement...'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStopCurrentSpeech}
              className="px-3 py-1.5 bg-stone-950 hover:bg-stone-900 text-amber-300 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Voice</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Order Alert Banner */}
      <AnimatePresence>
        {newOrderAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`max-w-7xl mx-auto mb-6 p-4 rounded-2xl flex items-center justify-between shadow-xl border ${
              newOrderAlert.isHighPriority
                ? 'bg-rose-950 text-rose-100 border-rose-500 shadow-rose-950/50'
                : 'bg-amber-500 text-stone-950 border-amber-400'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`p-2.5 rounded-xl ${
                newOrderAlert.isHighPriority 
                  ? 'bg-rose-600 text-white animate-bounce' 
                  : 'bg-stone-950 text-amber-400 animate-bounce'
              }`}>
                {newOrderAlert.isHighPriority ? <Flame className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs uppercase tracking-wider font-mono font-bold">
                    {newOrderAlert.isHighPriority ? '⚡ High-Priority Rush Order Received' : 'Incoming Ticket Received'}
                  </p>
                  {newOrderAlert.reasons.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-200 border border-rose-400/40 text-[10px] font-mono">
                      {newOrderAlert.reasons[0]}
                    </span>
                  )}
                </div>
                <p className="text-base font-yatra mt-0.5">{newOrderAlert.title}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSpeakTicket(newOrderAlert.order)}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer shadow-xs ${
                  newOrderAlert.isHighPriority 
                    ? 'bg-rose-800 hover:bg-rose-700 text-white border border-rose-600' 
                    : 'bg-stone-950 hover:bg-stone-900 text-amber-300'
                }`}
                title="Replay Voice Announcement"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Repeat Voice</span>
              </button>

              <button
                type="button"
                onClick={() => setNewOrderAlert(null)}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm cursor-pointer ${
                  newOrderAlert.isHighPriority
                    ? 'bg-rose-900/60 hover:bg-rose-900 text-rose-200 border border-rose-700/50'
                    : 'bg-stone-950 text-white'
                }`}
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {viewMode === 'table-dispatch' ? (
        /* Full Live Table Dispatch Tab */
        <div className="max-w-7xl mx-auto bg-stone-900 rounded-3xl p-4 sm:p-6 border border-stone-800">
          <LiveDispatchTab />
        </div>
      ) : (
        /* Dedicated KDS Multi-Lane Board */
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Station Channel Filter Tabs */}
          <div className="flex items-center justify-between flex-wrap gap-3 pb-1">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs font-dm font-bold text-stone-400 flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-amber-400" />
                Station Filter:
              </span>
              <button
                type="button"
                onClick={() => setActiveStationFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                  activeStationFilter === 'all' 
                    ? 'bg-stone-100 text-stone-950 shadow-sm' 
                    : 'bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                All Stations ({liveOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveStationFilter('dine-in')}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                  activeStationFilter === 'dine-in' 
                    ? 'bg-amber-500 text-stone-950 shadow-sm' 
                    : 'bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                🍽️ Dine-In Tables
              </button>
              <button
                type="button"
                onClick={() => setActiveStationFilter('delivery')}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                  activeStationFilter === 'delivery' 
                    ? 'bg-amber-500 text-stone-950 shadow-sm' 
                    : 'bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                🛵 Delivery Orders
              </button>
              <button
                type="button"
                onClick={() => setActiveStationFilter('pickup')}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                  activeStationFilter === 'pickup' 
                    ? 'bg-amber-500 text-stone-950 shadow-sm' 
                    : 'bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                🛍️ Takeaway Pickup
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap text-xs font-mono text-stone-400">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 text-stone-200 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Avg Prep Threshold: <strong className="text-white">{activeAvgPrepThreshold}m</strong>
                  {customPrepThresholdMinutes === null && (
                    <span className="text-stone-400 ml-1">
                      ({avgThresholdSource === 'completed-orders' ? 'Live Avg' : 'SLA'})
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => persistPrepThreshold(Math.max(1, activeAvgPrepThreshold - 1))}
                  className="ml-1 px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                  title="Decrease prep threshold by 1 minute"
                  aria-label="Decrease average prep time threshold"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={() => persistPrepThreshold(Math.min(60, activeAvgPrepThreshold + 1))}
                  className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                  title="Increase prep threshold by 1 minute"
                  aria-label="Increase average prep time threshold"
                >
                  +
                </button>
                {customPrepThresholdMinutes !== null && (
                  <button
                    type="button"
                    onClick={() => persistPrepThreshold(null)}
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 cursor-pointer"
                    title="Reset threshold to automatic kitchen average"
                  >
                    Auto
                  </button>
                )}
              </div>

              {delayedPriorityCount > 0 && (
                <span className="flex items-center gap-1 text-red-400 font-bold tabular-nums">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {delayedPriorityCount} Priority {delayedPriorityCount === 1 ? 'Order' : 'Orders'}
                </span>
              )}

              <span className="flex items-center gap-1 text-emerald-400 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {completedTodayCount} Completed Today
              </span>
            </div>
          </div>

          {/* Real-Time Kitchen Performance Visualization (Recharts Avg Prep Time per Dish Category) */}
          <KitchenPerformanceChart
            orders={liveOrders}
            dishes={dishes}
            categories={categories}
          />

          {/* 3-Column Real-time Kitchen Lanes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* LANE 1: NEW / RECEIVED */}
            <div className="space-y-4">
              <div className="bg-stone-900/90 border border-amber-500/40 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-amber-400 animate-pulse" />
                  <h3 className="font-yatra text-base text-amber-300">1. Queued & Received</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 font-mono text-xs font-bold">
                  {receivedOrders.length} Tickets
                </span>
              </div>

              <div className="space-y-4 min-h-[400px]">
                {receivedOrders.length === 0 ? (
                  <EmptyOrdersState
                    title="Queue Clear"
                    description="No incoming tickets. New dine-in scans and takeaway orders appear here immediately."
                    categoryName="Incoming Tickets"
                    isKitchen={true}
                  />
                ) : (
                  receivedOrders.map(order => {
                    const elapsed = getElapsedMinutes(order.createdAt);
                    const exceedsPrepThreshold = isOrderExceedingPrepThreshold(order, activeAvgPrepThreshold, nowMs);
                    const { isHighPriority, reasons } = isOrderHighPriority(order, ttsSettings.highPriorityThresholdAmount);

                    return (
                      <KitchenTicketCard
                        key={order.id}
                        order={order}
                        lane="received"
                        currencySymbol={currencySymbol}
                        elapsedMinutes={elapsed}
                        exceedsPrepThreshold={exceedsPrepThreshold}
                        activeAvgPrepThreshold={activeAvgPrepThreshold}
                        isHighPriority={isHighPriority}
                        priorityReasons={reasons}
                        isUpdating={updatingOrderId === order.id}
                        onSpeakTicket={handleSpeakTicket}
                        onTogglePriority={handleToggleOrderPriority}
                        onPrintKot={setReceiptOrder}
                        onAdvanceStatus={handleUpdateOrderStatus}
                      />
                    );
                  })
                )}
              </div>
            </div>

            {/* LANE 2: PREPARING / COOKING */}
            <div className="space-y-4">
              <div className="bg-stone-900/90 border border-orange-500/40 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-orange-500 animate-pulse" />
                  <h3 className="font-yatra text-base text-orange-300">2. In Preparation / Stove</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-orange-500/20 text-orange-300 font-mono text-xs font-bold">
                  {preparingOrders.length} Active
                </span>
              </div>

              <div className="space-y-4 min-h-[400px]">
                {preparingOrders.length === 0 ? (
                  <EmptyOrdersState
                    title="Stoves Idle"
                    description="No active items currently being prepared on gas burners or bhatti."
                    categoryName="On Stove Queue"
                    isKitchen={true}
                  />
                ) : (
                  preparingOrders.map(order => {
                    const elapsed = getElapsedMinutes(order.createdAt);
                    const exceedsPrepThreshold = isOrderExceedingPrepThreshold(order, activeAvgPrepThreshold, nowMs);
                    const { isHighPriority, reasons } = isOrderHighPriority(order, ttsSettings.highPriorityThresholdAmount);

                    return (
                      <KitchenTicketCard
                        key={order.id}
                        order={order}
                        lane="preparing"
                        currencySymbol={currencySymbol}
                        elapsedMinutes={elapsed}
                        exceedsPrepThreshold={exceedsPrepThreshold}
                        activeAvgPrepThreshold={activeAvgPrepThreshold}
                        isHighPriority={isHighPriority}
                        priorityReasons={reasons}
                        isUpdating={updatingOrderId === order.id}
                        onSpeakTicket={handleSpeakTicket}
                        onPrintKot={setReceiptOrder}
                        onAdvanceStatus={handleUpdateOrderStatus}
                      />
                    );
                  })
                )}
              </div>
            </div>

            {/* LANE 3: READY FOR DISPATCH / SERVICE */}
            <div className="space-y-4">
              <div className="bg-stone-900/90 border border-emerald-500/40 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                  <h3 className="font-yatra text-base text-emerald-300">3. Ready for Serving</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold">
                  {readyOrders.length} Ready
                </span>
              </div>

              <div className="space-y-4 min-h-[400px]">
                {readyOrders.length === 0 ? (
                  <EmptyOrdersState
                    title="Pass Counter Clear"
                    description="No hot dishes waiting for pickup or table dispatch at the pass counter."
                    categoryName="Ready For Service"
                    isKitchen={true}
                  />
                ) : (
                  readyOrders.map(order => (
                    <KitchenTicketCard
                      key={order.id}
                      order={order}
                      lane="ready"
                      currencySymbol={currencySymbol}
                      elapsedMinutes={getElapsedMinutes(order.createdAt)}
                      exceedsPrepThreshold={false}
                      activeAvgPrepThreshold={activeAvgPrepThreshold}
                      isHighPriority={false}
                      priorityReasons={[]}
                      isUpdating={updatingOrderId === order.id}
                      onSpeakTicket={handleSpeakTicket}
                      onPrintKot={setReceiptOrder}
                      onAdvanceStatus={handleUpdateOrderStatus}
                    />
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      )}
      </div>

      {/* Printable Order Receipt / KOT Slip Modal */}
      {receiptOrder && (
        <OrderReceiptPrintModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
          defaultMode="kitchen-kot"
        />
      )}

      {/* Text-to-Speech Settings Modal */}
      <KitchenTtsSettingsModal
        isOpen={isTtsModalOpen}
        onClose={() => setIsTtsModalOpen(false)}
        onSettingsSaved={(newSettings) => {
          setTtsSettings(newSettings);
          toastSuccess('Kitchen voice alert settings updated');
        }}
      />
    </div>
  );
};
