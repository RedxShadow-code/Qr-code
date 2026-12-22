/**
 * Content Management System (CMS) Types
 * Sri Harivansh Kitchens Multi-Tenant Platform
 */

export type ContentItemType = 'announcement' | 'article' | 'highlight' | 'faq';
export type ContentItemStatus = 'published' | 'draft' | 'archived';

export interface ContentItem {
  id: string;
  tenantId: string;
  title: string;
  slug: string;
  type: ContentItemType;
  category: string;
  summary: string;
  content: string; // Markdown or rich text
  author: string;
  imageUrl?: string;
  isPinned: boolean;
  status: ContentItemStatus;
  publishedAt: string;
  updatedAt: string;
  tags?: string[];
}

export type CmsFilterType = 'all' | ContentItemType;
export type CmsFilterStatus = 'all' | ContentItemStatus;
