/**
 * Order ID cards (same steps as the web):
 *   1. Classes: all classes, or only the ones you select. Each class prints with the design
 *      approved for it; classes without a design or without students are skipped.
 *   2. Who: every student of those classes, or specific students searched across them.
 *   3. Preview: the real card for a student of a chosen class.
 *
 * The cart gets one line per class (each class has its own design and approval).
 */
import {
  APPROVAL_STATUS,
  STORE_CONFIG_KEY,
  getErrorMessage,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type IdCardTemplate,
  type Student,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import {
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubmitButton } from '@/components/common';
import {
  MultiSelectModal,
  SingleSelectModal,
} from '@/components/common/SelectionModal';
import { SegmentedSelector } from '@/components/ui';
import { useAllClasses } from '@/features/classes';
import {
  classLabel,
  classOrderedFrom,
  formatCurrency,
  resolveTemplate,
  useAddCartItem,
  useClassStudents,
  useIdCardTemplates,
} from '@/features/store';
import { CardSides } from '@/features/store/components/CardSides';
import {
  ChoiceCard,
  Notice,
  OrderStep,
  PickerButton,
} from '@/features/store/components/OrderParts';
import { StudentPickerModal, studentClassLabel } from '@/features/students';
import type { SharedStackNavigation } from '@/navigation/types';
import { showToast } from '@/utils/toast';

type Scope = 'all' | 'selected';
type Audience = 'all' | 'specific';
type Sheet = 'classes' | 'students' | 'preview' | null;

interface ClassPlan {
  section: Class;
  template: IdCardTemplate | undefined;
  /** The other product this class's cards are ordered from, or "". */
  orderedFrom: string;
  students: number | undefined;
  ready: boolean;
}

/** One plan per chosen class: its live design and whether it can be ordered from here. */
function buildPlans(
  classIds: string[],
  sections: Class[],
  templates: IdCardTemplate[],
  productId: string,
): ClassPlan[] {
  return classIds.flatMap(id => {
    const section = sections.find(item => item.public_id === id);
    if (!section) {
      return [];
    }
    const template = resolveTemplate(templates, section, productId);
    const students = section.student_count;
    return [
      {
        section,
        template,
        orderedFrom: classOrderedFrom(templates, section, productId),
        students,
        ready: Boolean(template) && students !== 0,
      },
    ];
  });
}

function totalStudents(plans: ClassPlan[]): number {
  return plans.reduce((sum, plan) => sum + (plan.students ?? 0), 0);
}

/** "3 classes selected", or empty for nothing selected (the picker shows its placeholder). */
function selectedLabel(count: number, singular: string, plural: string) {
  if (!count) {
    return '';
  }
  return `${count} ${count === 1 ? singular : plural} selected`;
}

/** What still stops the order from being added, or '' when it can be. */
function orderBlocker(
  classCount: number,
  readyCount: number,
  needsStudents: boolean,
): string {
  if (classCount === 0) {
    return 'Choose the classes.';
  }
  if (readyCount === 0) {
    return 'None of the chosen classes has both an approved design and students.';
  }
  return needsStudents ? 'Pick the students.' : '';
}

function planMeta(plan: ClassPlan): string {
  if (plan.ready) {
    return `${plan.students ?? '?'} cards · ${plan.template?.name ?? ''}`;
  }
  if (plan.orderedFrom) {
    return `Prints with ${plan.orderedFrom}: order it there`;
  }
  return plan.template
    ? 'No students yet: skipped'
    : 'No approved design: skipped';
}

/** The cart line's configuration for the chosen classes and students. */
function cartConfiguration(
  singleClassId: string | undefined,
  pickedIds: string[] | undefined,
): CartItemConfiguration {
  const configuration: CartItemConfiguration = {};
  if (singleClassId) {
    configuration[STORE_CONFIG_KEY.CLASS] = singleClassId;
  }
  if (pickedIds) {
    configuration[STORE_CONFIG_KEY.STUDENT_IDS] = pickedIds;
  } else if (singleClassId) {
    configuration[STORE_CONFIG_KEY.ALL_STUDENTS] = true;
  }
  return configuration;
}

/** The chosen classes worked out into plans, the card count and the preview card. */
function useIdCardPlan(
  product: CatalogProduct,
  scope: Scope,
  classIds: string[],
  specific: boolean,
  picked: Student[],
  previewClassId: string,
) {
  // Every page of classes, kept to those whose live card is this product's, so "All
  // classes" means every class this ID card is for.
  const { data: classesData } = useAllClasses();
  const { data: templatesResponse, isLoading: templatesLoading } =
    useIdCardTemplates({
      status: APPROVAL_STATUS.APPROVED,
    });
  const templates = useMemo(
    () => templatesResponse?.data ?? [],
    [templatesResponse],
  );
  const classesLoaded = Boolean(classesData) && !templatesLoading;
  const sections = useMemo(
    () =>
      (classesData?.classes ?? []).filter(section =>
        resolveTemplate(templates, section, product.public_id),
      ),
    [classesData, templates, product.public_id],
  );
  // "All classes" follows the loaded classes (including any that load later); only an
  // explicit selection is kept in state.
  const effectiveClassIds = useMemo(
    () =>
      scope === 'all' ? sections.map(section => section.public_id) : classIds,
    [scope, sections, classIds],
  );

  // Plans look classes up in every class, so a picked class that has since moved to
  // another product's design stays listed as skipped (with that product) instead of
  // vanishing.
  const plans: ClassPlan[] = useMemo(
    () =>
      buildPlans(
        effectiveClassIds,
        classesData?.classes ?? [],
        templates,
        product.public_id,
      ),
    [effectiveClassIds, classesData, templates, product.public_id],
  );
  const ready = plans.filter(plan => plan.ready);
  const skipped = plans.filter(plan => !plan.ready);
  const pickedClassIds = new Set(
    picked.map(student => student.class_info?.public_id),
  );
  const ordered = specific
    ? ready.filter(plan => pickedClassIds.has(plan.section.public_id))
    : ready;
  const cardCount = specific ? picked.length : totalStudents(ready);

  const previewPlan =
    ready.find(plan => plan.section.public_id === previewClassId) ??
    ordered[0] ??
    ready[0];
  const previewClass = previewPlan?.section.public_id;
  const previewStudents = useClassStudents(previewClass);
  const pickedInPreview = specific
    ? picked.find(student => student.class_info?.public_id === previewClass)
    : undefined;
  const previewStudent = pickedInPreview ?? previewStudents.students[0];

  return {
    sections,
    classesLoaded,
    effectiveClassIds,
    plans,
    ready,
    skipped,
    ordered,
    cardCount,
    previewPlan,
    previewStudent,
  };
}

function ClassPlanRow({
  plan,
  removable,
  onRemove,
}: Readonly<{
  plan: ClassPlan;
  removable: boolean;
  onRemove: (classId: string) => void;
}>) {
  return (
    <View style={[styles.planRow, !plan.ready && styles.planSkipped]}>
      {plan.ready ? (
        <CheckCircle2 size={18} color="#16a34a" />
      ) : (
        <AlertTriangle size={18} color="#d97706" />
      )}
      <View style={styles.flex}>
        <Text style={styles.planName}>{classLabel(plan.section)}</Text>
        <Text style={styles.planMeta}>{planMeta(plan)}</Text>
      </View>
      {removable ? (
        <TouchableOpacity
          hitSlop={10}
          onPress={() => onRemove(plan.section.public_id)}
          accessibilityLabel={`Remove ${classLabel(plan.section)}`}
        >
          <X size={18} color="#6b7280" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

interface ClassesStepProps {
  sectionCount: number;
  /** Classes and designs have loaded, so a count of 0 really means none. */
  loaded: boolean;
  scope: Scope;
  onChooseScope: (scope: Scope) => void;
  selectedCount: number;
  onOpenClasses: () => void;
  plans: ClassPlan[];
  skippedCount: number;
  complete: boolean;
  onToggleClass: (classId: string) => void;
}

function ClassesStep({
  sectionCount,
  loaded,
  scope,
  onChooseScope,
  selectedCount,
  onOpenClasses,
  plans,
  skippedCount,
  complete,
  onToggleClass,
}: Readonly<ClassesStepProps>) {
  const selecting = scope === 'selected';
  // Classes picked before their cards moved to another product stay listed (with that
  // product, and removable) under the notice.
  if (loaded && sectionCount === 0) {
    return (
      <OrderStep step={1} title="Choose the classes" complete={false}>
        <Notice tone="warning">
          No class prints with this ID card yet. Choose its classes in Store
          setup.
        </Notice>
        {plans.map(plan => (
          <ClassPlanRow
            key={plan.section.public_id}
            plan={plan}
            removable
            onRemove={onToggleClass}
          />
        ))}
      </OrderStep>
    );
  }
  return (
    <OrderStep
      step={1}
      title="Choose the classes"
      description="Each class prints with the design approved for it."
      complete={complete}
    >
      <SegmentedSelector
        options={[
          {
            value: 'all' as const,
            label: `All classes (${sectionCount})`,
          },
          { value: 'selected' as const, label: 'Only selected' },
        ]}
        value={scope}
        onChange={onChooseScope}
      />
      {selecting ? (
        <PickerButton
          label={selectedLabel(selectedCount, 'class', 'classes')}
          placeholder="Choose one or more classes"
          onPress={onOpenClasses}
        />
      ) : null}
      {plans.map(plan => (
        <ClassPlanRow
          key={plan.section.public_id}
          plan={plan}
          removable={selecting}
          onRemove={onToggleClass}
        />
      ))}
      {skippedCount > 0 ? (
        <Notice tone="warning">
          {skippedCount} class{skippedCount === 1 ? ' is' : 'es are'} skipped
          and will not be added to the cart.
        </Notice>
      ) : null}
    </OrderStep>
  );
}

/** The first six picked students, with their class when several classes are ordered. */
function PickedStudents({
  picked,
  withClass,
}: Readonly<{ picked: Student[]; withClass: boolean }>) {
  if (picked.length === 0) {
    return null;
  }
  return (
    <Text style={styles.muted} numberOfLines={3}>
      {picked
        .slice(0, 6)
        .map(student =>
          withClass
            ? `${student.full_name} (${studentClassLabel(student)})`
            : student.full_name,
        )
        .join(', ')}
      {picked.length > 6 ? ` +${picked.length - 6} more` : ''}
    </Text>
  );
}

interface AudienceStepProps {
  ready: ClassPlan[];
  specific: boolean;
  onChooseAudience: (audience: Audience) => void;
  picked: Student[];
  onOpenStudents: () => void;
  complete: boolean;
}

function AudienceStep({
  ready,
  specific,
  onChooseAudience,
  picked,
  onOpenStudents,
  complete,
}: Readonly<AudienceStepProps>) {
  const several = ready.length > 1;
  return (
    <OrderStep
      step={2}
      title="Who are the cards for?"
      description="One card per student, filled in from their profile."
      complete={complete}
    >
      {ready.length === 0 ? (
        <Text style={styles.muted}>Choose a class first.</Text>
      ) : (
        <>
          <ChoiceCard
            icon={Users}
            title="All students"
            description={`Everyone in the ${ready.length} class${
              ready.length === 1 ? '' : 'es'
            } (${totalStudents(ready)} cards)`}
            selected={!specific}
            onSelect={() => onChooseAudience('all')}
          />
          <ChoiceCard
            icon={UserCheck}
            title="Specific students"
            description={
              several
                ? 'Search across the chosen classes'
                : 'Search by name or roll number'
            }
            selected={specific}
            onSelect={() => onChooseAudience('specific')}
          />
          {specific ? (
            <>
              <PickerButton
                label={selectedLabel(picked.length, 'student', 'students')}
                placeholder="Search and select students"
                onPress={onOpenStudents}
              />
              <PickedStudents picked={picked} withClass={several} />
            </>
          ) : null}
        </>
      )}
    </OrderStep>
  );
}

interface PreviewStepProps {
  plan: ClassPlan | undefined;
  student: Student | undefined;
  canChooseClass: boolean;
  onOpenPreview: () => void;
  width: number;
}

function PreviewStep({
  plan,
  student,
  canChooseClass,
  onOpenPreview,
  width,
}: Readonly<PreviewStepProps>) {
  const template = plan?.template;
  return (
    <OrderStep
      step={3}
      title="Card preview"
      description="Exactly as it will print."
    >
      {template && student ? (
        <>
          {canChooseClass ? (
            <PickerButton
              label={`Preview: ${plan ? classLabel(plan.section) : ''}`}
              placeholder="Choose a class to preview"
              onPress={onOpenPreview}
            />
          ) : null}
          <Text style={styles.muted}>
            {student.full_name} · {template.name}
          </Text>
          {template.can_preview ? (
            <CardSides
              frontPath={template.front_preview_url}
              backPath={
                template.design?.has_back ? template.back_preview_url : null
              }
              orientation={template.design?.orientation ?? 'landscape'}
              width={width}
              student={student.public_id}
            />
          ) : (
            <Text style={styles.muted}>
              EduCard is still preparing this card’s print design.
            </Text>
          )}
        </>
      ) : (
        <Text style={styles.muted}>Choose a class to see the card.</Text>
      )}
    </OrderStep>
  );
}

export function IdCardOrderForm({
  product,
}: Readonly<{ product: CatalogProduct }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const addItem = useAddCartItem();

  const [scope, setScope] = useState<Scope>('selected');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [audience, setAudience] = useState<Audience>('all');
  const [picked, setPicked] = useState<Student[]>([]);
  const [previewClassId, setPreviewClassId] = useState('');
  const [sheet, setSheet] = useState<Sheet>(null);

  const specific = audience === 'specific';
  const {
    sections,
    classesLoaded,
    effectiveClassIds,
    plans,
    ready,
    skipped,
    ordered,
    cardCount,
    previewPlan,
    previewStudent,
  } = useIdCardPlan(product, scope, classIds, specific, picked, previewClassId);

  // "All classes" is derived from the loaded classes; going back starts a fresh selection.
  const chooseScope = (next: Scope) => {
    if (next === scope) {
      return;
    }
    setScope(next);
    setClassIds([]);
    setPicked([]);
    setPreviewClassId('');
  };
  const toggleClass = (id: string) => {
    setClassIds(current =>
      current.includes(id)
        ? current.filter(value => value !== id)
        : [...current, id],
    );
    setPicked(current =>
      current.filter(student => student.class_info?.public_id !== id),
    );
    setPreviewClassId('');
  };

  const blocker = orderBlocker(
    effectiveClassIds.length,
    ready.length,
    specific && picked.length === 0,
  );

  const handleAdd = () => {
    const single = ordered.length === 1 && effectiveClassIds.length === 1;
    const configuration = cartConfiguration(
      single ? ordered[0].section.public_id : undefined,
      specific ? picked.map(student => student.public_id) : undefined,
    );
    const several = ordered.length > 1;
    addItem.mutate(
      {
        product_public_id: product.public_id,
        configuration,
        ...(single
          ? {}
          : { classes: ordered.map(plan => plan.section.public_id) }),
      },
      {
        onSuccess: () => {
          showToast(
            'success',
            several
              ? `${product.name} for ${ordered.length} classes added to cart`
              : `${product.name} added to cart`,
          );
          navigation.goBack();
        },
        onError: error =>
          showToast('error', getErrorMessage(error, 'Could not add this item')),
      },
    );
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 140 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <ClassesStep
          sectionCount={sections.length}
          loaded={classesLoaded}
          scope={scope}
          onChooseScope={chooseScope}
          selectedCount={classIds.length}
          onOpenClasses={() => setSheet('classes')}
          plans={plans}
          skippedCount={skipped.length}
          complete={ready.length > 0}
          onToggleClass={toggleClass}
        />

        <AudienceStep
          ready={ready}
          specific={specific}
          onChooseAudience={setAudience}
          picked={picked}
          onOpenStudents={() => setSheet('students')}
          complete={ready.length > 0 && cardCount > 0}
        />

        <PreviewStep
          plan={previewPlan}
          student={previewStudent}
          canChooseClass={ready.length > 1}
          onOpenPreview={() => setSheet('preview')}
          width={width - 32 - 28 - 4}
        />
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.barSummary}>
          <Text style={styles.barMeta}>
            {ordered.length} class{ordered.length === 1 ? '' : 'es'} ·{' '}
            {cardCount} card
            {cardCount === 1 ? '' : 's'}
          </Text>
          <Text style={styles.barTotal}>
            {formatCurrency(cardCount * Number(product.price))}
          </Text>
        </View>
        {blocker ? <Text style={styles.blocker}>{blocker}</Text> : null}
        <SubmitButton
          label="Add to cart"
          onPress={handleAdd}
          isLoading={addItem.isPending}
          disabled={Boolean(blocker)}
        />
      </View>

      <MultiSelectModal
        visible={sheet === 'classes'}
        onClose={() => setSheet(null)}
        title="Choose classes"
        options={sections.map(section => ({
          value: section.public_id,
          label: classLabel(section),
        }))}
        selectedValues={classIds}
        onToggle={toggleClass}
        searchable
        searchPlaceholder="Search classes"
      />
      <StudentPickerModal
        visible={sheet === 'students'}
        onClose={() => setSheet(null)}
        classIds={ready.map(plan => plan.section.public_id)}
        value={picked}
        onChange={setPicked}
      />
      <SingleSelectModal
        visible={sheet === 'preview'}
        onClose={() => setSheet(null)}
        title="Preview class"
        options={ready.map(plan => ({
          value: plan.section.public_id,
          label: classLabel(plan.section),
        }))}
        selectedValue={previewPlan?.section.public_id ?? ''}
        onSelect={value => setPreviewClassId(value)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 14 },
  muted: { fontSize: 14, color: '#6b7280', lineHeight: 20 },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
  },
  planSkipped: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  planName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  planMeta: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    elevation: 12,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  barSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barMeta: { fontSize: 14, color: '#4b5563', fontWeight: '600' },
  barTotal: { fontSize: 18, fontWeight: '800', color: '#111827' },
  blocker: { fontSize: 13, color: '#b45309' },
});
