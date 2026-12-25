import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { PlatformCategory } from '@educard/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSaveCategory } from '../../hooks';
import {
  ConsoleButton as Button,
  ConsoleInput as Input,
  ConsoleLabel as Label,
  ConsoleTextarea as Textarea,
} from '../console';

interface CategoryDialogProps {
  /** Category to edit; null to add; undefined keeps the dialog closed. */
  category: PlatformCategory | null | undefined;
  onClose: () => void;
}

const EMPTY = { code: '', display_name: '', description: '', display_order: 0 };

/** Stays open while saving, so the save's answer cannot close a dialog opened after it. */
export function CategoryDialog({ category, onClose }: Readonly<CategoryDialogProps>) {
  const open = category !== undefined;
  const [values, setValues] = useState(EMPTY);
  const save = useSaveCategory();

  useEffect(() => {
    if (open) {
      setValues(category ? { ...category } : EMPTY);
    }
  }, [open, category]);

  const submit = () =>
    save.mutate(
      {
        id: category?.id,
        payload: {
          ...(category ? {} : { code: values.code.trim().toLowerCase() }),
          display_name: values.display_name.trim(),
          description: values.description.trim(),
          display_order: Number(values.display_order) || 0,
        },
      },
      { onSuccess: onClose }
    );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !save.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'Add category'}</DialogTitle>
          <DialogDescription>Groups products in every school's store.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="category-name">Name *</Label>
            <Input
              id="category-name"
              value={values.display_name}
              onChange={(event) => setValues({ ...values, display_name: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category-code">Code *</Label>
            <Input
              id="category-code"
              value={values.code}
              disabled={!!category}
              placeholder="uniform"
              onChange={(event) => setValues({ ...values, code: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category-description">Description</Label>
            <Textarea
              id="category-description"
              rows={2}
              value={values.description}
              onChange={(event) => setValues({ ...values, description: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category-order">Display order</Label>
            <Input
              id="category-order"
              type="number"
              value={values.display_order}
              onChange={(event) =>
                setValues({ ...values, display_order: Number(event.target.value) })
              }
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={
              save.isPending || !values.display_name.trim() || (!category && !values.code.trim())
            }
          >
            {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
