/**
 * Read hooks for the platform console's store (catalog and order desk).
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { QueryKeys } from '@educard/shared';
import {
  fetchCatalogMeta,
  fetchCategories,
  fetchDesign,
  fetchDesigns,
  fetchLineStudent,
  fetchOrderLine,
  fetchOrderTabs,
  fetchPlatformOrder,
  fetchPlatformOrders,
  fetchProduct,
  fetchProducts,
  fetchShipmentLabel,
  type ListParams,
} from '../api';

export function useCatalogMeta() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.CATALOG_META,
    queryFn: fetchCatalogMeta,
    select: (response) => response.data,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.CATEGORIES,
    queryFn: fetchCategories,
    select: (response) => response.data,
  });
}

export function useProducts(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.PRODUCTS(params),
    queryFn: () => fetchProducts(params),
    select: (response) => response.data,
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.PRODUCT(id ?? ''),
    queryFn: () => fetchProduct(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
  });
}

export function useDesigns(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.DESIGNS(params),
    queryFn: () => fetchDesigns(params),
    select: (response) => response.data,
  });
}

export function useDesign(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.DESIGN(id ?? ''),
    queryFn: () => fetchDesign(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
  });
}

export function usePlatformOrders(params: ListParams) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.ORDERS(params),
    queryFn: () => fetchPlatformOrders(params),
    placeholderData: keepPreviousData,
  });
}

export function useOrderTabs() {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.ORDER_TABS,
    queryFn: fetchOrderTabs,
    select: (response) => response.data,
  });
}

export function usePlatformOrder(id: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.ORDER(id ?? ''),
    queryFn: () => fetchPlatformOrder(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
  });
}

export function useOrderLine(id: string | undefined, item: number) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.LINE(id ?? '', item),
    queryFn: () => fetchOrderLine(id ?? '', item),
    select: (response) => response.data,
    enabled: !!id && item > 0,
  });
}

export function useLineStudent(id: string | undefined, item: number, student: string | null) {
  return useQuery({
    queryKey: QueryKeys.PLATFORM.LINE_STUDENT(id ?? '', item, student ?? ''),
    queryFn: () => fetchLineStudent(id ?? '', item, student ?? ''),
    select: (response) => response.data,
    enabled: !!id && item > 0 && !!student,
  });
}

export function useShipmentLabel(id: string | undefined) {
  return useQuery({
    queryKey: ['platform', 'store', 'shipment-label', id ?? ''],
    queryFn: () => fetchShipmentLabel(id ?? ''),
    select: (response) => response.data,
    enabled: !!id,
  });
}
