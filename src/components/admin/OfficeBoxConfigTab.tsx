import React, { useState } from 'react';
import { useMenu, CustomBoxItem } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { useToast } from '../../context/ToastContext';
import { Package, Plus, Trash2, Edit3, Image as ImageIcon, Save, CheckCircle } from 'lucide-react';

export const OfficeBoxConfigTab: React.FC = () => {
  const { customBoxConfig, updateCustomBoxConfig, addCustomBoxItem, updateCustomBoxItem, removeCustomBoxItem } = useMenu();
  const { confirm } = useConfirmDialog();
  const { warning: toastWarning } = useToast();

  const [minDishesInput, setMinDishesInput] = useState<number>(customBoxConfig.minDishes || 3);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Form state for adding/editing item
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<CustomBoxItem['category']>('grain');
  const [itemDesc, setItemDesc] = useState('');
  const [itemColor, setItemColor] = useState('#FCD34D');
  const [itemImage, setItemImage] = useState('');

  const handleSaveMinDishes = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomBoxConfig({ minDishes: minDishesInput });
    setSaveMsg('✅ Minimum required dishes saved!');
    setTimeout(() => setSaveMsg(null), 3000);
  };

  const resetItemForm = () => {
    setEditingId(null);
    setItemName('');
    setItemCategory('grain');
    setItemDesc('');
    setItemColor('#FCD34D');
    setItemImage('');
  };

  const handleEditClick = (item: CustomBoxItem) => {
    setEditingId(item.id);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemDesc(item.desc);
    setItemColor(item.color);
    setItemImage(item.image);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveOrAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !itemImage.trim()) {
      toastWarning('Please provide both an Item Name and an Image URL.', 'Missing Details');
      return;
    }

    if (editingId) {
      updateCustomBoxItem(editingId, {
        name: itemName.trim(),
        category: itemCategory,
        desc: itemDesc.trim() || 'Freshly prepared Sattvic dish.',
        color: itemColor,
        image: itemImage.trim()
      });
      setSaveMsg('✅ Custom Box Dish updated!');
    } else {
      addCustomBoxItem({
        name: itemName.trim(),
        category: itemCategory,
        desc: itemDesc.trim() || 'Freshly prepared Sattvic dish.',
        color: itemColor,
        image: itemImage.trim()
      });
      setSaveMsg('✅ New Dish added to Custom Box Designer!');
    }

    resetItemForm();
    setTimeout(() => setSaveMsg(null), 3000);
  };

  const categoryLabels = {
    grain: 'Grains & Rotis',
    dal: 'Sacred Dals',
    curry: 'Sabzi & Curries',
    side: 'Accompaniments',
    sweet: 'Divine Sweets'
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start select-none">
      {/* LEFT PANEL: CONFIG & FORM */}
      <div className="lg:col-span-5 space-y-6">
        {/* Box Limit Config Card */}
        <div className="bg-white border border-gold/40 rounded-3xl p-6 shadow-md space-y-4">
          <div className="flex items-center gap-2.5 pb-4 border-b border-gold/20">
            <div className="p-2.5 bg-saffron/15 text-saffron-dark rounded-2xl border border-saffron/20">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Box Quantity Rules</h3>
              <p className="text-xs font-dm text-muted">Set limits for customer box creation</p>
            </div>
          </div>

          <form onSubmit={handleSaveMinDishes} className="space-y-4">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                Minimum Dishes Settled by Admin Panel:
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="15"
                  value={minDishesInput}
                  onChange={(e) => setMinDishesInput(parseInt(e.target.value) || 1)}
                  className="w-24 bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 font-mono text-base font-bold text-forest focus:outline-none focus:border-saffron"
                />
                <span className="text-xs font-dm text-muted">dishes required per custom box</span>
              </div>
              <p className="text-[11px] font-dm text-charcoal/70 mt-1 italic">
                Customers can select as many maximum dishes as they desire beyond this minimum threshold.
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-forest text-white font-dm font-bold text-xs rounded-xl hover:bg-forest-dark transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
            >
              <Save className="w-4 h-4" /> Save Minimum Limit Rule
            </button>
          </form>
        </div>

        {/* Add/Edit Custom Box Dish Form */}
        <div className="bg-white border border-gold/40 rounded-3xl p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-gold/20">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-gold/20 text-forest-dark rounded-2xl border border-gold/40">
                {editingId ? <Edit3 className="w-5 h-5 text-saffron" /> : <Plus className="w-5 h-5 text-forest" />}
              </div>
              <div>
                <h3 className="text-xl font-yatra text-forest-dark">
                  {editingId ? 'Edit Box Dish' : 'Add Box Dish'}
                </h3>
                <p className="text-xs font-dm text-muted">Configure dish image shown in custom box</p>
              </div>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetItemForm}
                className="text-xs font-dm font-bold text-crimson hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveOrAddItem} className="space-y-4">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">Dish Name *</label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Saffron Jeera Pulav"
                className="w-full bg-parchment-light/60 border border-gold/30 rounded-xl px-3 py-2 text-xs font-dm focus:outline-none focus:border-saffron"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">Category *</label>
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value as CustomBoxItem['category'])}
                  className="w-full bg-parchment-light/60 border border-gold/30 rounded-xl px-3 py-2 text-xs font-dm focus:outline-none focus:border-saffron"
                >
                  <option value="grain">Grains & Rotis</option>
                  <option value="dal">Sacred Dals</option>
                  <option value="curry">Sabzi & Curries</option>
                  <option value="side">Accompaniments</option>
                  <option value="sweet">Divine Sweets</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">Thali Accent Color</label>
                <input
                  type="color"
                  value={itemColor}
                  onChange={(e) => setItemColor(e.target.value)}
                  className="w-full h-9 bg-transparent rounded-xl cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                Admin Centered Dish Image URL * (Shown in Custom Box)
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={itemImage}
                  onChange={(e) => setItemImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-parchment-light/60 border border-gold/30 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-saffron"
                  required
                />
                {itemImage && (
                  <div className="w-full h-32 rounded-xl overflow-hidden border border-gold/40 relative">
                    <img src={itemImage} alt="" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1.5 left-1.5 bg-black/70 text-white px-2 py-0.5 rounded text-[10px] font-dm">
                      Preview Artwork
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">Description</label>
              <textarea
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Brief description of the dish..."
                rows={2}
                className="w-full bg-parchment-light/60 border border-gold/30 rounded-xl px-3 py-2 text-xs font-dm focus:outline-none focus:border-saffron"
              />
            </div>

            {saveMsg && (
              <div className="p-2.5 bg-forest/10 border border-forest/30 rounded-xl text-forest font-dm font-bold text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> {saveMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-saffron text-white font-yatra text-base rounded-xl hover:bg-saffron-dark transition-all cursor-pointer shadow-md"
            >
              {editingId ? 'Save Dish Updates' : 'Add Dish to Custom Box'}
            </button>
          </form>
        </div>
      </div>

      {/* RIGHT PANEL: LIVE CUSTOM BOX ITEMS LIST */}
      <div className="lg:col-span-7 bg-white border border-gold/40 rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-gold/20">
          <div>
            <h3 className="text-xl font-yatra text-forest-dark">Custom Box Dish Catalog</h3>
            <p className="text-xs font-dm text-muted">
              {customBoxConfig.items.length} items available in customer box designer
            </p>
          </div>
          <span className="px-3 py-1 bg-forest/10 text-forest text-xs font-dm font-bold rounded-full">
            Min Limit: {customBoxConfig.minDishes} Dishes
          </span>
        </div>

        <div className="space-y-6 max-h-[680px] overflow-y-auto pr-2">
          {(['grain', 'dal', 'curry', 'side', 'sweet'] as const).map((cat) => {
            const catItems = customBoxConfig.items.filter((it) => it.category === cat);
            if (catItems.length === 0) return null;

            return (
              <div key={cat} className="space-y-2.5">
                <h4 className="text-xs font-dm font-extrabold uppercase tracking-wider text-saffron-dark bg-parchment/60 px-3 py-1.5 rounded-lg border border-gold/20">
                  {categoryLabels[cat]} ({catItems.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {catItems.map((item) => (
                    <div
                      key={item.id}
                      className="group bg-parchment-light/40 border border-gold/30 rounded-2xl p-3 flex items-center gap-3 hover:border-saffron transition-all relative"
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-gold/30 relative bg-charcoal">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        <div
                          className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full border border-white"
                          style={{ backgroundColor: item.color }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h5 className="font-bold text-xs text-charcoal truncate">{item.name}</h5>
                        <p className="text-[11px] text-muted line-clamp-2 font-dm mt-0.5">{item.desc}</p>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditClick(item)}
                          className="p-1.5 bg-white border border-gold/40 text-charcoal hover:text-saffron rounded-lg shadow-xs cursor-pointer"
                          title="Edit dish & image"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Remove Box Dish',
                              message: `Remove "${item.name}" from custom office box options?`,
                              confirmLabel: 'Remove',
                              tone: 'danger',
                            });
                            if (ok) removeCustomBoxItem(item.id);
                          }}
                          className="p-1.5 bg-white border border-gold/40 text-crimson/80 hover:text-crimson rounded-lg shadow-xs cursor-pointer"
                          title="Remove dish"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
