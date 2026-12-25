/**
 * Security Questions Form
 * Choose 3 security questions and answers. They let the user unlock verification codes
 * early after too many wrong codes. Answers are sent encrypted and never shown again;
 * saving replaces all three and needs the current password.
 */

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Eye, EyeOff, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import type { SecurityAnswerInput } from '@educard/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { securityQuestionsApi } from '@/lib/security-questions';

const QUERY_KEY = ['security-questions', 'me'];
const ROW_SLOTS = ['first', 'second', 'third'] as const;
const EMPTY_ROWS: SecurityAnswerInput[] = ROW_SLOTS.map(() => ({ question: '', answer: '' }));

/** The questions already saved: a spinner while loading, the list, or a "not set" note. */
function SavedQuestions({
  isLoading,
  selected,
}: Readonly<{ isLoading: boolean; selected: ReadonlyArray<{ key: string; text: string }> }>) {
  if (isLoading) {
    return <Loader2 className="text-muted-foreground h-5 w-5 animate-spin" />;
  }
  if (selected.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">You have not set security questions yet.</p>
    );
  }
  return (
    <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm dark:border-green-900 dark:bg-green-950">
      <p className="mb-2 flex items-center gap-2 font-medium">
        <CheckCircle2 className="h-4 w-4 text-green-600" />
        Your security questions are set
      </p>
      <ul className="text-muted-foreground list-disc space-y-1 pl-6">
        {selected.map((item) => (
          <li key={item.key}>{item.text}</li>
        ))}
      </ul>
    </div>
  );
}

export function SecurityQuestionsForm() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => securityQuestionsApi.get(),
  });
  const [rows, setRows] = useState<SecurityAnswerInput[]>(EMPTY_ROWS);
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const saveMutation = useMutation({
    mutationFn: () => securityQuestionsApi.save(currentPassword, rows),
    onSuccess: (response) => {
      queryClient.setQueryData(QUERY_KEY, response.data);
      setRows(EMPTY_ROWS);
      setCurrentPassword('');
      toast.success(response.message);
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Could not save security questions.'));
    },
  });

  const questions = data?.questions ?? [];
  const selected = questions.filter((item) => data?.selected.includes(item.key));
  const chosenKeys = rows.map((row) => row.question);

  const updateRow = (index: number, change: Partial<SecurityAnswerInput>) => {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...change } : row)));
    setFormError('');
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (rows.some((row) => !row.question || row.answer.trim().length < 2)) {
      setFormError('Choose 3 questions and give each an answer of at least 2 characters.');
      return;
    }
    if (new Set(chosenKeys).size !== rows.length) {
      setFormError('Choose 3 different questions.');
      return;
    }
    if (!currentPassword) {
      setFormError('Enter your current password to save.');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Security Questions</CardTitle>
        <CardDescription>
          After 5 wrong verification codes, codes are locked for 30 minutes. Answering one of these
          questions unlocks them straight away. Pick answers only you know.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <SavedQuestions isLoading={isLoading} selected={selected} />

        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm font-medium">
            {selected.length > 0 ? 'Replace your questions' : 'Choose your questions'}
          </p>
          {rows.map((row, index) => (
            <div key={ROW_SLOTS[index]} className="grid gap-2 sm:grid-cols-2">
              <Select
                value={row.question}
                onValueChange={(value) => updateRow(index, { question: value })}
              >
                <SelectTrigger aria-label={`Question ${index + 1}`}>
                  <SelectValue placeholder={`Question ${index + 1}`} />
                </SelectTrigger>
                <SelectContent>
                  {questions.map((item) => (
                    <SelectItem
                      key={item.key}
                      value={item.key}
                      disabled={chosenKeys.includes(item.key) && row.question !== item.key}
                    >
                      {item.text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="password"
                autoComplete="off"
                placeholder="Answer"
                aria-label={`Answer ${index + 1}`}
                maxLength={100}
                value={row.answer}
                onChange={(e) => updateRow(index, { answer: e.target.value })}
              />
            </div>
          ))}

          <div className="space-y-2">
            <Label htmlFor="security-current-password">Current password</Label>
            <div className="relative">
              <Input
                id="security-current-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setFormError('');
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {formError && <p className="text-destructive text-sm">{formError}</p>}

          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Security Questions
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
