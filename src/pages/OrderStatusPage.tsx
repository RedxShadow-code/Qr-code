import React from 'react';
import { DinerOrderStatusView } from '../components/orders/DinerOrderStatusView';
import { DynamicSeoHead } from '../components/DynamicSeoHead';
import { JaliTexture } from '../components/JaliTexture';

export const OrderStatusPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-parchment relative overflow-hidden pb-16">
      <DynamicSeoHead />
      <JaliTexture variant="jali" opacity={0.15} />

      <div className="relative z-10 pt-4 sm:pt-6">
        <DinerOrderStatusView />
      </div>
    </div>
  );
};
