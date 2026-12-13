/**
 * Write hooks for the platform console's store (catalog and order desk).
 */
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@educard/shared';
import {
  deleteCategory,
  deleteDesign,
  deleteProduct,
  recordShipmentEvent,
  runLineAction,
  runOrderAction,
  saveCategory,
  saveDesign,
  saveProduct,
  type CategoryPayload,
  type LineActionPayload,
  type OrderAction,
  type ShipmentEventPayload,
} from '../api';

const CATALOG_KEYS: QueryKey[] = [['platform', 'store']];
const ORDER_KEYS: QueryKey[] = [
  ['platform', 'store', 'order'],
  ['platform', 'store', 'orders'],
];

function useStoreMutation<TVariables, TResult extends { message: string }>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  invalidate: QueryKey[],
  fallbackError: string
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) => {
      toast.success(result.message);
      invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, fallbackError)),
  });
}

export function useSaveCategory() {
  return useStoreMutation(
    ({ id, payload }: { id?: string; payload: CategoryPayload }) => saveCategory(payload, id),
    CATALOG_KEYS,
    'Could not save the category'
  );
}

export function useDeleteCategory() {
  return useStoreMutation(deleteCategory, CATALOG_KEYS, 'Could not delete the category');
}

export function useSaveProduct() {
  return useStoreMutation(
    ({ id, form }: { id?: string; form: FormData }) => saveProduct(form, id),
    CATALOG_KEYS,
    'Could not save the product'
  );
}

export function useDeleteProduct() {
  return useStoreMutation(deleteProduct, CATALOG_KEYS, 'Could not delete the product');
}

export function useSaveDesign() {
  return useStoreMutation(
    ({ id, form }: { id?: string; form: FormData }) => saveDesign(form, id),
    CATALOG_KEYS,
    'Could not save the design'
  );
}

export function useDeleteDesign() {
  return useStoreMutation(deleteDesign, CATALOG_KEYS, 'Could not delete the design');
}

export function useOrderAction(orderId: string) {
  return useStoreMutation(
    (action: OrderAction) => runOrderAction(orderId, action),
    ORDER_KEYS,
    'Could not update the order'
  );
}

export function useLineAction(orderId: string, item: number) {
  return useStoreMutation(
    (payload: LineActionPayload) => runLineAction(orderId, item, payload),
    ORDER_KEYS,
    'Could not complete that step'
  );
}

export function useShipmentEvent() {
  return useStoreMutation(
    ({ id, payload }: { id: string; payload: ShipmentEventPayload }) =>
      recordShipmentEvent(id, payload),
    ORDER_KEYS,
    'Could not update the shipment'
  );
}
