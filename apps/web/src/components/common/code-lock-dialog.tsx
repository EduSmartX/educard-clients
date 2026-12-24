/**
 * Shown whenever the API reports a code lock (too many wrong codes) or a sign-in lock
 * (too many wrong passwords), on any page.
 * The user can answer one of their security questions to unlock early, then request a
 * new code; without questions, or after too many wrong answers, they wait it out.
 */

import { useEffect, useState } from 'react';
import { Loader2, LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { codeLockTitle, isCodeLockError, onCodeLock, type CodeLockEvent } from '@educard/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function CodeLockDialog() {
  const [event, setEvent] = useState<CodeLockEvent | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    () =>
      onCodeLock((next) => {
        setEvent(next);
        setQuestion(next.lock.security_questions[0]?.key ?? '');
        setAnswer('');
        setError('');
      }),
    []
  );

  const close = () => setEvent(null);

  const unlock = async () => {
    if (!event || !question || !answer.trim()) {
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const message = await securityQuestionsApi.unlock(event.identifier, question, answer);
      toast.success(message);
      close();
    } catch (err) {
      // A lock error re-opens this dialog with the updated state through onCodeLock.
      if (!isCodeLockError(err)) {
        setError(getErrorMessage(err, 'Could not check the answer. Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const lock = event?.lock;
  const canAnswer = !!lock?.can_answer && lock.security_questions.length > 0;

  return (
    <Dialog open={!!event} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LockKeyhole className="h-5 w-5 text-amber-600" />
            {codeLockTitle(lock)}
          </DialogTitle>
          <DialogDescription>{event?.message}</DialogDescription>
        </DialogHeader>

        {lock && (
          <p className="text-muted-foreground text-sm">
            Locked until <strong>{formatTime(lock.locked_until)}</strong>. An alert was sent to the
            account owner.
          </p>
        )}

        {canAnswer && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code-lock-question">Security question</Label>
              <Select value={question} onValueChange={setQuestion}>
                <SelectTrigger id="code-lock-question">
                  <SelectValue placeholder="Choose a question" />
                </SelectTrigger>
                <SelectContent>
                  {lock.security_questions.map((item) => (
                    <SelectItem key={item.key} value={item.key}>
                      {item.text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="code-lock-answer">Answer</Label>
              <Input
                id="code-lock-answer"
                type="password"
                autoComplete="off"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void unlock()}
              />
              {error && <p className="text-destructive text-sm">{error}</p>}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {canAnswer ? 'Wait instead' : 'OK'}
          </Button>
          {canAnswer && (
            <Button onClick={() => void unlock()} disabled={submitting || !answer.trim()}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Unlock
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
