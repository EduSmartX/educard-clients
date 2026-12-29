import {
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  AddCartItemPayload,
  AdoptIdCardDesignPayload,
  CardClassesPayload,
  CatalogQueryParams,
  ClassLookPayload,
  DesignRequestPayload,
  OrderQueryParams,
  OrderStatus,
  PlaceOrderPayload,
  ProductCustomizationPayload,
  ProofDecisionPayload,
  ProofStatus,
  ShipmentEventPayload,
  SubmissionQueryParams,
} from '@educard/shared';

import {
  addCartItem,
  addProductPhoto,
  adoptIdCardDesign,
  clearCart,
  decideProof,
  getBookSets,
  getCardPreview,
  getCart,
  getCatalog,
  getIdCardDesigns,
  getIdCardCorrections,
  getIdCardStatus,
  getIdCardTemplates,
  getOrder,
  getOrderFilterOptions,
  getOrders,
  getProductLooks,
  getProofDetail,
  getProofs,
  getPublicShipment,
  getShipmentTracking,
  getStudentCard,
  placeOrder,
  recordShipmentEvent,
  removeCartItem,
  removeProductPhoto,
  saveClassLook,
  saveCardClasses,
  saveProductCustomization,
  setPrimaryProductPhoto,
  unpublishProduct,
  updateCartItem,
  updateOrderStatus,
  updateProductProperties,
  idCardRequestApi,
  withdrawIdCardTemplate,
  type UploadFile,
} from '../api/store-api';

export const storeKeys = {
  all: ['store'] as const,
  catalog: (params?: CatalogQueryParams) =>
    [...storeKeys.all, 'catalog', params] as const,
  cart: () => [...storeKeys.all, 'cart'] as const,
  orders: (params?: OrderQueryParams) =>
    // No params = the ['store', 'orders'] prefix, so invalidating it refreshes every
    // order list (filtered or not, paged or not).
    params
      ? ([...storeKeys.all, 'orders', params] as const)
      : ([...storeKeys.all, 'orders'] as const),
  orderPages: (params?: OrderQueryParams) =>
    [...storeKeys.all, 'orders', 'pages', params ?? {}] as const,
  orderFilters: () => [...storeKeys.all, 'orders', 'filters'] as const,
  // Under 'orders', so refreshing the order lists refreshes an open order too.
  order: (publicId: string) =>
    [...storeKeys.all, 'orders', 'detail', publicId] as const,
  idCardTemplates: (params?: SubmissionQueryParams) =>
    [...storeKeys.all, 'id-card-templates', params] as const,
  idCardRequests: () => [...storeKeys.all, 'id-card-requests'] as const,
  idCardRequest: (publicId: string) =>
    [...storeKeys.all, 'id-card-requests', 'detail', publicId] as const,
  bookSets: (params?: SubmissionQueryParams) =>
    [...storeKeys.all, 'book-sets', params] as const,
  tracking: (token: string) => [...storeKeys.all, 'tracking', token] as const,
  designs: () => [...storeKeys.all, 'id-card-designs'] as const,
  looks: (publicId: string) => [...storeKeys.all, 'looks', publicId] as const,
  cardPreview: (path: string, student?: string) =>
    [...storeKeys.all, 'card-preview', path, student ?? ''] as const,
  proofsAll: () => [...storeKeys.all, 'proofs'] as const,
  proofs: (status?: ProofStatus) =>
    [...storeKeys.all, 'proofs', status ?? ''] as const,
  proof: (publicId: string) =>
    [...storeKeys.all, 'proofs', 'detail', publicId] as const,
  studentCard: (studentId: string) =>
    [...storeKeys.all, 'student-card', studentId] as const,
  idCardStatus: () => [...storeKeys.all, 'id-card-status'] as const,
  idCardCorrections: () => [...storeKeys.all, 'id-card-corrections'] as const,
  classRoster: (classId: string | undefined) =>
    [...storeKeys.all, 'class-roster', classId ?? ''] as const,
  classStudents: (classPublicId: string | undefined) =>
    [...storeKeys.all, 'class-students', classPublicId ?? ''] as const,
  publicShipment: (token: string) =>
    [...storeKeys.all, 'public-shipment', token] as const,
};

export function useCatalog(params?: CatalogQueryParams) {
  return useQuery({
    queryKey: storeKeys.catalog(params),
    queryFn: () => getCatalog(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCart() {
  return useQuery({
    queryKey: storeKeys.cart(),
    queryFn: getCart,
  });
}

/** Every write to the cart (and placing the order) shares this key and scope. */
const CART_WRITE_KEY = ['store', 'cart-write'] as const;
// One scope runs the writes one after another, so an earlier response can never replace
// the cart a later write returned, and checkout waits for the edits before it.
const CART_WRITE_SCOPE = { id: 'store-cart' };

/** True while any cart edit is still saving (each hook's isPending covers only its own last call). */
export function useIsCartSaving() {
  return useIsMutating({ mutationKey: CART_WRITE_KEY }) > 0;
}

/** Cart mutations return the whole cart, so seed the cache instead of refetching. */
function useCartMutation<TVariables>(
  mutationFn: (variables: TVariables) => ReturnType<typeof getCart>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: CART_WRITE_KEY,
    scope: CART_WRITE_SCOPE,
    mutationFn,
    onSuccess: response => {
      queryClient.setQueryData(storeKeys.cart(), response);
    },
  });
}

export function useAddCartItem() {
  return useCartMutation((payload: AddCartItemPayload) => addCartItem(payload));
}

export function useUpdateCartItem() {
  return useCartMutation(
    ({ publicId, quantity }: { publicId: string; quantity: number }) =>
      updateCartItem(publicId, { quantity }),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((publicId: string) => removeCartItem(publicId));
}

export function useClearCart() {
  return useCartMutation(() => clearCart());
}

/**
 * Place the order, queued behind any cart edit still saving so the order is what the user
 * saw. The store refetches after a failure too: if the response was lost after the order
 * went through, the cart comes back empty and the order shows in the list, so nobody
 * orders twice. The refetch is returned, so the order stays pending (button disabled)
 * until the cart is reloaded.
 */
export function usePlaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    scope: CART_WRITE_SCOPE,
    mutationFn: (payload: PlaceOrderPayload) => placeOrder(payload),
    onSettled: () => queryClient.invalidateQueries({ queryKey: storeKeys.all }),
  });
}

export function useOrders(params?: OrderQueryParams) {
  return useQuery({
    queryKey: storeKeys.orders(params),
    queryFn: () => getOrders(params),
  });
}

/**
 * The order list with filters, a page at a time (load more on scroll); the current list
 * stays on screen while new filters load.
 */
export function useOrderPages(params: OrderQueryParams) {
  return useInfiniteQuery({
    queryKey: storeKeys.orderPages(params),
    queryFn: ({ pageParam }) => getOrders({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: lastPage =>
      lastPage.pagination?.has_next
        ? lastPage.pagination.current_page + 1
        : undefined,
    select: data => ({
      items: data.pages.flatMap(page => page.data),
      totalCount: data.pages[0]?.pagination?.count ?? 0,
    }),
    placeholderData: previous => previous,
  });
}

/** One order with its lines and shipments, for the order detail screen. */
export function useOrder(publicId: string) {
  return useQuery({
    queryKey: storeKeys.order(publicId),
    queryFn: () => getOrder(publicId),
    select: response => response.data,
  });
}

/** Statuses and the products this school has ordered, for the order filters. */
export function useOrderFilterOptions() {
  return useQuery({
    queryKey: storeKeys.orderFilters(),
    queryFn: getOrderFilterOptions,
    staleTime: 5 * 60 * 1000,
    select: response => response.data,
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      publicId,
      status,
      reason,
    }: {
      publicId: string;
      status: OrderStatus;
      reason?: string;
    }) => updateOrderStatus(publicId, { status, reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storeKeys.all });
    },
  });
}

export function useIdCardTemplates(
  params?: SubmissionQueryParams,
  enabled = true,
) {
  return useQuery({
    queryKey: storeKeys.idCardTemplates(params),
    queryFn: () => getIdCardTemplates(params),
    enabled,
  });
}

export function useBookSets(params?: SubmissionQueryParams, enabled = true) {
  return useQuery({
    queryKey: storeKeys.bookSets(params),
    queryFn: () => getBookSets(params),
    enabled,
  });
}

/** Store Setup writes: refresh every store query (catalog images follow looks). */
function useStoreMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      // Rendered card previews do not change with these writes; keep them cached.
      queryClient.invalidateQueries({
        queryKey: storeKeys.all,
        predicate: query => query.queryKey[1] !== 'card-preview',
      });
    },
  });
}

export function useUpdateProductProperties() {
  return useStoreMutation(
    ({
      publicId,
      properties,
    }: {
      publicId: string;
      properties: Record<string, string>;
    }) => updateProductProperties(publicId, properties),
  );
}

export function useIdCardDesigns(enabled = true) {
  return useQuery({
    queryKey: storeKeys.designs(),
    queryFn: getIdCardDesigns,
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

export function useAdoptIdCardDesign() {
  return useStoreMutation((payload: AdoptIdCardDesignPayload) =>
    adoptIdCardDesign(payload),
  );
}

/** `stage: "open"` leaves out requests already Ready. */
export function useIdCardRequests(params?: { stage?: string }) {
  return useQuery({
    queryKey: [...storeKeys.idCardRequests(), params],
    queryFn: () => idCardRequestApi.fetchRequests(params),
  });
}

export function useIdCardRequest(publicId: string | undefined) {
  return useQuery({
    queryKey: storeKeys.idCardRequest(publicId ?? ''),
    queryFn: () => idCardRequestApi.fetchRequest(publicId as string),
    enabled: Boolean(publicId),
  });
}

/** Send a new request (both sides required) or edit one (only what changed). */
export function useSaveIdCardRequest() {
  return useStoreMutation(
    ({
      publicId,
      payload,
      front,
      back,
    }: {
      publicId?: string;
      payload: DesignRequestPayload;
      front?: UploadFile;
      back?: UploadFile;
    }) =>
      publicId
        ? idCardRequestApi.updateRequest(publicId, payload, { front, back })
        : idCardRequestApi.submitRequest(payload, {
            front: front as UploadFile,
            back: back as UploadFile,
          }),
  );
}

export function useWithdrawIdCardRequest() {
  return useStoreMutation((publicId: string) =>
    idCardRequestApi.withdrawRequest(publicId),
  );
}

/**
 * Approve the sample cards (note ignored; `replace` takes over classes another design
 * prints for) or ask for changes (note required).
 */
export function useDecideIdCardRequest() {
  return useStoreMutation(
    ({
      publicId,
      approve,
      note,
      replace = false,
    }: {
      publicId: string;
      approve: boolean;
      note?: string;
      replace?: boolean;
    }) =>
      approve
        ? idCardRequestApi.approveRequest(publicId, replace)
        : idCardRequestApi.requestChanges(publicId, note ?? ''),
  );
}

export function useSaveProductCustomization(publicId: string) {
  return useStoreMutation((payload: ProductCustomizationPayload) =>
    saveProductCustomization(publicId, payload),
  );
}

export function useUnpublishProduct(publicId: string) {
  return useStoreMutation(() => unpublishProduct(publicId));
}

/** The classes an ID card product prints for. */
export function useSaveCardClasses(publicId: string) {
  return useStoreMutation((payload: CardClassesPayload) =>
    saveCardClasses(publicId, payload),
  );
}

export function useWithdrawIdCardTemplate() {
  return useStoreMutation((publicId: string) =>
    withdrawIdCardTemplate(publicId),
  );
}

/** Data URI of a rendered card side, optionally with one student's details. */
export function useCardPreview(path: string | undefined, student?: string) {
  return useQuery({
    queryKey: storeKeys.cardPreview(path ?? '', student),
    queryFn: () => getCardPreview(path as string, student),
    enabled: Boolean(path),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

// ── ID card proofs and a student's card ─────────────────────────────────────

export function useProofs(status?: ProofStatus) {
  return useQuery({
    queryKey: storeKeys.proofs(status),
    queryFn: () => getProofs(status),
  });
}

export function useProofDetail(publicId: string | undefined) {
  return useQuery({
    queryKey: storeKeys.proof(publicId ?? ''),
    queryFn: () => getProofDetail(publicId as string),
    enabled: Boolean(publicId),
  });
}

export function useDecideProof(publicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProofDecisionPayload) =>
      decideProof(publicId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storeKeys.proofsAll() });
      queryClient.invalidateQueries({ queryKey: storeKeys.proof(publicId) });
      queryClient.invalidateQueries({ queryKey: storeKeys.orders() });
    },
  });
}

export function useStudentCard(studentId: string | undefined) {
  return useQuery({
    queryKey: storeKeys.studentCard(studentId ?? ''),
    queryFn: () => getStudentCard(studentId as string),
    enabled: Boolean(studentId),
    retry: false,
  });
}

/** Student details EduCard asked the school to fix (ID Card Approvals and Orders). */
export function useIdCardCorrections() {
  return useQuery({
    queryKey: storeKeys.idCardCorrections(),
    queryFn: getIdCardCorrections,
    refetchOnMount: 'always',
    select: response => response.data ?? [],
  });
}

/**
 * Whether the school has an approved ID card design. "ID Card Review" stays hidden
 * until it does. Only school admins and teachers can ask (`enabled`).
 */
export function useIdCardStatus(enabled = true) {
  return useQuery({
    queryKey: storeKeys.idCardStatus(),
    queryFn: getIdCardStatus,
    enabled,
    staleTime: 5 * 60 * 1000,
    select: response => response.data?.has_approved_design ?? false,
  });
}

export function useProductLooks(publicId: string | undefined) {
  return useQuery({
    queryKey: storeKeys.looks(publicId ?? ''),
    queryFn: () => getProductLooks(publicId as string),
    enabled: Boolean(publicId),
  });
}

export function useSaveClassLook(publicId: string) {
  return useStoreMutation((payload: ClassLookPayload) =>
    saveClassLook(publicId, payload),
  );
}

export function useAddProductPhoto(publicId: string) {
  return useStoreMutation(
    ({
      image,
      classPublicIds,
    }: {
      image: UploadFile;
      /** Empty = whole school; several classes share one upload. */
      classPublicIds?: string[];
    }) => addProductPhoto(publicId, image, classPublicIds),
  );
}

export function useSetPrimaryProductPhoto(publicId: string) {
  return useStoreMutation((photoId: string) =>
    setPrimaryProductPhoto(publicId, photoId),
  );
}

export function useRemoveProductPhoto(publicId: string) {
  return useStoreMutation((photoId: string) =>
    removeProductPhoto(publicId, photoId),
  );
}

/** A shipment opened from its QR code; works signed in or not. */
/** How often an open public shipment screen re-checks that it may still be shown. */
const PUBLIC_SHIPMENT_RECHECK_MS = 60 * 1000;

/**
 * A shipment opened from its QR link, signed in or not. Access can be switched off on
 * the server at any time, so nothing is reused: every open asks the server again, an
 * open screen re-checks every minute, and nothing is kept once the screen is left.
 */
export function usePublicShipment(token: string) {
  return useQuery({
    queryKey: storeKeys.publicShipment(token),
    queryFn: () => getPublicShipment(token),
    enabled: Boolean(token),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: PUBLIC_SHIPMENT_RECHECK_MS,
  });
}

export function useShipmentTracking(token: string) {
  return useQuery({
    queryKey: storeKeys.tracking(token),
    queryFn: () => getShipmentTracking(token),
    enabled: Boolean(token),
    retry: false,
  });
}

/** Record a scan event; the order may now be delivered, so everything but this screen refreshes. */
export function useRecordShipmentEvent(token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ShipmentEventPayload) =>
      recordShipmentEvent(token, payload),
    onSuccess: response => {
      queryClient.setQueryData(storeKeys.tracking(token), response);
      queryClient.invalidateQueries({
        queryKey: storeKeys.all,
        predicate: query => query.queryKey[1] !== 'tracking',
      });
    },
  });
}
