import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { triggerHaptic } from '../utils/haptics';
import {
  AUTH_SESSION_CLEARED_EVENT,
  TENANT_SWITCHED_EVENT,
  getScopedStorageKey,
  getTenantStorageScope,
  isDemoModeRoute,
  resolveActiveTenantFromLocation,
} from '../utils/tenantIsolation';

export interface CartItem {
  id: string; // unique item id combining dishId and options
  dishId: string;
  name: string;
  region: string;
  basePrice: number;
  quantity: number;
  portionSize?: string;
  excludedSides?: string[];
  spiceLevel?: string;
  sweetnessLevel?: string;
  components: { name: string; countAdjustment: number; extraPrice: number }[];
  specialRequest: string;
  itemTotal: number;
}

export type DeliveryType = 'dine-in' | 'delivery' | 'pickup' | 'office';

interface ScopedCartSnapshot {
  items: CartItem[];
  orderNotes: string;
  deliveryType: DeliveryType;
  tableNumber: string;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: Omit<CartItem, 'id' | 'itemTotal'>) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  deliveryType: DeliveryType;
  setDeliveryType: (type: DeliveryType) => void;
  tableNumber: string;
  setTableNumber: (table: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  customerPhone: string;
  setCustomerPhone: (phone: string) => void;
  pickupTime: string;
  setPickupTime: (time: string) => void;
  deliveryAddress: string;
  setDeliveryAddress: (address: string) => void;
  orderNotes: string;
  setOrderNotes: (notes: string) => void;
  cartCount: number;
  cartTotal: number;
  cartPulseSeq: number;
  activeCartScope: string;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function extractExplicitTableFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.split('?')[1] || '');
    const tableParam = params.get('table') || hashParams.get('table');
    return tableParam && tableParam.trim() ? tableParam.trim() : null;
  } catch {
    return null;
  }
}

function extractInitialTable(): string {
  return extractExplicitTableFromUrl() || '01';
}

function readScopedCart(scopeTenantId: string, isDemo: boolean): ScopedCartSnapshot {
  const explicitUrlTable = extractExplicitTableFromUrl();
  const defaultSnapshot: ScopedCartSnapshot = {
    items: [],
    orderNotes: '',
    deliveryType: 'dine-in',
    tableNumber: explicitUrlTable || '01',
  };
  if (typeof window === 'undefined') return defaultSnapshot;
  try {
    const key = getScopedStorageKey(scopeTenantId, 'cart_v1', isDemo);
    const storage = isDemo ? sessionStorage : localStorage;
    const raw = storage.getItem(key);
    if (!raw) return defaultSnapshot;
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed?.items) ? parsed.items : [];
    return {
      items,
      orderNotes: typeof parsed?.orderNotes === 'string' ? parsed.orderNotes : '',
      deliveryType: parsed?.deliveryType || 'dine-in',
      tableNumber:
        explicitUrlTable ||
        (items.length > 0 && typeof parsed?.tableNumber === 'string' ? parsed.tableNumber : '01'),
    };
  } catch {
    return defaultSnapshot;
  }
}

function writeScopedCart(scopeTenantId: string, isDemo: boolean, snapshot: ScopedCartSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getScopedStorageKey(scopeTenantId, 'cart_v1', isDemo);
    const storage = isDemo ? sessionStorage : localStorage;
    storage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const resolveScope = () => {
    const demo = isDemoModeRoute();
    const tid = resolveActiveTenantFromLocation('sri-harivansh');
    return { tid, demo, scopeKey: getTenantStorageScope(tid, demo) };
  };

  const initialScope = resolveScope();
  const initialCart = readScopedCart(initialScope.tid, initialScope.demo);

  const [scopeState, setScopeState] = useState(initialScope);
  const [cartItems, setCartItems] = useState<CartItem[]>(initialCart.items);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartPulseSeq, setCartPulseSeq] = useState(0);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(initialCart.deliveryType);
  const [tableNumber, setTableNumber] = useState<string>(initialCart.tableNumber);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [pickupTime, setPickupTime] = useState<string>('20-30 Mins (Standard)');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState<string>(initialCart.orderNotes);

  // Sync cart cleanly when switching between /demo, /menu?tenant=a, and /menu?tenant=b
  const syncScopeIfChanged = (explicitTenantId?: string) => {
    const demo = isDemoModeRoute();
    const tid = explicitTenantId || resolveActiveTenantFromLocation('sri-harivansh');
    const nextScopeKey = getTenantStorageScope(tid, demo);
    setScopeState((prev) => {
      if (prev.scopeKey === nextScopeKey) return prev;
      const loaded = readScopedCart(tid, demo);
      setCartItems(loaded.items);
      setOrderNotes(loaded.orderNotes);
      setDeliveryType(loaded.deliveryType);
      setTableNumber(loaded.tableNumber);
      setIsCartOpen(false);
      return { tid, demo, scopeKey: nextScopeKey };
    });
  };

  useEffect(() => {
    const onTenantSwitched = (e: Event) => {
      const detailTenantId = (e as CustomEvent<{ tenantId?: string }>)?.detail?.tenantId;
      syncScopeIfChanged(detailTenantId);
    };
    const onAuthCleared = () => {
      setCartItems([]);
      setOrderNotes('');
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setIsCartOpen(false);
      // Clear current scope cart persistence
      writeScopedCart(scopeState.tid, scopeState.demo, {
        items: [],
        orderNotes: '',
        deliveryType: 'dine-in',
        tableNumber: '01',
      });
    };
    const onRouteChange = () => syncScopeIfChanged();

    window.addEventListener(TENANT_SWITCHED_EVENT, onTenantSwitched);
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, onAuthCleared);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener(TENANT_SWITCHED_EVENT, onTenantSwitched);
      window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, onAuthCleared);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, [scopeState.tid, scopeState.demo]);

  // Persist scoped cart changes cleanly into tenant- or demo-isolated storage
  useEffect(() => {
    writeScopedCart(scopeState.tid, scopeState.demo, {
      items: cartItems,
      orderNotes,
      deliveryType,
      tableNumber,
    });
  }, [cartItems, orderNotes, deliveryType, tableNumber, scopeState.tid, scopeState.demo]);

  const calculateItemTotal = (item: Omit<CartItem, 'id' | 'itemTotal'>): number => {
    let extra = 0;
    item.components.forEach(c => {
      if (c.countAdjustment > 0) {
        extra += c.countAdjustment * c.extraPrice;
      }
    });
    return (item.basePrice + extra) * item.quantity;
  };

  const addToCart = (newItemInput: Omit<CartItem, 'id' | 'itemTotal'>) => {
    triggerHaptic('light');

    const configString = JSON.stringify({
      dishId: newItemInput.dishId,
      portion: newItemInput.portionSize || '',
      excluded: [...(newItemInput.excludedSides || [])].sort(),
      spice: newItemInput.spiceLevel || '',
      sweet: newItemInput.sweetnessLevel || '',
      comp: newItemInput.components,
      req: newItemInput.specialRequest || ''
    });
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < configString.length; i++) {
      const ch = configString.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + (i & 0xff);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    const uniqueId = `${newItemInput.dishId}-${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}`;

    setCartItems(prev => {
      const existingIndex = prev.findIndex(item => item.id === uniqueId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const newQty = existing.quantity + newItemInput.quantity;
        const newTotal = calculateItemTotal({ ...existing, quantity: newQty });
        updated[existingIndex] = {
          ...existing,
          quantity: newQty,
          itemTotal: newTotal
        };
        return updated;
      } else {
        const itemTotal = calculateItemTotal(newItemInput);
        return [...prev, { ...newItemInput, id: uniqueId, itemTotal }];
      }
    });
    setCartPulseSeq((seq) => seq + 1);
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    triggerHaptic('light');
    setCartItems(prev => {
      return prev.map(item => {
        if (item.id === id) {
          const newQty = Math.max(1, item.quantity + delta);
          const itemTotal = calculateItemTotal({ ...item, quantity: newQty });
          return { ...item, quantity: newQty, itemTotal };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
    setCartPulseSeq((seq) => seq + 1);
  };

  const clearCart = () => {
    setCartItems([]);
    setOrderNotes('');
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.itemTotal, 0);

  return (
    <CartContext.Provider value={{
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isCartOpen,
      setIsCartOpen,
      deliveryType,
      setDeliveryType,
      tableNumber,
      setTableNumber,
      customerName,
      setCustomerName,
      customerPhone,
      setCustomerPhone,
      pickupTime,
      setPickupTime,
      deliveryAddress,
      setDeliveryAddress,
      orderNotes,
      setOrderNotes,
      cartCount,
      cartTotal,
      cartPulseSeq,
      activeCartScope: scopeState.scopeKey,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
