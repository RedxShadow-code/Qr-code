import { useState, useEffect } from 'react';
import { ContentItem, ContentItemType, ContentItemStatus } from '../types/cms';
import { 
  getTenantCmsItems, 
  subscribeToCmsItems, 
  createCmsItem, 
  updateCmsItem, 
  deleteCmsItem 
} from '../services/cmsService';
import { useMenu } from '../context/MenuContext';

export function useCms(customTenantId?: string) {
  const { activeTenant } = useMenu();
  const tenantId = customTenantId || activeTenant?.id || 'sri-harivansh';

  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Initial fetch
    getTenantCmsItems(tenantId).then(loaded => {
      setItems(loaded);
      setLoading(false);
    });

    // Real-time listener
    const unsubscribe = subscribeToCmsItems(tenantId, (latest) => {
      setItems(latest);
      setLoading(false);
    });

    // Also listen to local window events
    const handleLocalUpdate = (e: any) => {
      if (e.detail?.tenantId === tenantId) {
        getTenantCmsItems(tenantId).then(setItems);
      }
    };
    window.addEventListener('shk_cms_updated', handleLocalUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('shk_cms_updated', handleLocalUpdate);
    };
  }, [tenantId]);

  // Derived collections
  const publishedItems = items.filter(i => i.status === 'published');
  
  const announcements = publishedItems.filter(i => i.type === 'announcement');
  const pinnedAnnouncements = announcements.filter(i => i.isPinned);
  const articles = publishedItems.filter(i => i.type === 'article');
  const highlights = publishedItems.filter(i => i.type === 'highlight');
  const faqs = publishedItems.filter(i => i.type === 'faq');

  // Actions
  const createItem = async (item: Omit<ContentItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    return createCmsItem(tenantId, item);
  };

  const updateItem = async (id: string, updates: Partial<ContentItem>) => {
    return updateCmsItem(tenantId, id, updates);
  };

  const deleteItem = async (id: string) => {
    return deleteCmsItem(tenantId, id);
  };

  const togglePublishStatus = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const nextStatus: ContentItemStatus = item.status === 'published' ? 'draft' : 'published';
    return updateItem(id, { 
      status: nextStatus,
      publishedAt: nextStatus === 'published' ? new Date().toISOString() : item.publishedAt
    });
  };

  const togglePinned = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    return updateItem(id, { isPinned: !item.isPinned });
  };

  return {
    items,
    publishedItems,
    announcements,
    pinnedAnnouncements,
    articles,
    highlights,
    faqs,
    loading,
    createItem,
    updateItem,
    deleteItem,
    togglePublishStatus,
    togglePinned
  };
}
