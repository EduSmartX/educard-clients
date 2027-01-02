/**
 * "Prints for: Class 1, Class 2" with Change classes, for an ID card product with a design.
 * The sheet picks all classes (the school default) or chosen ones; classes left out print
 * with the school default and the design is kept, so they can be picked again later.
 * Taking classes from another published product asks first (confirmCoverage).
 */
import {
  ALL_CLASSES_LABEL,
  getErrorMessage,
  schoolDefaultProduct,
  type CatalogProduct,
} from '@educard/shared';
import { Users } from 'lucide-react-native';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SubmitButton } from '@/components/common';
import { showToast } from '@/utils/toast';

import { useCatalog, useSaveCardClasses } from '../hooks/use-store';
import { confirmCoverage } from '../utils/coverage-confirm';
import {
  ClassScopePicker,
  WHOLE_SCHOOL_SCOPE,
  isScopeComplete,
  scopeClassIds,
  useGradeOptions,
  type ClassScope,
} from './ClassScopePicker';
import { storeStyles as s } from './store-styles';

function currentScope(
  product: CatalogProduct,
  options: { value: string; label: string }[],
): ClassScope {
  if (
    product.card_classes.length === 0 ||
    product.card_classes.includes(ALL_CLASSES_LABEL)
  ) {
    return WHOLE_SCHOOL_SCOPE;
  }
  const names = new Set(product.card_classes);
  return {
    wholeSchool: false,
    classIds: options
      .filter(option => names.has(option.label))
      .map(option => option.value),
  };
}

function CardClassesSheet({
  product,
  onClose,
}: Readonly<{ product: CatalogProduct; onClose: () => void }>) {
  const options = useGradeOptions();
  const { data: catalog } = useCatalog({ page_size: 100 });
  const [picked, setPicked] = useState<ClassScope | null>(null);
  const save = useSaveCardClasses(product.public_id);
  const scope = picked ?? currentScope(product, options);
  const fallback = schoolDefaultProduct(catalog?.data ?? [], product);

  const submit = (replace = false) =>
    save.mutate(
      {
        for_all_classes: scope.wholeSchool,
        class_public_ids: scopeClassIds(scope),
        replace,
      },
      {
        onSuccess: response => {
          showToast('success', response.message);
          onClose();
        },
        onError: error => {
          if (!confirmCoverage(error, () => submit(true))) {
            showToast(
              'error',
              getErrorMessage(error, 'Could not change the classes'),
            );
          }
        },
      },
    );

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View style={styles.sheet}>
          <Text style={styles.title}>Classes for {product.name}</Text>
          <Text style={[s.hint, styles.gap]}>
            Choose which classes print with this product&apos;s design.
          </Text>
          <ClassScopePicker value={scope} onChange={setPicked} />
          {!scope.wholeSchool && (
            <Text style={[s.hint, styles.gap]}>
              {fallback
                ? `Other classes keep their own design; those without one print with ${fallback.name}.`
                : 'Other classes keep their own design; those without one have no ID card design until one covers all classes.'}{' '}
              This design is kept, so you can add classes back any time.
            </Text>
          )}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancel} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <View style={styles.flex}>
              <SubmitButton
                label="Save classes"
                isLoading={save.isPending}
                disabled={!isScopeComplete(scope)}
                onPress={() => submit()}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function CardClassesRow({
  product,
}: Readonly<{ product: CatalogProduct }>) {
  const [changing, setChanging] = useState(false);
  if (product.card_classes.length === 0) {
    return null;
  }
  return (
    <View style={styles.row}>
      <Text style={styles.flex}>
        <Text style={s.hint}>
          {product.is_published ? 'Prints for: ' : 'Covers once published: '}
        </Text>
        <Text style={styles.strong}>{product.card_classes.join(', ')}</Text>
      </Text>
      <TouchableOpacity
        style={s.secondaryButton}
        onPress={() => setChanging(true)}
        accessibilityLabel="Change classes"
      >
        <Users size={14} color="#2563eb" />
        <Text style={s.secondaryButtonText}>Change classes</Text>
      </TouchableOpacity>
      {changing && (
        <CardClassesSheet
          product={product}
          onClose={() => setChanging(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { marginVertical: 8 },
  strong: { fontSize: 13, fontWeight: '600', color: '#111827' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f0f9ff',
    marginBottom: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
    maxHeight: '92%',
  },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#374151' },
});
