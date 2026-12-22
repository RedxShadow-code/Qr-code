import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  evaluateIngredientStock,
  summarizeIngredientInventory,
  type TenantIngredientStockItem
} from '../utils/inventoryStockAnalytics';
import { LowStockAlertWidget } from '../components/manager/LowStockAlertWidget';

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToInventoryIngredients: () => () => {},
    upsertInventoryIngredientInFirestore: vi.fn().mockResolvedValue({})
  };
});

const SAMPLE_INGREDIENTS: TenantIngredientStockItem[] = [
  {
    id: 'ing_ghee',
    tenantId: 'sri-harivansh',
    name: 'A2 Gir Cow Desi Ghee',
    category: 'Dairy & Ghee',
    currentStock: 2.0,
    unit: 'liters',
    minThreshold: 8.0,
    criticalThreshold: 3.0,
    reorderQuantity: 10,
    affectedDishes: ['Shahi Rajbhog Thali', 'Dal Baati Churma'],
    supplierName: 'Vrindavan Gau-Shala Dairy',
    lastRestocked: '2 days ago',
    updatedAt: '2026-11-25T10:00:00.000Z'
  },
  {
    id: 'ing_paneer',
    tenantId: 'sri-harivansh',
    name: 'Fresh Malai Paneer',
    category: 'Dairy & Ghee',
    currentStock: 4.0,
    unit: 'kg',
    minThreshold: 6.0,
    criticalThreshold: 2.0,
    reorderQuantity: 8,
    affectedDishes: ['Paneer Makhani'],
    supplierName: 'Vrindavan Gau-Shala Dairy',
    lastRestocked: 'This morning',
    updatedAt: '2026-11-25T10:00:00.000Z'
  },
  {
    id: 'ing_rice',
    tenantId: 'sri-harivansh',
    name: 'Aged Basmati Rice',
    category: 'Grains & Flours',
    currentStock: 25.0,
    unit: 'kg',
    minThreshold: 20.0,
    criticalThreshold: 7.0,
    reorderQuantity: 25,
    affectedDishes: ['Saffron Jeera Pulav'],
    supplierName: 'Satvik Harvest Wholesale',
    lastRestocked: 'Yesterday',
    updatedAt: '2026-11-25T10:00:00.000Z'
  }
];

describe('Manager Dashboard Low-Stock Ingredient Alert System', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('evaluates critical, low-stock, and optimal thresholds and sorts priority alerts first', () => {
    const gheeEval = evaluateIngredientStock(SAMPLE_INGREDIENTS[0]);
    expect(gheeEval.alertLevel).toBe('critical');
    expect(gheeEval.isCritical).toBe(true);
    expect(gheeEval.shortageToThreshold).toBe(6);

    const { evaluatedItems, summary } = summarizeIngredientInventory(SAMPLE_INGREDIENTS);
    expect(evaluatedItems[0].id).toBe('ing_ghee'); // critical first
    expect(evaluatedItems[1].id).toBe('ing_paneer'); // low second
    expect(evaluatedItems[2].id).toBe('ing_rice'); // optimal last
    expect(summary.criticalCount).toBe(1);
    expect(summary.lowCount).toBe(1);
    expect(summary.belowThresholdCount).toBe(2);
    expect(summary.optimalCount).toBe(1);
    expect(summary.affectedDishesCount).toBe(3);
  });

  it('supports proactive restocking, threshold tuning, filtering, and adding new ingredients', () => {
    const ControlledWrapper: React.FC = () => {
      const [items, setItems] = React.useState<TenantIngredientStockItem[]>(SAMPLE_INGREDIENTS);
      return (
        <LowStockAlertWidget
          tenantId="sri-harivansh"
          items={items}
          onItemsChange={setItems}
        />
      );
    };

    render(<ControlledWrapper />);

    expect(screen.getByTestId('low-stock-alert-widget')).toBeInTheDocument();
    expect(screen.getByTestId('low-stock-header-status')).toHaveTextContent(
      '2 Ingredients Below Threshold'
    );
    expect(screen.getByTestId('ingredient-status-ing_ghee')).toHaveTextContent('Critical Stock');
    expect(screen.getByTestId('ingredient-status-ing_paneer')).toHaveTextContent('Low Stock');
    expect(screen.getByTestId('ingredient-status-ing_rice')).toHaveTextContent('Optimal Stock');

    // Filter to Critical only
    fireEvent.click(screen.getByTestId('low-stock-filter-critical'));
    expect(screen.getByTestId('ingredient-row-ing_ghee')).toBeInTheDocument();
    expect(screen.queryByTestId('ingredient-row-ing_paneer')).not.toBeInTheDocument();

    // Return to All
    fireEvent.click(screen.getByTestId('low-stock-filter-all'));

    // Proactively restock Desi Ghee (+10 liters -> 12 liters vs 8 minThreshold)
    fireEvent.click(screen.getByTestId('quick-restock-btn-ing_ghee'));
    expect(screen.getByTestId('ingredient-status-ing_ghee')).toHaveTextContent('Optimal Stock');
    expect(screen.getByTestId('low-stock-header-status')).toHaveTextContent(
      '1 Ingredients Below Threshold'
    );

    // Edit Paneer thresholds down to Min 3 / Crit 1 -> transitions from Low Stock to Optimal Stock
    fireEvent.click(screen.getByTestId('threshold-edit-btn-ing_paneer'));
    fireEvent.change(screen.getByTestId('threshold-min-input-ing_paneer'), {
      target: { value: '3' }
    });
    fireEvent.change(screen.getByTestId('threshold-crit-input-ing_paneer'), {
      target: { value: '1' }
    });
    fireEvent.click(screen.getByTestId('threshold-save-btn-ing_paneer'));

    expect(screen.getByTestId('ingredient-status-ing_paneer')).toHaveTextContent('Optimal Stock');
    expect(screen.getByTestId('low-stock-header-status')).toHaveTextContent(
      'All Ingredients Above Threshold'
    );

    // Add a new ingredient below threshold (stock 1 vs min 5)
    fireEvent.click(screen.getByTestId('add-ingredient-toggle-btn'));
    fireEvent.change(screen.getByTestId('ingredient-input-name'), {
      target: { value: 'Organic Black Mustard Oil' }
    });
    fireEvent.change(screen.getByTestId('ingredient-input-stock'), {
      target: { value: '1' }
    });
    fireEvent.change(screen.getByTestId('ingredient-input-min'), {
      target: { value: '5' }
    });
    fireEvent.change(screen.getByTestId('ingredient-input-crit'), {
      target: { value: '2' }
    });
    fireEvent.click(screen.getByTestId('ingredient-submit-btn'));

    expect(screen.getByText('Organic Black Mustard Oil')).toBeInTheDocument();
    expect(screen.getByTestId('low-stock-header-status')).toHaveTextContent(
      '1 Ingredients Below Threshold'
    );
  });
});
