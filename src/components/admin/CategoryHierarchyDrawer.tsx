import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { MenuCategoryMeta } from '../../data/menuData';
import type { ConfirmOptions } from '../../context/ConfirmDialogContext';

interface CategoryHierarchyDrawerProps {
  categories: MenuCategoryMeta[];
  isStaffOrAdmin: boolean;
  newCatName: string;
  newCatDesc: string;
  newSubcatInput: Record<string, string>;
  onNewCatNameChange: (val: string) => void;
  onNewCatDescChange: (val: string) => void;
  onNewSubcatInputChange: (next: Record<string, string>) => void;
  onAddCategory: (cat: Omit<MenuCategoryMeta, 'id'>) => void;
  onMoveCategoryOrder: (id: string, direction: 'up' | 'down') => void;
  onToggleCategoryAvailability: (id: string) => Promise<void> | void;
  onDeleteCategory: (id: string) => void;
  onAddSubcategory: (catId: string, name: string) => void;
  onRemoveSubcategory: (catId: string, name: string) => void;
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
  toastError: (msg: string) => void;
  toastInfo: (msg: string) => void;
  toastSuccess: (msg: string) => void;
}

export const CategoryHierarchyDrawer: React.FC<CategoryHierarchyDrawerProps> = ({
  categories,
  isStaffOrAdmin,
  newCatName,
  newCatDesc,
  newSubcatInput,
  onNewCatNameChange,
  onNewCatDescChange,
  onNewSubcatInputChange,
  onAddCategory,
  onMoveCategoryOrder,
  onToggleCategoryAvailability,
  onDeleteCategory,
  onAddSubcategory,
  onRemoveSubcategory,
  confirm,
  toastError,
  toastInfo,
  toastSuccess,
}) => (
  <div className="bg-white border-2 border-forest/30 rounded-3xl p-6 shadow-md space-y-6 animate-in fade-in zoom-in-95">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/20 pb-4">
      <div>
        <h4 className="font-yatra text-base text-charcoal">
          Hierarchical Structure (Category → Subcategories)
        </h4>
        <p className="font-dm text-xs text-muted">
          Customers filter the digital menu using these categories and nested subcategories.
        </p>
      </div>

      {/* Quick Add Category Bar */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newCatName}
          onChange={(e) => onNewCatNameChange(e.target.value)}
          placeholder="New Category Name (e.g. Starters)"
          className="px-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm text-charcoal focus:ring-2 focus:ring-forest"
        />
        <button
          type="button"
          onClick={() => {
            if (!isStaffOrAdmin) {
              toastError(
                'Unauthorized: Spectator mode cannot add categories. Please sign in as staff.'
              );
              return;
            }
            if (!newCatName.trim()) return;
            onAddCategory({
              name: newCatName.trim(),
              description: newCatDesc.trim() || undefined,
              subcategories: [],
            });
            onNewCatNameChange('');
            onNewCatDescChange('');
          }}
          className="px-3.5 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add Category
        </button>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {categories.map((cat, idx) => (
        <div
          key={cat.id}
          className="bg-parchment-light/40 border border-gold/30 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <h5 className="font-yatra text-sm text-charcoal">{cat.name}</h5>
                  <div className="flex items-center bg-white border border-gold/40 rounded-md shadow-2xs">
                    <button
                      type="button"
                      onClick={() => onMoveCategoryOrder(cat.id, 'up')}
                      disabled={idx === 0}
                      className="p-1 text-charcoal hover:bg-gold/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title="Move category up/earlier"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveCategoryOrder(cat.id, 'down')}
                      disabled={idx === categories.length - 1}
                      className="p-1 text-charcoal hover:bg-gold/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title="Move category down/later"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <span className="text-[10px] text-muted font-mono font-bold">ID: {cat.id}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    if (!isStaffOrAdmin) {
                      toastError(
                        'Unauthorized: Spectator mode cannot modify category availability. Please sign in as staff.'
                      );
                      return;
                    }
                    await onToggleCategoryAvailability(cat.id);
                    if (cat.isAvailable !== false) {
                      toastInfo(`Category "${cat.name}" marked as Sold Out (86).`);
                    } else {
                      toastSuccess(`Category "${cat.name}" marked as Available!`);
                    }
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-dm font-bold transition-all cursor-pointer shadow-2xs border ${
                    cat.isAvailable !== false
                      ? 'bg-forest/10 text-forest-dark border-forest/30 hover:bg-forest/20'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                  title="Click to toggle Category In-Stock vs Sold Out in Firestore"
                >
                  {cat.isAvailable !== false ? 'Available ✓' : 'Sold Out ✕'}
                </button>

                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isStaffOrAdmin) {
                        toastError(
                          'Unauthorized: Spectator mode cannot delete categories. Please sign in as staff.'
                        );
                        return;
                      }
                      const ok = await confirm({
                        title: 'Delete Category',
                        message: `Delete category "${cat.name}"?`,
                        confirmLabel: 'Delete Category',
                        tone: 'danger',
                      });
                      if (ok) {
                        onDeleteCategory(cat.id);
                      }
                    }}
                    className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Subcategories list */}
            <div className="mt-3 space-y-1.5">
              <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider">
                Subcategories ({cat.subcategories?.length || 0}):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {cat.subcategories?.map((sub) => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1 bg-white border border-gold/30 text-charcoal px-2 py-0.5 rounded-lg text-[11px] font-dm"
                  >
                    <span>{sub}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isStaffOrAdmin) {
                          toastError('Unauthorized: Spectator mode cannot remove subcategories.');
                          return;
                        }
                        onRemoveSubcategory(cat.id, sub);
                      }}
                      className="text-muted hover:text-red-600 cursor-pointer ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Add Subcategory input */}
          <div className="pt-2 border-t border-gold/20 flex items-center gap-1.5">
            <input
              type="text"
              value={newSubcatInput[cat.id] || ''}
              onChange={(e) =>
                onNewSubcatInputChange({ ...newSubcatInput, [cat.id]: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (!isStaffOrAdmin) {
                    toastError('Unauthorized: Spectator mode cannot add subcategories.');
                    return;
                  }
                  const val = newSubcatInput[cat.id]?.trim();
                  if (val) {
                    onAddSubcategory(cat.id, val);
                    onNewSubcatInputChange({ ...newSubcatInput, [cat.id]: '' });
                  }
                }
              }}
              placeholder="+ Add subcategory..."
              className="w-full px-2.5 py-1 bg-white border border-gold/30 rounded-lg text-xs font-dm text-charcoal placeholder:text-muted/60"
            />
            <button
              type="button"
              onClick={() => {
                if (!isStaffOrAdmin) {
                  toastError('Unauthorized: Spectator mode cannot add subcategories.');
                  return;
                }
                const val = newSubcatInput[cat.id]?.trim();
                if (val) {
                  onAddSubcategory(cat.id, val);
                  onNewSubcatInputChange({ ...newSubcatInput, [cat.id]: '' });
                }
              }}
              className="p-1 bg-saffron text-white rounded-lg hover:bg-saffron-dark cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);
