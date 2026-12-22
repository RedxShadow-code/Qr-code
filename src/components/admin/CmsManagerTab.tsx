import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Eye, 
  Pin, 
  CheckCircle2, 
  Clock, 
  Megaphone, 
  BookOpen, 
  Sparkles, 
  HelpCircle, 
  X, 
  Save, 
  Layers, 
  Calendar, 
  User, 
  Tag, 
  Image as ImageIcon,
  RotateCcw,
  Check,
  Globe,
  SlidersHorizontal,
  ExternalLink
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useCms } from '../../hooks/useCms';
import { useMenu } from '../../context/MenuContext';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { ContentItem, ContentItemType, ContentItemStatus, CmsFilterType, CmsFilterStatus } from '../../types/cms';

export const CmsManagerTab: React.FC = () => {
  const { 
    items, 
    loading, 
    createItem, 
    updateItem, 
    deleteItem, 
    togglePublishStatus, 
    togglePinned 
  } = useCms();
  const { activeTenant, activeTenantId, restaurantName } = useMenu();
  const currentTenantName = getTenantDisplayName(activeTenant, restaurantName);
  const currentTenantSlug = activeTenantId || getTenantSlug(activeTenant);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<CmsFilterType>('all');
  const [filterStatus, setFilterStatus] = useState<CmsFilterStatus>('all');

  // Modal states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<ContentItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<ContentItem | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formType, setFormType] = useState<ContentItemType>('announcement');
  const [formCategory, setFormCategory] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formIsPinned, setFormIsPinned] = useState(false);
  const [formStatus, setFormStatus] = useState<ContentItemStatus>('published');
  const [activeEditorTab, setActiveEditorTab] = useState<'write' | 'preview'>('write');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Open Editor for New Item
  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormSlug('');
    setFormType('announcement');
    setFormCategory('Special Notice');
    setFormAuthor(currentTenantName);
    setFormSummary('');
    setFormContent(`## Special Announcement

Write your announcement or story content here using Markdown formatting.

* High-quality Sattvic culinary details
* Special timing or menu updates`);
    setFormImageUrl('');
    setFormIsPinned(false);
    setFormStatus('published');
    setActiveEditorTab('write');
    setIsEditorOpen(true);
  };

  // Open Editor for Existing Item
  const handleOpenEditModal = (item: ContentItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormSlug(item.slug);
    setFormType(item.type);
    setFormCategory(item.category);
    setFormAuthor(item.author);
    setFormSummary(item.summary);
    setFormContent(item.content);
    setFormImageUrl(item.imageUrl || '');
    setFormIsPinned(item.isPinned);
    setFormStatus(item.status);
    setActiveEditorTab('write');
    setIsEditorOpen(true);
  };

  // Auto-slug generator
  const handleTitleChange = (val: string) => {
    setFormTitle(val);
    if (!editingItem) {
      setFormSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    }
  };

  // Save handler
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast('⚠️ Title is required');
      return;
    }

    if (editingItem) {
      await updateItem(editingItem.id, {
        title: formTitle.trim(),
        slug: formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        type: formType,
        category: formCategory.trim() || 'General',
        author: formAuthor.trim() || 'Kitchen Team',
        summary: formSummary.trim(),
        content: formContent.trim(),
        imageUrl: formImageUrl.trim() || undefined,
        isPinned: formIsPinned,
        status: formStatus
      });
      showToast('✅ Content item updated successfully!');
    } else {
      await createItem({
        tenantId: currentTenantSlug,
        title: formTitle.trim(),
        slug: formSlug.trim() || formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        type: formType,
        category: formCategory.trim() || 'General',
        author: formAuthor.trim() || 'Kitchen Team',
        summary: formSummary.trim(),
        content: formContent.trim(),
        imageUrl: formImageUrl.trim() || undefined,
        isPinned: formIsPinned,
        status: formStatus,
        publishedAt: formStatus === 'published' ? new Date().toISOString() : ''
      });
      showToast('🎉 New content item published to CMS!');
    }

    setIsEditorOpen(false);
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    await deleteItem(itemToDelete.id);
    showToast('🗑️ Item deleted from CMS');
    setItemToDelete(null);
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      // Type filter
      if (filterType !== 'all' && item.type !== filterType) return false;
      // Status filter
      if (filterStatus !== 'all' && item.status !== filterStatus) return false;
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesSummary = item.summary.toLowerCase().includes(q);
        const matchesContent = item.content.toLowerCase().includes(q);
        const matchesAuthor = item.author.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        return matchesTitle || matchesSummary || matchesContent || matchesAuthor || matchesCat;
      }
      return true;
    });
  }, [items, filterType, filterStatus, searchQuery]);

  // Summary counts
  const stats = useMemo(() => {
    return {
      total: items.length,
      published: items.filter(i => i.status === 'published').length,
      drafts: items.filter(i => i.status === 'draft').length,
      pinned: items.filter(i => i.isPinned).length,
      announcements: items.filter(i => i.type === 'announcement').length,
      articles: items.filter(i => i.type === 'article').length,
      highlights: items.filter(i => i.type === 'highlight').length,
      faqs: items.filter(i => i.type === 'faq').length
    };
  }, [items]);

  const getTypeIcon = (type: ContentItemType) => {
    switch (type) {
      case 'announcement': return <Megaphone className="w-4 h-4 text-amber-500" />;
      case 'article': return <BookOpen className="w-4 h-4 text-emerald-500" />;
      case 'highlight': return <Sparkles className="w-4 h-4 text-purple-500" />;
      case 'faq': return <HelpCircle className="w-4 h-4 text-blue-500" />;
    }
  };

  const getTypeBadgeClass = (type: ContentItemType) => {
    switch (type) {
      case 'announcement': return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'article': return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'highlight': return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'faq': return 'bg-blue-100 text-blue-900 border-blue-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-5 right-5 z-[150] px-4 py-3 bg-stone-900 text-white rounded-2xl shadow-2xl border border-gold/40 text-xs font-dm font-bold flex items-center gap-2"
          >
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Stats Bar */}
      <div className="bg-white rounded-3xl p-6 border border-gold/30 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-saffron-light text-saffron-dark">
                <FileText className="w-5 h-5" />
              </span>
              <h2 className="font-yatra text-2xl text-stone-900">Content Management System (CMS)</h2>
            </div>
            <p className="text-xs font-dm text-stone-500 mt-1">
              Create, edit, and publish live announcements, culinary articles, kitchen highlights, and diner FAQs across web & QR platforms.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Content Item</span>
          </button>
        </div>

        {/* Quick Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-stone-100">
          <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
            <span className="text-[11px] font-dm text-stone-500 block">Total Items</span>
            <span className="text-lg font-bold text-stone-900 font-yatra">{stats.total}</span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200">
            <span className="text-[11px] font-dm text-emerald-700 block">Published Live</span>
            <span className="text-lg font-bold text-emerald-900 font-yatra">{stats.published}</span>
          </div>
          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200">
            <span className="text-[11px] font-dm text-amber-700 block">Drafts</span>
            <span className="text-lg font-bold text-amber-900 font-yatra">{stats.drafts}</span>
          </div>
          <div className="bg-purple-50 p-3 rounded-2xl border border-purple-200">
            <span className="text-[11px] font-dm text-purple-700 block">Pinned Notices</span>
            <span className="text-lg font-bold text-purple-900 font-yatra">{stats.pinned}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-gold/30 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search CMS items..."
            className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/50"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {(['all', 'announcement', 'article', 'highlight', 'faq'] as CmsFilterType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-semibold transition-all capitalize cursor-pointer ${
                filterType === t
                  ? 'bg-forest text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {t === 'all' ? 'All Types' : `${t}s`}
            </button>
          ))}

          <div className="h-4 w-px bg-stone-200 mx-1 hidden sm:block" />

          {(['all', 'published', 'draft'] as CmsFilterStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-semibold transition-all capitalize cursor-pointer ${
                filterStatus === s
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Content Items Grid */}
      {loading ? (
        <div className="text-center py-12 text-stone-500 font-dm text-xs">
          Loading CMS content records...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-stone-300 space-y-3">
          <FileText className="w-10 h-10 text-stone-400 mx-auto" />
          <h4 className="font-dm font-bold text-stone-800 text-sm">No Content Items Found</h4>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            {searchQuery ? 'Try clearing your search query or filters.' : 'Click "New Content Item" above to publish your first announcement or article.'}
          </p>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-forest text-white rounded-xl text-xs font-bold font-dm hover:bg-forest-dark transition-all cursor-pointer"
          >
            Create Item Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-5 border border-gold/30 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {/* Badges Bar */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold font-dm uppercase tracking-wider flex items-center gap-1 ${getTypeBadgeClass(item.type)}`}>
                      {getTypeIcon(item.type)}
                      <span>{item.type}</span>
                    </span>
                    <span className="text-[10px] font-dm text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Pin button */}
                    <button
                      type="button"
                      onClick={() => togglePinned(item.id)}
                      title={item.isPinned ? 'Unpin item' : 'Pin to top of diner banner'}
                      className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                        item.isPinned 
                          ? 'bg-purple-100 text-purple-800 border border-purple-300' 
                          : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>

                    {/* Status toggle */}
                    <button
                      type="button"
                      onClick={() => togglePublishStatus(item.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-dm border transition-all cursor-pointer flex items-center gap-1 ${
                        item.status === 'published'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-600 border-stone-300 hover:bg-stone-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'published' ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                      <span className="capitalize">{item.status}</span>
                    </button>
                  </div>
                </div>

                {/* Title & Excerpt */}
                <div>
                  <h3 className="font-dm font-bold text-base text-stone-900 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs font-dm text-stone-500 mt-1 line-clamp-3">
                    {item.summary || item.content.slice(0, 140)}
                  </p>
                </div>

                {/* Image Thumbnail if available */}
                {item.imageUrl && (
                  <div className="h-24 w-full rounded-xl overflow-hidden bg-stone-100 relative">
                    <img 
                      src={item.imageUrl} 
                      alt={item.title}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  </div>
                )}
              </div>

              {/* Footer Meta & Actions */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs font-dm text-stone-400">
                <div className="flex items-center gap-2 truncate">
                  <User className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.author}</span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setPreviewItem(item); setIsPreviewOpen(true); }}
                    className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    title="Preview Item"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(item)}
                    className="p-1.5 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    title="Edit Item"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="p-1.5 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete Item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      <AnimatePresence>
        {isEditorOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gold/40 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="p-5 bg-gradient-to-r from-stone-900 to-stone-800 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-gold/20 text-gold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-yatra text-xl text-gold">
                      {editingItem ? 'Edit CMS Content Item' : 'New CMS Content Item'}
                    </h3>
                    <p className="text-[11px] font-dm text-stone-300">
                      Write and format content with live Markdown rendering.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="p-1.5 text-stone-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form Body */}
              <form onSubmit={handleSaveItem} className="p-6 overflow-y-auto space-y-4 flex-1">
                {/* Title */}
                <div>
                  <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                    Headline / Title *
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    required
                    placeholder="e.g. Festival Special Phalahari Thali Available This Ekadashi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                  />
                </div>

                {/* Type & Category & Author */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                      Content Type
                    </label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as ContentItemType)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60 capitalize"
                    >
                      <option value="announcement">Announcement</option>
                      <option value="article">Article / Story</option>
                      <option value="highlight">Kitchen Highlight</option>
                      <option value="faq">Diner FAQ</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                      Category Tag
                    </label>
                    <input
                      type="text"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      placeholder="e.g. Special Events"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                      Author / Source
                    </label>
                    <input
                      type="text"
                      value={formAuthor}
                      onChange={(e) => setFormAuthor(e.target.value)}
                      placeholder="e.g. Chef Radheshyam"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                    />
                  </div>
                </div>

                {/* Excerpt / Summary */}
                <div>
                  <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                    Summary / Excerpt
                  </label>
                  <textarea
                    rows={2}
                    value={formSummary}
                    onChange={(e) => setFormSummary(e.target.value)}
                    placeholder="Brief 1-2 sentence overview shown on preview cards and announcement banners..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                  />
                </div>

                {/* Image URL & Flags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-dm font-bold text-stone-700 mb-1">
                      Banner Image URL (optional)
                    </label>
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => setFormImageUrl(e.target.value)}
                      placeholder="/images/sattvic_thali_hero_1782735771765.jpg"
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-dm text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                    />
                  </div>

                  <div className="flex items-center gap-4 pt-5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formIsPinned}
                        onChange={(e) => setFormIsPinned(e.target.checked)}
                        className="rounded text-forest focus:ring-gold/50"
                      />
                      <span className="text-xs font-dm font-semibold text-stone-700 flex items-center gap-1">
                        <Pin className="w-3.5 h-3.5 text-purple-600" />
                        <span>Pin to Top Banner</span>
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formStatus === 'published'}
                        onChange={(e) => setFormStatus(e.target.checked ? 'published' : 'draft')}
                        className="rounded text-forest focus:ring-gold/50"
                      />
                      <span className="text-xs font-dm font-semibold text-stone-700 flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Publish Live</span>
                      </span>
                    </label>
                  </div>
                </div>

                {/* Content Editor with Write & Preview Tabs */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-dm font-bold text-stone-700">
                      Full Content (Markdown Supported) *
                    </label>
                    <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-lg border border-stone-200">
                      <button
                        type="button"
                        onClick={() => setActiveEditorTab('write')}
                        className={`px-2.5 py-1 rounded text-[11px] font-dm font-bold cursor-pointer ${
                          activeEditorTab === 'write'
                            ? 'bg-white text-stone-900 shadow-2xs'
                            : 'text-stone-500 hover:text-stone-900'
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveEditorTab('preview')}
                        className={`px-2.5 py-1 rounded text-[11px] font-dm font-bold cursor-pointer ${
                          activeEditorTab === 'preview'
                            ? 'bg-white text-stone-900 shadow-2xs'
                            : 'text-stone-500 hover:text-stone-900'
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>

                  {activeEditorTab === 'write' ? (
                    <textarea
                      rows={8}
                      value={formContent}
                      onChange={(e) => setFormContent(e.target.value)}
                      required
                      placeholder="Use Markdown: # Heading, **bold**, *italic*, - list item, etc."
                      className="w-full p-3 rounded-xl border border-stone-300 font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-gold/60"
                    />
                  ) : (
                    <div className="w-full min-h-[190px] p-4 rounded-xl border border-stone-200 bg-stone-50 prose prose-sm max-w-none text-xs font-dm overflow-y-auto">
                      <ReactMarkdown>{formContent || '*Nothing to preview*'}</ReactMarkdown>
                    </div>
                  )}
                </div>

                {/* Submit Actions */}
                <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-dm font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{editingItem ? 'Save Changes' : 'Publish to CMS'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAIL PREVIEW MODAL */}
      <AnimatePresence>
        {isPreviewOpen && previewItem && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-gold/40 overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-5 bg-gradient-to-r from-stone-900 to-stone-800 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-dm uppercase ${getTypeBadgeClass(previewItem.type)}`}>
                    {previewItem.type}
                  </span>
                  <span className="text-xs font-dm text-stone-300">
                    {previewItem.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(false)}
                  className="p-1 text-stone-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-stone-900 font-dm">
                {previewItem.imageUrl && (
                  <img
                    src={previewItem.imageUrl}
                    alt={previewItem.title}
                    className="w-full h-44 object-cover rounded-2xl border border-stone-200"
                  />
                )}
                <div>
                  <h2 className="text-xl font-bold font-yatra text-stone-900">
                    {previewItem.title}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-stone-400 mt-1">
                    <span>By {previewItem.author}</span>
                    <span>•</span>
                    <span>{new Date(previewItem.updatedAt || previewItem.publishedAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="prose prose-stone prose-sm max-w-none border-t border-stone-100 pt-4">
                  <ReactMarkdown>{previewItem.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {itemToDelete && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-red-200 p-6 text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-dm font-bold text-base text-stone-900">Delete Content Item?</h3>
                <p className="text-xs text-stone-500 mt-1">
                  Are you sure you want to permanently remove "<strong>{itemToDelete.title}</strong>" from CMS? This action will remove it from both live diner views and Firestore.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemToDelete(null)}
                  className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold font-dm text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold font-dm transition-colors cursor-pointer"
                >
                  Yes, Delete Item
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
