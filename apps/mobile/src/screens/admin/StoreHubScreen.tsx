/**
 * Store tab (school admin): everything about ordering in one place, in the order the work
 * happens. Shop (browse, cart, orders), ID cards (approve EduCard's proofs, then check
 * each student's card) and Setup (products, looks and the ID card design).
 */

import { ShoppingBag } from 'lucide-react-native';
import { useMemo } from 'react';

import { TileHub, type TileSection } from '@/components/screens/TileHub';
import { useCart, useProofs } from '@/features/store';
import {
  idCardApprovalsTile,
  idCardReviewTile,
  storeCartTile,
  storeOrdersTile,
  storeSetupTile,
  storeTile,
  useShowIdCardReview,
} from '@/features/store/store-menu-items';

export default function StoreHubScreen() {
  // ID Card Review appears once the school has an approved ID card design.
  const showIdCards = useShowIdCardReview();
  const { data: cart } = useCart();
  const { data: proofs } = useProofs('sent');

  const waiting = (proofs?.data ?? []).filter(
    proof => proof.can_decide && !proof.my_decision,
  ).length;
  const counts = {
    [storeCartTile.id]: cart?.data?.item_count || undefined,
    [idCardApprovalsTile.id]: waiting || undefined,
  };

  const sections = useMemo<TileSection[]>(
    () => [
      { title: 'Shop', items: [storeTile, storeCartTile, storeOrdersTile] },
      {
        title: 'ID cards',
        items: [
          idCardApprovalsTile,
          ...(showIdCards ? [idCardReviewTile] : []),
        ],
      },
      { title: 'Setup', items: [storeSetupTile] },
    ],
    [showIdCards],
  );

  return (
    <TileHub
      title="Store"
      subtitle="Order, approve ID cards & set up products"
      icon={ShoppingBag}
      gradient={['#ea580c', '#f97316', '#fb923c']}
      sections={sections}
      counts={counts}
    />
  );
}
