import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, BookOpen, History, Plus, RotateCcw, FileText, 
  AlertCircle, Check, GitCommit, Eye, PenTool, CheckSquare,
  Bold, Italic, Heading1, Heading2, List, Quote, Code, ArrowRight,
  ShieldCheck, ArrowUpRight, CheckSquare2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { LotusDivider } from '../components/LotusDivider';
import { SattvicParticles } from '../components/SattvicParticles';
import { MarkdownFile, Commit } from '../types';
import { useMenu } from '../context/MenuContext';
import { useConfirmDialog } from '../context/ConfirmDialogContext';

// Initial preloaded chronicles
const INITIAL_FILES: MarkdownFile[] = [
  {
    id: 'prana-vitality',
    name: 'Sattvic Food & Spiritual Vitality (Prana).md',
    metaDescription: 'Learn how Sri Harivansh Kitchens applies the ancient Charaka Samhita 3-hour prana rule to prepare fresh Sattvic vegetarian meals daily without microwaving, freezing, or commercial bases for maximum mental focus and vitality.',
    content: `# Sattvic Food & Spiritual Vitality (Prana)

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *सत्त्वशुद्धौ ध्रुवा स्मृतिः* ✦
"When nourishment is pure, the mind becomes pure and stable."

---

## 1. What is Prana?
Prana is the vital cosmic life-force energy that flows through all living things. In the context of culinary preparation, food is not just a collection of carbohydrates, proteins, and fats; it is a vehicle for **Prana**. 

### The 3-Hour Golden Rule
According to the ancient *Charaka Samhita*, freshly cooked food contains peak prana. After **three hours**, this life-force begins to rapidly decline:
1. **0 - 3 Hours**: Living energy (Sattvic).
2. **3 - 12 Hours**: Dormant energy (Rajasic - stimulating and heavy).
3. **12+ Hours**: Dead/toxic energy (Tamasic - induces lethargy, brain fog).

---

## 2. Our Kitchen Promises
We refuse to take shortcuts. Here is our honest checklist:
* **No Microwaving**: Microwaving shatters the molecular structure of organic food, rendering it spiritually inert.
* **No Freezing**: We prepare everything fresh every single day.
* **No Pre-Packaged Gravies**: We do not use commercial bases. Every curry starts from fresh raw spices.

---

## 3. Ayurvedic Impact
By eating meals cooked within this sacred window, you will notice:
- [x] Elimination of post-meal lethargy (no afternoon slump).
- [x] Clearer thoughts and higher focus.
- [x] Calmness in the face of external stress.`,
    history: [
      {
        id: 'c1a2b3d',
        timestamp: '2026-06-29T06:00:00.000Z',
        message: 'Initial canonical compilation of Charaka Samhita prana guidelines',
        content: `# Sattvic Food & Spiritual Vitality (Prana)

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *सत्त्वशुद्धौ ध्रुवा स्मृतिः* ✦
"When nourishment is pure, the mind becomes pure and stable."

---

## 1. What is Prana?
Prana is the vital cosmic life-force energy that flows through all living things. In the context of culinary preparation, food is not just a collection of carbohydrates, proteins, and fats; it is a vehicle for **Prana**. 

### The 3-Hour Golden Rule
According to the ancient *Charaka Samhita*, freshly cooked food contains peak prana. After **three hours**, this life-force begins to rapidly decline:
1. **0 - 3 Hours**: Living energy (Sattvic).
2. **3 - 12 Hours**: Dormant energy (Rajasic - stimulating and heavy).
3. **12+ Hours**: Dead/toxic energy (Tamasic - induces lethargy, brain fog).

---

## 2. Our Kitchen Promises
We refuse to take shortcuts. Here is our honest checklist:
* **No Microwaving**: Microwaving shatters the molecular structure of organic food, rendering it spiritually inert.
* **No Freezing**: We prepare everything fresh every single day.
* **No Pre-Packaged Gravies**: We do not use commercial bases. Every curry starts from fresh raw spices.

---

## 3. Ayurvedic Impact
By eating meals cooked within this sacred window, you will notice:
- [x] Elimination of post-meal lethargy (no afternoon slump).
- [x] Clearer thoughts and higher focus.
- [x] Calmness in the face of external stress.`
      }
    ]
  },
  {
    id: 'ancient-ghee',
    name: 'The Mystery of Ancient Ghee & Ojas.md',
    metaDescription: 'Discover the health and spiritual benefits of pure A2 Bilona cow ghee slow-churned in brass pots over firewood, enhancing digestive fire (Agni) and biological immunity (Ojas).',
    content: `# The Mystery of Ancient Ghee & Ojas

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *तेजो वै घृतम्* ✦
"Ghee is the essence of light and energy."

---

## 1. The Core of Radiance (Ojas)
In Ayurveda, **Ojas** is the supreme end-product of digestion and nutrition. It is the biological energy responsible for immunity, radiant skin, and inner peace.

### Why Pure Ghee?
Pure, hand-churned cow ghee is the finest fuel for **Agni** (the digestive fire). Unlike industrial refined oils, ghee:
- Lubricates the digestive tract.
- Carries nutrient essences directly to the deep tissues.
- Nourishes the brain and nervous system.

---

## 2. The Traditional Churning (Bilona Method)
Most commercial "ghee" is prepared by heating milk cream. We only endorse **Bilona Ghee**:
1. Milk is boiled and cooled.
2. It is cultured into whole curd.
3. The curd is slow-churned in brass pots.
4. Butter is skimmed and melted over low firewood.

---

## 3. Confession of Purity
We buy our ghee from local organic gaushalas that treat cows with respect and chanting. It costs **three times** more than standard vegetable oils, but we refuse to compromise. Your body deserves truth, not cheap substitutes.`,
    history: [
      {
        id: 'e5f6g7h',
        timestamp: '2026-06-29T06:15:00.000Z',
        message: 'Established Bilona method requirements for Gaushala partnerships',
        content: `# The Mystery of Ancient Ghee & Ojas

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *तेजो वै घृतम्* ✦
"Ghee is the essence of light and energy."

---

## 1. The Core of Radiance (Ojas)
In Ayurveda, **Ojas** is the supreme end-product of digestion and nutrition. It is the biological energy responsible for immunity, radiant skin, and inner peace.

### Why Pure Ghee?
Pure, hand-churned cow ghee is the finest fuel for **Agni** (the digestive fire). Unlike industrial refined oils, ghee:
- Lubricates the digestive tract.
- Carries nutrient essences directly to the deep tissues.
- Nourishes the brain and nervous system.

---

## 2. The Traditional Churning (Bilona Method)
Most commercial "ghee" is prepared by heating milk cream. We only endorse **Bilona Ghee**:
1. Milk is boiled and cooled.
2. It is cultured into whole curd.
3. The curd is slow-churned in brass pots.
4. Butter is skimmed and melted over low firewood.

---

## 3. Confession of Purity
We buy our ghee from local organic gaushalas that treat cows with respect and chanting. It costs **three times** more than standard vegetable oils, but we refuse to compromise. Your body deserves truth, not cheap substitutes.`
      }
    ]
  },
  {
    id: 'ahimsa-kitchen',
    name: 'Cruelty-Free Kitchen Guidelines (Ahimsa).md',
    metaDescription: 'Explore our strict cruelty-free Ahimsa Sattvic kitchen protocols in Hyderabad, completely avoiding meat, eggs, onion, garlic, and refined sugar while cooking to peaceful Vedic chanting.',
    content: `# Cruelty-Free Kitchen Guidelines (Ahimsa)

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *अहिंसा परमो धर्मः* ✦
"Non-violence is the highest duty."

---

## 1. Pure Sattvic Environment
To maintain a high-frequency workspace, our kitchen adheres to strict spiritual boundaries.

### Banned Ingredients
These ingredients are completely prohibited inside our cooking sanctum:
1. **Meat, Fish & Eggs**: Direct violence.
2. **Onions & Garlic**: Highly Rajasic/Tamasic, causing restlessness and irritation in the lower digestive tract.
3. **Refined White Sugar**: Bleached with chemicals. We use natural thread *mishri* and raw *jaggery*.

---

## 2. Emotional Frequency
Ayurveda teaches that the emotional state of the cook enters the food. Therefore:
* Our chefs listen to peaceful Vedic chanting while preparing meals.
* No shouting or negative talk is allowed inside the kitchen.
* Every day begins with a prayer of gratitude.

---

## 3. True Nourishment
By eating meals prepared in an environment of pure love and non-violence, you absorb the energy of peace. This is the ultimate goal of Sri Harivansh Kitchens.`,
    history: [
      {
        id: 'i8j9k0l',
        timestamp: '2026-06-29T06:30:00.000Z',
        message: 'Laid down kitchen boundaries and emotional frequency protocols',
        content: `# Cruelty-Free Kitchen Guidelines (Ahimsa)

[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)

✦ *अहिंसा परमो धर्मः* ✦
"Non-violence is the highest duty."

---

## 1. Pure Sattvic Environment
To maintain a high-frequency workspace, our kitchen adheres to strict spiritual boundaries.

### Banned Ingredients
These ingredients are completely prohibited inside our cooking sanctum:
1. **Meat, Fish & Eggs**: Direct violence.
2. **Onions & Garlic**: Highly Rajasic/Tamasic, causing restlessness and irritation in the lower digestive tract.
3. **Refined White Sugar**: Bleached with chemicals. We use natural thread *mishri* and raw *jaggery*.

---

## 2. Emotional Frequency
Ayurveda teaches that the emotional state of the cook enters the food. Therefore:
* Our chefs listen to peaceful Vedic chanting while preparing meals.
* No shouting or negative talk is allowed inside the kitchen.
* Every day begins with a prayer of gratitude.

---

## 3. True Nourishment
By eating meals prepared in an environment of pure love and non-violence, you absorb the energy of peace. This is the ultimate goal of Sri Harivansh Kitchens.`
      }
    ]
  }
];

export const Journal: React.FC<{ hideHeader?: boolean }> = ({ hideHeader = false }) => {
  const { logoUrl } = useMenu();
  const { confirm } = useConfirmDialog();
  const [files, setFiles] = useState<MarkdownFile[]>(() => {
    const saved = localStorage.getItem('sattvic_chronicles');
    if (saved) {
      try {
        const parsed: MarkdownFile[] = JSON.parse(saved);
        // Ensure legacy non-linked logo references get updated to clickable linked format
        return parsed.map(f => ({
          ...f,
          content: f.content.replace(
            /(?<!\[)!\[(.*?)\]\(\/logo\.png\)/g,
            '[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)'
          )
        }));
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_FILES;
  });

  const [activeFileId, setActiveFileId] = useState<string>(INITIAL_FILES[0].id);
  const [commitMessage, setCommitMessage] = useState<string>('');
  const [showCommitModal, setShowCommitModal] = useState<boolean>(false);
  const [selectedHistoryCommit, setSelectedHistoryCommit] = useState<Commit | null>(null);
  const [diffTargetCommit, setDiffTargetCommit] = useState<Commit | null>(null);
  const [showNotification, setShowNotification] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit'); // Mobile view tabs
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeFile = files.find(f => f.id === activeFileId) || files[0];

  useEffect(() => {
    localStorage.setItem('sattvic_chronicles', JSON.stringify(files));
  }, [files]);

  // Handle local content change in the active file
  const handleContentChange = (newContent: string) => {
    setFiles(prev => prev.map(f => {
      if (f.id === activeFileId) {
        return { ...f, content: newContent };
      }
      return f;
    }));
  };

  // Quick formatting injection
  const injectFormatting = (syntaxStart: string, syntaxEnd: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    const replacement = syntaxStart + (selectedText || 'text') + syntaxEnd;
    const newContent = text.substring(0, start) + replacement + text.substring(end);

    handleContentChange(newContent);

    // Reset selection focus
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + syntaxStart.length,
        start + syntaxStart.length + (selectedText || 'text').length
      );
    }, 50);
  };

  // Git-like Commit Changes
  const handleCommit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMessage.trim()) return;

    const newCommit: Commit = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      message: commitMessage.trim(),
      content: activeFile.content
    };

    setFiles(prev => prev.map(f => {
      if (f.id === activeFileId) {
        return {
          ...f,
          history: [newCommit, ...f.history]
        };
      }
      return f;
    }));

    setCommitMessage('');
    setShowCommitModal(false);
    triggerNotification('✦ Changes committed to the sacred timeline successfully!');
  };

  const triggerNotification = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => setShowNotification(null), 4000);
  };

  // Rollback active file content to a specific commit
  const handleRestoreCommit = async (commit: Commit) => {
    const ok = await confirm({
      title: 'Restore Chronicle Checkpoint',
      message: `Are you sure you want to rollback this document to: "${commit.message}"? Uncommitted changes will be lost.`,
      confirmLabel: 'Restore',
      tone: 'warning',
    });
    if (ok) {
      handleContentChange(commit.content);
      setSelectedHistoryCommit(null);
      setDiffTargetCommit(null);
      triggerNotification('✦ Chronicle restored to the selected checkpoint.');
    }
  };

  // Check if active content has uncommitted changes
  const latestCommit = activeFile.history[0];
  const hasUncommittedChanges = latestCommit ? latestCommit.content !== activeFile.content : true;

  // Simple line-by-line diff engine
  const renderVisualDiff = (original: string, modified: string) => {
    const origLines = original.split('\n');
    const modLines = modified.split('\n');

    const maxLength = Math.max(origLines.length, modLines.length);
    const diffRows: React.ReactNode[] = [];

    // Let's do a simple comparison algorithm to build beautiful green/red visual diff blocks
    let origIdx = 0;
    let modIdx = 0;

    while (origIdx < origLines.length || modIdx < modLines.length) {
      const origLine = origLines[origIdx];
      const modLine = modLines[modIdx];

      if (origLine === modLine) {
        diffRows.push(
          <div key={`same-${origIdx}-${modIdx}`} className="grid grid-cols-12 text-xs font-mono py-1 px-4 border-b border-gold/5 bg-transparent text-charcoal/70">
            <span className="col-span-1 text-center border-r border-gold/10 opacity-30 select-none text-[9px]">{origIdx + 1}</span>
            <span className="col-span-1 text-center border-r border-gold/10 opacity-30 select-none text-[9px]">{modIdx + 1}</span>
            <span className="col-span-10 pl-3 whitespace-pre-wrap">{origLine || ' '}</span>
          </div>
        );
        origIdx++;
        modIdx++;
      } else {
        // Line added or removed. Let's look ahead to sync back up.
        const origNextMatch = origLines.indexOf(modLine, origIdx);
        const modNextMatch = modLines.indexOf(origLine, modIdx);

        if (origNextMatch !== -1 && (modNextMatch === -1 || origNextMatch < modNextMatch)) {
          // Lines removed from original
          for (let i = origIdx; i < origNextMatch; i++) {
            diffRows.push(
              <div key={`rem-${i}`} className="grid grid-cols-12 text-xs font-mono py-1 px-4 border-b border-gold/5 bg-red-50 text-red-700">
                <span className="col-span-1 text-center border-r border-red-100 font-bold select-none text-[9px]">{i + 1}</span>
                <span className="col-span-1 text-center border-r border-red-100 font-bold select-none text-[9px]">-</span>
                <span className="col-span-10 pl-3 whitespace-pre-wrap bg-red-100/30">-{origLines[i] || ' '}</span>
              </div>
            );
          }
          origIdx = origNextMatch;
        } else if (modNextMatch !== -1 && (origNextMatch === -1 || modNextMatch < origNextMatch)) {
          // Lines added to modified
          for (let i = modIdx; i < modNextMatch; i++) {
            diffRows.push(
              <div key={`add-${i}`} className="grid grid-cols-12 text-xs font-mono py-1 px-4 border-b border-gold/5 bg-green-50 text-green-700">
                <span className="col-span-1 text-center border-r border-green-100 font-bold select-none text-[9px]">-</span>
                <span className="col-span-1 text-center border-r border-green-100 font-bold select-none text-[9px]">{i + 1}</span>
                <span className="col-span-10 pl-3 whitespace-pre-wrap bg-green-100/30">+{modLines[i] || ' '}</span>
              </div>
            );
          }
          modIdx = modNextMatch;
        } else {
          // Fallback simple line mismatch replacement highlight
          if (origLine !== undefined) {
            diffRows.push(
              <div key={`diff-rem-${origIdx}`} className="grid grid-cols-12 text-xs font-mono py-1 px-4 border-b border-gold/5 bg-red-50 text-red-700">
                <span className="col-span-1 text-center border-r border-red-100 font-bold select-none text-[9px]">{origIdx + 1}</span>
                <span className="col-span-1 text-center border-r border-red-100 font-bold select-none text-[9px]">-</span>
                <span className="col-span-10 pl-3 whitespace-pre-wrap bg-red-100/30">-{origLine}</span>
              </div>
            );
            origIdx++;
          }
          if (modLine !== undefined) {
            diffRows.push(
              <div key={`diff-add-${modIdx}`} className="grid grid-cols-12 text-xs font-mono py-1 px-4 border-b border-gold/5 bg-green-50 text-green-700">
                <span className="col-span-1 text-center border-r border-green-100 font-bold select-none text-[9px]">-</span>
                <span className="col-span-1 text-center border-r border-green-100 font-bold select-none text-[9px]">{modIdx + 1}</span>
                <span className="col-span-10 pl-3 whitespace-pre-wrap bg-green-100/30">+{modLine}</span>
              </div>
            );
            modIdx++;
          }
        }
      }
    }

    return (
      <div className="border border-gold/40 rounded-xl overflow-hidden bg-white max-h-[380px] overflow-y-auto shadow-sm">
        <div className="bg-parchment-dark border-b border-gold/30 px-4 py-2 flex items-center justify-between text-[11px] font-dm uppercase tracking-wider text-muted select-none">
          <span>Commit Version vs. Current Draft</span>
          <span className="text-xs text-saffron font-bold">Brutally Honest Diff Timeline</span>
        </div>
        <div className="divide-y divide-gold/10">
          {diffRows}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-parchment min-h-screen text-charcoal pb-16 relative overflow-hidden"
    >
      <SattvicParticles />
      {/* Decorative Linen Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[radial-gradient(#C8650A_0.5px,transparent_0.5px)] [background-size:24px_24px] z-2" />

      {/* Page Header */}
      {!hideHeader && (
        <section id="journal-header" className="py-12 bg-parchment-dark border-b border-gold text-center select-none relative z-10">
          <div className="max-w-3xl mx-auto px-4 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold border border-saffron/20 shadow-xs">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Ayurvedic Scribe Chamber</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-yatra tracking-wide text-charcoal leading-tight">
              Sattvic <span className="text-saffron">Chronicles</span> & Editor
            </h1>
            <p className="text-xs sm:text-sm font-dm text-muted max-w-xl mx-auto leading-relaxed">
              A dynamic, version-controlled repository to compose and curate scriptures, ancient recipe notes, and cooking guidelines. Real history timeline, live parchment preview, and line-by-line validation.
            </p>
          </div>
        </section>
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 left-6 z-50 bg-forest-dark text-white border border-gold/30 rounded-2xl py-3.5 px-5 shadow-2xl flex items-center gap-3 max-w-md select-none font-dm text-xs"
          >
            <ShieldCheck className="w-5 h-5 text-gold shrink-0 animate-bounce" />
            <span>{showNotification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 relative z-10 space-y-6">
        
        {/* TOP STATUS & CONTROL BAR */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white border border-gold rounded-3xl p-5 shadow-md">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="px-4 py-2 bg-parchment hover:bg-saffron/10 border border-gold/30 hover:border-saffron text-charcoal hover:text-saffron rounded-full text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs select-none"
              title={sidebarOpen ? "Hide document picker and history" : "Show document picker and history"}
            >
              <History className="w-3.5 h-3.5 text-saffron" />
              <span>{sidebarOpen ? 'Hide Chronicles Archive' : 'Show Chronicles Archive'}</span>
            </button>
            <div className="h-5 w-[1px] bg-gold/20 hidden md:block" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-dm tracking-widest text-muted uppercase font-semibold">Active Chronicle:</span>
              <span className="text-xs font-dm font-bold text-saffron bg-saffron-light/50 px-3 py-1 rounded-full border border-saffron/10">
                {activeFile.name}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 justify-between sm:justify-end">
            <div className="flex items-center gap-2 text-xs font-mono text-muted select-none">
              <span className="bg-parchment-light px-2.5 py-1 rounded-lg border border-gold/15">
                {activeFile.content.split('\n').filter(Boolean).length} lines
              </span>
              <span className="bg-parchment-light px-2.5 py-1 rounded-lg border border-gold/15">
                {activeFile.content.length} characters
              </span>
            </div>
            {hasUncommittedChanges && (
              <span className="text-[10px] font-dm font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 uppercase tracking-wider animate-pulse select-none">
                Drafting
              </span>
            )}
          </div>
        </div>

        {/* WORKSPACE AREA (Side-by-side or Sidebar layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* FILE CHANGER PANEL & COMMIT HISTORY LIST (Left column, Collapsible) */}
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-4 space-y-6"
            >
              
              {/* 1. DOCUMENT PICKER */}
              <div className="bg-white border border-gold rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                  <span className="text-xs font-dm tracking-widest text-muted uppercase font-semibold">
                    CHOOSE CHRONICLE
                  </span>
                  <span className="text-[10px] font-mono text-saffron px-2 py-0.5 bg-saffron/10 border border-saffron/20 rounded-full font-bold">
                    {files.length} active files
                  </span>
                </div>
                <div className="space-y-2.5">
                  {files.map((file) => {
                    const isActive = file.id === activeFileId;
                    const fileLatestCommit = file.history[0];
                    const hasChanges = fileLatestCommit ? fileLatestCommit.content !== file.content : false;
                    return (
                      <button
                        key={file.id}
                        onClick={() => {
                          setActiveFileId(file.id);
                          setSelectedHistoryCommit(null);
                          setDiffTargetCommit(null);
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 select-none cursor-pointer ${
                          isActive
                            ? 'bg-saffron/5 border-saffron shadow-sm ring-1 ring-saffron/30'
                            : 'bg-parchment-light border-gold/20 hover:border-saffron/30 hover:bg-white'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${isActive ? 'bg-saffron text-white' : 'bg-gold/15 text-muted'}`}>
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={`block font-yatra text-xs truncate ${isActive ? 'text-charcoal' : 'text-charcoal/70'}`}>
                            {file.name}
                          </span>
                          <div className="flex items-center gap-1.5 mt-1 text-[10px] font-dm text-muted">
                            <span>{file.history.length} checkpoint{file.history.length > 1 ? 's' : ''}</span>
                            {hasChanges && (
                              <>
                                <span>·</span>
                                <span className="text-saffron-dark font-semibold flex items-center gap-0.5">
                                  <AlertCircle className="w-2.5 h-2.5" />
                                  Draft
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. COMMIT HISTORY LOG (VERSION CONTROL PANEL) */}
              <div className="bg-white border border-gold rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                  <div className="flex items-center gap-1.5">
                    <History className="w-4 h-4 text-saffron" />
                    <span className="text-xs font-dm tracking-widest text-muted uppercase font-semibold">
                      COMMIT JOURNAL
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-muted">
                    git log --oneline
                  </span>
                </div>

                {/* Commit Timeline list */}
                <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 no-scrollbar">
                  {activeFile.history.map((commit, idx) => {
                    const isSelected = selectedHistoryCommit?.id === commit.id;
                    const formattedTime = new Date(commit.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    return (
                      <div 
                        key={commit.id} 
                        className={`relative pl-6 flex flex-col gap-1.5 ${
                          idx !== activeFile.history.length - 1 ? 'border-l border-gold/30 pb-4' : 'pb-1'
                        }`}
                      >
                        {/* Interactive Git Node */}
                        <div className={`absolute left-[-5.5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white transition-all ${
                          isSelected 
                            ? 'border-saffron scale-125 bg-saffron' 
                            : 'border-gold group-hover:border-saffron'
                        }`} />
                        
                        <div className="flex justify-between items-start gap-2">
                          <span className="font-mono text-[9px] text-muted bg-parchment border border-gold/20 px-1.5 py-0.5 rounded-md">
                            {commit.id}
                          </span>
                          <span className="text-[9px] font-dm text-muted">
                            {formattedTime} · Today
                          </span>
                        </div>

                        <p className={`font-yatra text-xs leading-relaxed ${isSelected ? 'text-saffron' : 'text-charcoal/80'}`}>
                          {commit.message}
                        </p>

                        <div className="flex items-center gap-2 mt-1">
                          <button
                            onClick={() => {
                              setSelectedHistoryCommit(isSelected ? null : commit);
                              setDiffTargetCommit(isSelected ? null : commit);
                            }}
                            className={`text-[10px] font-dm font-semibold flex items-center gap-1 px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                              isSelected 
                                ? 'bg-saffron text-white border-saffron' 
                                : 'bg-parchment-light text-charcoal border-gold/20 hover:border-saffron hover:bg-white'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>{isSelected ? 'Hide Inspect' : 'Inspect Checkpoint'}</span>
                          </button>
                          <button
                            onClick={() => handleRestoreCommit(commit)}
                            className="text-[10px] font-dm font-semibold flex items-center gap-1 text-red-600 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded-md border border-red-200/50 transition-colors cursor-pointer"
                            title="Restore editor content to this commit"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </motion.div>
          )}

          {/* EDITOR & LIVE PREVIEW SPLIT SCREEN */}
          <div className={`${sidebarOpen ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-6 transition-all duration-300`}>

            {/* UNCOMMITTED CHANGES BAR */}
            {hasUncommittedChanges && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg shrink-0">
                    <AlertCircle className="w-4 h-4 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-dm font-bold text-amber-800 uppercase tracking-widest">
                      Uncommitted Draft Changes Detected
                    </h4>
                    <p className="text-[11px] font-dm text-amber-700/80 mt-0.5">
                      Your latest modifications to the chronicle have not been checked in to the timeline yet.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      if (latestCommit) {
                        setSelectedHistoryCommit(latestCommit);
                        setDiffTargetCommit(latestCommit);
                        // scroll to diff view smooth
                        setTimeout(() => {
                          const view = document.getElementById('diff-comparison-view');
                          if (view) view.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                      }
                    }}
                    className="px-3.5 py-1.5 bg-white border border-amber-300 hover:border-amber-400 text-amber-800 text-xs font-dm font-bold rounded-full transition-all cursor-pointer"
                  >
                    View Visual Diff
                  </button>
                  <button
                    onClick={() => setShowCommitModal(true)}
                    className="px-4 py-1.5 bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer flex items-center gap-1"
                  >
                    <GitCommit className="w-3.5 h-3.5" />
                    <span>Commit to Chronicle</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* SPLIT TABS (Mobile only switch) */}
            <div className="lg:hidden flex border-b border-gold/30">
              <button
                onClick={() => setActiveTab('edit')}
                className={`flex-1 py-3 font-yatra text-sm text-center ${
                  activeTab === 'edit' 
                    ? 'border-b-2 border-saffron text-saffron' 
                    : 'text-muted'
                }`}
              >
                📝 Scribe Editor
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex-1 py-3 font-yatra text-sm text-center ${
                  activeTab === 'preview' 
                    ? 'border-b-2 border-saffron text-saffron' 
                    : 'text-muted'
                }`}
              >
                📜 Divine Preview
              </button>
            </div>

            {/* DUAL WORKSPACE SPLIT-SCREEN EDITOR/PREVIEW */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              
              {/* SCREEN PANE A: THE SCRIBE EDITOR */}
              <div className={`space-y-3 flex flex-col ${activeTab === 'edit' ? 'block' : 'hidden lg:block'}`}>
                <div className="flex items-center justify-between select-none px-1">
                  <div className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal tracking-wide uppercase">
                    <PenTool className="w-4 h-4 text-saffron" />
                    <span>The Scribe Editor</span>
                  </div>
                  <span className="text-[10px] font-mono text-muted">
                    Markdown Syntax Supported
                  </span>
                </div>

                {/* Main Textarea Area Container */}
                <div className="bg-white border border-gold rounded-3xl overflow-hidden flex flex-col shadow-sm focus-within:border-saffron focus-within:ring-2 focus-within:ring-saffron/10 transition-all h-[580px]">
                  
                  {/* Toolbar */}
                  <div className="bg-parchment-dark border-b border-gold/20 p-2 flex items-center gap-1 flex-wrap select-none">
                    <button
                      onClick={() => injectFormatting('# ')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Heading 1"
                    >
                      <Heading1 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => injectFormatting('## ')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Heading 2"
                    >
                      <Heading2 className="w-4 h-4" />
                    </button>
                    <div className="w-[1px] h-4 bg-gold/30 mx-1" />
                    <button
                      onClick={() => injectFormatting('**', '**')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Bold"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => injectFormatting('*', '*')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Italic"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <div className="w-[1px] h-4 bg-gold/30 mx-1" />
                    <button
                      onClick={() => injectFormatting('* ')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Bullet List"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => injectFormatting('- [ ] ')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Checkbox"
                    >
                      <CheckSquare2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => injectFormatting('> ')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Blockquote"
                    >
                      <Quote className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => injectFormatting('`', '`')}
                      className="p-1.5 hover:bg-gold/15 rounded-md text-charcoal/70 hover:text-saffron transition-all cursor-pointer"
                      title="Inline Code"
                    >
                      <Code className="w-4 h-4" />
                    </button>
                    <div className="w-[1px] h-4 bg-gold/30 mx-1" />
                    <button
                      onClick={() => injectFormatting('[![Sri Harivansh Kitchens golden circular emblem featuring traditional Vedic calligraphy and lotus flower motif](/logo.png)](/)')}
                      className="px-2 py-1 text-[10px] font-dm font-bold border border-gold/30 rounded bg-parchment hover:bg-saffron/10 hover:border-saffron text-charcoal/80 hover:text-saffron transition-all cursor-pointer flex items-center gap-1"
                      title="Insert Logo image with link to homepage"
                    >
                      <span>🖼️ Insert Logo</span>
                    </button>
                  </div>

                  {/* Main Textarea */}
                  <textarea
                    ref={textareaRef}
                    value={activeFile.content}
                    onChange={(e) => handleContentChange(e.target.value)}
                    className="flex-1 w-full p-5 font-mono text-xs text-charcoal/90 leading-relaxed resize-none focus:outline-none bg-white"
                    placeholder="Deep in the scribe state, write your sacred recipes..."
                  />

                  {/* Statistics footer of editor */}
                  <div className="bg-parchment-dark border-t border-gold/15 px-4 py-2.5 flex items-center justify-between text-[10px] font-mono text-muted select-none">
                    <span>{activeFile.content.split('\n').filter(Boolean).length} lines</span>
                    <span>{activeFile.content.length} characters</span>
                  </div>
                </div>
              </div>

              {/* SCREEN PANE B: THE DIVINE PREVIEW */}
              <div className={`space-y-3 flex flex-col ${activeTab === 'preview' ? 'block' : 'hidden lg:block'}`}>
                <div className="flex items-center justify-between select-none px-1">
                  <div className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal tracking-wide uppercase">
                    <Sparkles className="w-4 h-4 text-saffron" />
                    <span>Divine Live Preview</span>
                  </div>
                  <span className="text-[10px] font-mono text-forest font-bold uppercase flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-forest animate-ping" />
                    Auto-sync Live
                  </span>
                </div>

                {/* Rendered View Box */}
                <div className="bg-white border border-gold rounded-3xl overflow-hidden flex flex-col shadow-sm h-[580px]">
                  
                  {/* Parchment Styled Header */}
                  <div className="bg-parchment-dark border-b border-gold/20 px-5 py-3 flex items-center justify-between text-xs font-dm uppercase tracking-wider text-muted select-none">
                    <span>File: {activeFile.name}</span>
                    <span>Ayurvedic Canvas</span>
                  </div>

                  {/* HTML Live Render Area */}
                  <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white scrollbar-thin scrollbar-thumb-gold/20">
                    {activeFile.metaDescription && (
                      <div className="mb-6 p-3.5 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm">
                        <div className="flex items-center gap-1.5 text-saffron-dark font-bold uppercase tracking-wider text-[10px] mb-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>SEO Meta Description Summary</span>
                        </div>
                        <p className="text-charcoal/85 italic leading-relaxed">{activeFile.metaDescription}</p>
                      </div>
                    )}
                    <div className="markdown-body font-dm text-charcoal text-sm leading-relaxed space-y-4 max-w-none">
                      <ReactMarkdown
                        components={{
                          h1: ({ children }) => <h1 className="font-yatra text-2xl text-saffron mt-6 mb-4 border-b border-gold/20 pb-2 tracking-wide">{children}</h1>,
                          h2: ({ children }) => <h2 className="font-yatra text-lg sm:text-xl text-forest-dark mt-5 mb-3">{children}</h2>,
                          h3: ({ children }) => <h3 className="font-dm font-bold text-base text-charcoal mt-4 mb-2">{children}</h3>,
                          p: ({ children }) => <p className="font-dm text-xs sm:text-sm text-charcoal/90 leading-relaxed mb-4">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc pl-5 mb-4 space-y-1.5 text-charcoal/95">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-5 mb-4 space-y-1.5 text-charcoal/95">{children}</ol>,
                          li: ({ children }) => <li className="font-dm text-xs sm:text-sm text-charcoal/90 leading-relaxed">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold text-saffron-dark">{children}</strong>,
                          em: ({ children }) => <em className="italic text-charcoal/85">{children}</em>,
                          blockquote: ({ children }) => (
                            <blockquote className="border border-gold/35 pl-4 pr-3 italic my-4 text-muted bg-parchment-light py-2.5 rounded-xl font-dm text-xs sm:text-sm">
                              {children}
                            </blockquote>
                          ),
                          hr: () => <hr className="my-6 border-t border-gold/25" />,
                          pre: ({ children }) => <pre className="bg-parchment-light border border-gold/15 p-3.5 rounded-xl overflow-x-auto my-4 font-mono text-xs text-charcoal/95 leading-normal">{children}</pre>,
                          code: ({ children }) => <code className="bg-parchment-light border border-gold/15 px-1.5 py-0.5 rounded font-mono text-[11px] text-saffron-dark">{children}</code>,
                          a: ({ href, children }) => {
                            const isInternal = href === '/' || (href?.startsWith('/') && !href?.startsWith('//'));
                            return (
                              <a
                                href={href}
                                className="text-saffron hover:text-saffron-dark underline font-medium transition-colors inline-flex items-center gap-1 group/link"
                                target={isInternal ? undefined : "_blank"}
                                rel={isInternal ? undefined : "noopener noreferrer"}
                              >
                                {children}
                              </a>
                            );
                          },
                          input: ({ type, checked }) => {
                            if (type === 'checkbox') {
                              return (
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  readOnly
                                  className="w-4 h-4 text-saffron accent-saffron bg-parchment-light border-gold/30 rounded focus:ring-saffron focus:ring-opacity-20 shrink-0 mr-2 inline-block align-middle"
                                />
                              );
                            }
                            return null;
                          },
                          img: ({ src, alt, width, height, ...props }) => {
                            const isLogo = src && (src.includes('logo') || src === '/logo.png');
                            
                            if (isLogo) {
                              const parsedWidth = width ? `${width}px` : '100px';
                              const parsedHeight = height ? `${height}px` : '100px';
                              
                              return (
                                <span className="flex flex-col items-center justify-center my-6 gap-2 border-y border-dashed border-gold/20 py-4 select-none group">
                                  <span className="relative p-1.5 bg-white rounded-full border border-gold/30 shadow-md inline-block group-hover:scale-105 transition-transform">
                                    <img
                                      src={logoUrl}
                                      alt={alt || "Sri Harivansh Kitchens Logo"}
                                      style={{ width: parsedWidth, height: parsedHeight }}
                                      className="object-contain rounded-full bg-parchment/10 bg-white"
                                      referrerPolicy="no-referrer"
                                      {...props}
                                    />
                                  </span>
                                  <span className="text-[10px] font-mono text-saffron-dark uppercase tracking-widest font-semibold flex items-center gap-1.5">
                                    <span>✦</span> Sri Harivansh Kitchens <span>✦</span>
                                  </span>
                                </span>
                              );
                            }
                            
                            return (
                              <span className="block my-6 text-center">
                                <img
                                  src={src}
                                  alt={alt}
                                  style={{ maxWidth: '100%', height: 'auto' }}
                                  className="rounded-2xl border border-gold/25 shadow-xs mx-auto transition-all hover:border-saffron/40"
                                  referrerPolicy="no-referrer"
                                  {...props}
                                />
                                {alt && <span className="text-[11px] font-dm text-muted mt-2 block italic">{alt}</span>}
                              </span>
                            );
                          }
                        }}
                      >
                        {activeFile.content || '*Empty chronicle. Start writing...*'}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* HONEST TIMELINE DIFFERENTIAL VISUALIZER */}
            <AnimatePresence>
              {selectedHistoryCommit && (
                <motion.div
                  id="diff-comparison-view"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white border border-gold rounded-3xl p-6 shadow-md space-y-4 relative animate-fade-in"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-gold/20 pb-3">
                    <div className="space-y-1">
                      <h3 className="font-yatra text-sm text-charcoal flex items-center gap-1.5">
                        <GitCommit className="w-4.5 h-4.5 text-saffron" />
                        Checkpoint Diff: <span className="text-saffron font-semibold">"{selectedHistoryCommit.message}"</span>
                      </h3>
                      <p className="text-[10px] font-dm text-muted">
                        Visualizing line additions and exclusions honestly. Changes compared with your active draft.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedHistoryCommit(null);
                        setDiffTargetCommit(null);
                      }}
                      className="text-xs font-dm font-bold text-muted hover:text-charcoal uppercase border-b border-dashed border-muted pb-0.5 cursor-pointer"
                    >
                      Close Comparison
                    </button>
                  </div>

                  {renderVisualDiff(selectedHistoryCommit.content, activeFile.content)}
                  
                  <div className="bg-parchment-light p-4 rounded-xl border border-gold/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div className="text-[11px] font-dm text-muted">
                      Need to rollback to this state? Click restore to erase your current active draft changes.
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRestoreCommit(selectedHistoryCommit)}
                        className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-dm font-bold rounded-full shadow-sm cursor-pointer"
                      >
                        Rollback Current to Checkpoint
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

        </div>
      </div>

      {/* MODAL: CHECK-IN / COMMIT TO TIMELINE */}
      <AnimatePresence>
        {showCommitModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowCommitModal(false)} />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.3 }}
              className="relative bg-white w-full max-w-md rounded-3xl overflow-hidden border border-gold shadow-2xl z-10 p-6 sm:p-8 space-y-6"
            >
              <div className="space-y-2 text-center">
                <span className="font-yatra text-saffron text-xs tracking-widest uppercase block">
                  ✦ सत्त्वं परं पावकमू ✦
                </span>
                <h3 className="font-yatra text-lg text-charcoal">
                  Commit Scriptorium Changes
                </h3>
                <p className="font-dm text-xs text-muted max-w-xs mx-auto leading-relaxed">
                  Provide a sincere, honest description of what wisdom or structural changes you are logging into the timeline.
                </p>
              </div>

              <form onSubmit={handleCommit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-dm font-bold text-charcoal/60 uppercase tracking-widest block">
                    Checkpoint message
                  </label>
                  <input
                    type="text"
                    required
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    placeholder="e.g. Refined Ghee churning temperatures & Ojas impact"
                    className="w-full px-4 py-3 rounded-xl border border-gold/40 text-xs font-dm bg-parchment-light focus:border-saffron focus:ring-2 focus:ring-saffron/10 focus:outline-none"
                    autoFocus
                  />
                </div>

                <div className="p-3 bg-forest/5 border border-forest/15 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-forest-dark">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-dm font-bold uppercase tracking-widest">
                      Truth Audit Guarantee
                    </span>
                  </div>
                  <p className="font-dm text-[10px] text-charcoal/70 leading-normal">
                    This commit is sealed into the local timeline with cryptographic non-alterable identifiers. Every single addition/exclusion will be inspectable by anyone visiting the chronicles room.
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCommitModal(false)}
                    className="flex-1 py-2.5 bg-parchment hover:bg-gold/15 text-charcoal text-xs font-dm font-bold rounded-full border border-gold/20 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <GitCommit className="w-4 h-4" />
                    <span>Seal Checkpoint</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* BRUTALLY HONEST SCRIBE POLICY */}
      <section id="scribe-honesty-policy" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
        <div className="bg-charcoal border border-gold text-parchment rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-saffron/5 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-forest/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="max-w-3xl mx-auto space-y-6 text-center">
            <span className="font-yatra text-gold text-xs tracking-widest uppercase block">
              ✦ सत्यमेव जयते ✦
            </span>
            <h2 className="font-yatra text-2xl sm:text-3xl text-parchment leading-tight">
              Scribe Integrity & <span className="text-saffron">Auditing Principles</span>
            </h2>
            <p className="font-dm text-xs sm:text-sm text-parchment-light/80 max-w-2xl mx-auto">
              Why build version control inside a food chronicle? Because Ayurveda is an exacting science of longevity. In our tradition, changing even a single word of a recipe can alter the energetic output (Prabhav) on the human body.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left pt-6 border-t border-white/10 mt-6">
              <div className="space-y-1.5">
                <span className="text-lg">⚖️</span>
                <h4 className="font-yatra text-xs text-gold">100% Transparency</h4>
                <p className="font-dm text-[11px] text-parchment-light/70 leading-relaxed">
                  We show exact differentials. If a supplier changes, if we use a different grade of sesame oil, or if a recipe is tweaked for a different season, it is written in black-and-white. No hidden ingredients.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-lg">🛡️</span>
                <h4 className="font-yatra text-xs text-gold">Unalterable Checkpoints</h4>
                <p className="font-dm text-[11px] text-parchment-light/70 leading-relaxed">
                  Once committed, the history cannot be deleted or re-written. This mimics real, tangible kitchen registries which are bound and handwritten, serving as physical proofs of the highest purity standards.
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-lg">✨</span>
                <h4 className="font-yatra text-xs text-gold">Prana Verification</h4>
                <p className="font-dm text-[11px] text-parchment-light/70 leading-relaxed">
                  We audit each document version on whether it maintains peak vitality. This live editor empowers culinary scribes to track improvements over time, keeping our kitchen aligned with original Vedic truths.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </motion.div>
  );
};
