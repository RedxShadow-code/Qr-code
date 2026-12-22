/**
 * Content Management System (CMS) Service
 * Manages announcements, culinary articles, highlights, and diner FAQs
 * with real-time Cloud Firestore synchronization and local offline caching.
 */

import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  onSnapshot, 
  Unsubscribe 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ContentItem } from '../types/cms';

// Initial seed content for Sri Harivansh Kitchens
export const INITIAL_CMS_ITEMS: ContentItem[] = [
  {
    id: 'cms-announcement-ekadashi',
    tenantId: 'sri-harivansh',
    title: 'Ekadashi Vrat Special Sattvic Feast This Saturday',
    slug: 'ekadashi-vrat-special-menu',
    type: 'announcement',
    category: 'Special Events',
    summary: 'Join us for pure grain-free, rock-salt prepared Phalahari thalis and buckwheat delicacies crafted strictly in accord with Vedic fasting injunctions.',
    content: `## Sacred Ekadashi Feast
    
Join Sri Harivansh Kitchens this Saturday for our revered **Phalahari Mahotsav**.

### What Makes Our Ekadashi Menu Special:
* **Zero Cereal Grains**: Completely free of wheat, rice, lentils, and corn.
* **Pure Sendha Namak**: Prepared exclusively with unprocessed Himalayan pink rock salt.
* **Sacred Ingredients**: Buckwheat (*Kuttu*), Water Chestnut (*Singhara*), fresh churning butter (*Makkhan*), and organic makhana kheer.

Available for both Dine-in and Takeaway from 11:30 AM through 10:00 PM. Reservations recommended!`,
    author: 'Chef Radheshyam',
    imageUrl: '/images/sattvic_thali_hero_1782735771765.jpg',
    isPinned: true,
    status: 'published',
    publishedAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-01T10:00:00.000Z',
    tags: ['Ekadashi', 'Vrat', 'Phalahari', 'Pure Veg']
  },
  {
    id: 'cms-highlight-prana-window',
    tenantId: 'sri-harivansh',
    title: 'The 3-Hour Prana Window: Why Freshness Is Our Sacred Law',
    slug: '3-hour-prana-window-philosophy',
    type: 'highlight',
    category: 'Kitchen Philosophy',
    summary: 'Under the Charaka Samhita guideline, freshly prepared food contains maximum life-force energy. Here is why we never microwave or freeze our gravies.',
    content: `## The Living Philosophy of Prana

In the sacred kitchens of Vrindavan, cooking is not merely culinary art—it is an act of spiritual devotion (*Seva*).

### The Charaka Samhita Golden Rule:
1. **0 to 3 Hours (Sattvic Peak)**: The nourishment radiates pure *Prana* (vital cosmic life-force). Digestion is effortless, and the mind experiences natural tranquility.
2. **Beyond 3 Hours (Rajasic Heavy)**: Vitality wanes, food turns heavy and stimulating.
3. **Overnight / Frozen (Tamasic)**: Inert, induces sluggishness, brain-fog, and digestive strain.

At Sri Harivansh Kitchens, **every single subzi, dal, and bread is kneaded, rolled, and simmered fresh** in small handcrafted batches.`,
    author: 'Sri Harivansh Culina',
    imageUrl: '/images/sattvic_kitchen_atmosphere_1782735786161.jpg',
    isPinned: false,
    status: 'published',
    publishedAt: '2026-09-28T08:30:00.000Z',
    updatedAt: '2026-09-28T08:30:00.000Z',
    tags: ['Ayurveda', 'Prana', 'Philosophy', 'Charaka Samhita']
  },
  {
    id: 'cms-article-no-onion-garlic',
    tenantId: 'sri-harivansh',
    title: 'Beyond the Alliums: The Mental Clarity of Food Without Onion & Garlic',
    slug: 'benefits-of-no-onion-no-garlic',
    type: 'article',
    category: 'Ayurvedic Science',
    summary: 'Discover how hing (pure asafoetida), fresh ginger, crushed cumin, and whole spices produce depth and richness while preserving mental composure.',
    content: `## Why Sattvic Cuisine Excludes Alliums

To the uninitiated, preparing gourmet cuisine without onions or garlic seems challenging. Yet, in traditional Indian royal and temple kitchens, alliums are consciously excluded for psychological and spiritual clarity.

### The Ayurvedic Reason:
Onions and garlic belong to the *Tamasic* and *Rajasic* categories:
* They inflame the nervous system, agitating passion and restlessness (*Rajas*).
* They cloud meditative focus (*Tamas*).

### Our Culinary Secret: Pure Hing & Sun-Dried Herbs
We replace alliums with **pure hand-ground compounded asafoetida (Hing)** from Hathras, tempered in pure A2 Gir Cow Ghee, alongside freshly grated ginger, green chilies, and roasted cumin. The result is deeper flavor with zero digestive heaviness.`,
    author: 'Panditji Govind Das',
    imageUrl: '/images/sattvic_saffron_beverage_1782735803169.jpg',
    isPinned: false,
    status: 'published',
    publishedAt: '2026-09-20T12:00:00.000Z',
    updatedAt: '2026-09-20T12:00:00.000Z',
    tags: ['No Onion No Garlic', 'Hing', 'Temple Food', 'Digestion']
  },
  {
    id: 'cms-faq-ghee-and-oils',
    tenantId: 'sri-harivansh',
    title: 'What oils, fats, and sweeteners do you use in food preparation?',
    slug: 'faq-cooking-fats-and-sweeteners',
    type: 'faq',
    category: 'Ingredients & Purity',
    summary: 'We use strictly 100% bilona churned A2 cow ghee, cold-pressed mustard oil, and organic unrefined jaggery/mishri.',
    content: `### Our Cooking Mediums & Sweeteners

* **Bilona Churned A2 Cow Ghee**: Made from indigenous Gir cows using traditional earthen pots and wooden churners.
* **Cold-Pressed Oils**: Pure wood-pressed (*Kachi Ghani*) mustard and sesame oils for authentic regional delicacies. Zero refined or palm oils.
* **Natural Sweeteners**: Traditional unbleached palm jaggery (*Gur*), dhaga mishri (rock sugar crystals), and organic wild forest honey. Zero white refined sugar in traditional sweets.`,
    author: 'Purity Quality Assurance',
    isPinned: false,
    status: 'published',
    publishedAt: '2026-09-15T09:00:00.000Z',
    updatedAt: '2026-09-15T09:00:00.000Z',
    tags: ['A2 Ghee', 'Cold-Pressed', 'Jaggery', 'FAQ']
  }
];

const LOCAL_STORAGE_KEY_PREFIX = 'shk_cms_items_';

const PRESET_CMS_BY_TENANT: Record<string, ContentItem[]> = {
  'sri-harivansh': INITIAL_CMS_ITEMS,
  'royal-biryani': [
    {
      id: 'cms-rb-charcoal-dum',
      tenantId: 'royal-biryani',
      title: 'Weekend Nalli Nihari & Slow Clay-Pot Dum Pukht Special',
      slug: 'weekend-nalli-nihari-dum-pukht',
      type: 'announcement',
      category: 'Chef Specials',
      summary: 'Aged basmati biryanis sealed in dough-lidded handis over glowing wood charcoal and slow-braised overnight gravies.',
      content: 'Prepared over live charcoal embers with 100% certified halal cuts and dedicated vegetarian tandoor stations.',
      author: 'Ustad Farooq Qureshi',
      imageUrl: '/images/biryani_feast_1797439347305.jpg',
      isPinned: true,
      status: 'published',
      publishedAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
      tags: ['Dum Biryani', 'Charcoal Grill', 'Halal']
    }
  ],
  'trattoria-bella': [
    {
      id: 'cms-tbn-woodfired',
      tenantId: 'trattoria-bella',
      title: '48-Hour Sourdough Pizza & Summer Black Truffle Week',
      slug: 'woodfired-sourdough-truffle-week',
      type: 'announcement',
      category: 'Forno Specials',
      summary: 'Blistered Neapolitan pies baked at 450°C with San Marzano D.O.P. tomatoes and hand-cut truffle tagliatelle.',
      content: 'Crafted daily with imported Italian 00 flour, fresh fior di latte mozzarella, and cold-pressed olive oil.',
      author: 'Chef Marco Rossi',
      imageUrl: '/images/italian_pizza_pasta_1797439349210.jpg',
      isPinned: true,
      status: 'published',
      publishedAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
      tags: ['Woodfired Pizza', 'Fresh Pasta', 'Italian']
    }
  ]
};

// Helper to get local cache strictly isolated per tenantId
function getLocalCmsItems(tenantId: string): ContentItem[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${tenantId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[CMS] Failed to read cached items:', err);
  }
  return PRESET_CMS_BY_TENANT[tenantId] || [];
}

// Helper to save local cache
function saveLocalCmsItems(tenantId: string, items: ContentItem[]): void {
  try {
    localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${tenantId}`, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('shk_cms_updated', { detail: { tenantId, count: items.length } }));
  } catch (err) {
    console.warn('[CMS] Failed to write cached items:', err);
  }
}

/**
 * Fetch all CMS items for a tenant (from Firestore with local fallback)
 */
export async function getTenantCmsItems(tenantId: string = 'sri-harivansh'): Promise<ContentItem[]> {
  try {
    const colRef = collection(db, 'tenants', tenantId, 'content_items');
    const snap = await getDocs(colRef);
    if (!snap.empty) {
      const items: ContentItem[] = [];
      snap.forEach(docSnap => {
        const data = docSnap.data() as ContentItem;
        items.push({ ...data, id: docSnap.id });
      });
      saveLocalCmsItems(tenantId, items);
      return items;
    }
  } catch (err) {
    console.warn('[CMS] Firestore fetch skipped/failed, using local fallback:', err);
  }

  // Return local cache or seeds
  const local = getLocalCmsItems(tenantId);
  return local;
}

/**
 * Real-time listener for tenant CMS content items
 */
export function subscribeToCmsItems(
  tenantId: string = 'sri-harivansh',
  callback: (items: ContentItem[]) => void
): Unsubscribe {
  try {
    const colRef = collection(db, 'tenants', tenantId, 'content_items');
    return onSnapshot(colRef, (snap) => {
      if (!snap.empty) {
        const items: ContentItem[] = [];
        snap.forEach(docSnap => {
          items.push({ ...(docSnap.data() as ContentItem), id: docSnap.id });
        });
        saveLocalCmsItems(tenantId, items);
        callback(items);
      } else {
        // Fallback to local
        callback(getLocalCmsItems(tenantId));
      }
    }, (err) => {
      console.warn('[CMS] onSnapshot error, falling back to local storage:', err);
      callback(getLocalCmsItems(tenantId));
    });
  } catch (err) {
    console.warn('[CMS] Subscribe setup failed:', err);
    callback(getLocalCmsItems(tenantId));
    return () => {};
  }
}

/**
 * Create a new Content Item (CRUD - Create)
 */
export async function createCmsItem(
  tenantId: string, 
  item: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ContentItem> {
  const newItemId = `cms-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const fullItem: ContentItem = {
    ...item,
    id: newItemId,
    tenantId,
    publishedAt: item.status === 'published' ? (item.publishedAt || now) : '',
    updatedAt: now
  };

  // 1. Update local storage immediately for fast UI feedback
  const existing = getLocalCmsItems(tenantId);
  const updated = [fullItem, ...existing];
  saveLocalCmsItems(tenantId, updated);

  // 2. Persist to Firestore
  try {
    const docRef = doc(db, 'tenants', tenantId, 'content_items', newItemId);
    await setDoc(docRef, fullItem, { merge: true });
  } catch (err) {
    console.warn('[CMS] Firestore create sync deferred to offline queue:', err);
  }

  return fullItem;
}

/**
 * Update an existing Content Item (CRUD - Update)
 */
export async function updateCmsItem(
  tenantId: string, 
  itemId: string, 
  updates: Partial<ContentItem>
): Promise<ContentItem | null> {
  const existing = getLocalCmsItems(tenantId);
  const index = existing.findIndex(i => i.id === itemId);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updatedItem: ContentItem = {
    ...existing[index],
    ...updates,
    updatedAt: now
  };

  // 1. Local update
  existing[index] = updatedItem;
  saveLocalCmsItems(tenantId, existing);

  // 2. Firestore update
  try {
    const docRef = doc(db, 'tenants', tenantId, 'content_items', itemId);
    await setDoc(docRef, updatedItem, { merge: true });
  } catch (err) {
    console.warn('[CMS] Firestore update sync deferred:', err);
  }

  return updatedItem;
}

/**
 * Delete a Content Item (CRUD - Delete)
 */
export async function deleteCmsItem(tenantId: string, itemId: string): Promise<boolean> {
  // 1. Local delete
  const existing = getLocalCmsItems(tenantId);
  const filtered = existing.filter(i => i.id !== itemId);
  saveLocalCmsItems(tenantId, filtered);

  // 2. Firestore delete
  try {
    const docRef = doc(db, 'tenants', tenantId, 'content_items', itemId);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn('[CMS] Firestore delete sync deferred:', err);
  }

  return true;
}
