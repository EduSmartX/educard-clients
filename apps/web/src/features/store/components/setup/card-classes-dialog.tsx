/**
 * Change which classes an ID card product prints for: all classes (the school default) or
 * chosen ones. Classes left out print with the school default; the product's design is
 * kept, so they can be picked again later. Taking classes from another published product
 * asks first (see useCoverageConfirm).
 */
import { useState } from 'react';
import { Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  ALL_CLASSES_LABEL,
  getErrorMessage,
  schoolDefaultProduct,
  type CatalogProduct,
} from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCatalog, useSaveCardClasses } from '../../hooks/use-store';
import {
  ClassScopePicker,
  WHOLE_SCHOOL_SCOPE,
  isScopeComplete,
  scopeClassIds,
  useGradeOptions,
  type ClassScope,
} from '../class-scope-picker';
import { useCoverageConfirm } from '../coverage-confirm';

/** The product's current classes as a picker value (grade names matched to their options). */
function currentScope(product: CatalogProduct, options: { value: string; label: string }[]) {
  if (product.card_classes.length === 0 || product.card_classes.includes(ALL_CLASSES_LABEL)) {
    return WHOLE_SCHOOL_SCOPE;
  }
  const names = new Set(product.card_classes);
  return {
    wholeSchool: false,
    classIds: options.filter((option) => names.has(option.label)).map((option) => option.value),
  };
}

/** "Prints for: Class 1, Class 2 · Change classes" for an ID card product with a design. */
export function CardClassesRow({ product }: Readonly<{ product: CatalogProduct }>) {
  const [changing, setChanging] = useState(false);
  if (product.card_classes.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-sky-50/60 px-3 py-2 text-sm dark:bg-sky-950/30">
      <p>
        <span className="text-muted-foreground">
          {product.is_published ? 'Prints for' : 'Covers once published'}:
        </span>{' '}
        <span className="font-medium">{product.card_classes.join(', ')}</span>
      </p>
      <Button variant="outline" size="sm" onClick={() => setChanging(true)}>
        <Users className="mr-2 h-4 w-4" aria-hidden />
        Change classes
      </Button>
      {changing && <CardClassesDialog product={product} onClose={() => setChanging(false)} />}
    </div>
  );
}

export function CardClassesDialog({
  product,
  onClose,
}: Readonly<{ product: CatalogProduct; onClose: () => void }>) {
  const { options, isLoading } = useGradeOptions();
  const { data: catalog } = useCatalog({ page_size: 100 });
  const [picked, setPicked] = useState<ClassScope | null>(null);
  const save = useSaveCardClasses(product.public_id);
  const coverage = useCoverageConfirm();
  const scope = picked ?? currentScope(product, options);
  const fallback = schoolDefaultProduct(catalog?.data ?? [], product);

  const submit = (replace = false) =>
    save.mutate(
      { for_all_classes: scope.wholeSchool, class_public_ids: scopeClassIds(scope), replace },
      {
        onSuccess: (response) => {
          toast.success(response.message);
          onClose();
        },
        onError: (error: unknown) => {
          if (!coverage.handle(error, () => submit(true))) {
            toast.error(getErrorMessage(error, 'Could not change the classes'));
          }
        },
      }
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {coverage.dialog}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Classes for {product.name}</DialogTitle>
          <DialogDescription>
            Choose which classes print with this product&apos;s design.
          </DialogDescription>
        </DialogHeader>
        {!isLoading && (
          <ClassScopePicker
            value={scope}
            onChange={setPicked}
            wholeSchoolLabel="All classes (school default)"
          />
        )}
        {!scope.wholeSchool && (
          <p className="text-muted-foreground text-sm">
            {fallback ? (
              <>
                Other classes keep their own design; those without one print with{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {fallback.name}
                </span>
                .
              </>
            ) : (
              'Other classes keep their own design; those without one have no ID card design until one covers all classes.'
            )}{' '}
            This design is kept, so you can add classes back any time.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => submit()} disabled={!isScopeComplete(scope) || save.isPending}>
            {save.isPending ? 'Saving…' : 'Save classes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
