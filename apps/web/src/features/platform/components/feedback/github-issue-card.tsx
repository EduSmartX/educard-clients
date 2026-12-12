/**
 * The GitHub issue (or pull request) where the fix is tracked. Complaints get one filed
 * automatically when GitHub tracking is on; anyone working the ticket, engineers included,
 * can link one, replace it, or unlink it.
 */
import { useEffect, useState } from 'react';
import { ExternalLink, Github, Link2, Loader2, Pencil, Unlink } from 'lucide-react';
import { getFieldErrors, type PlatformFeedback } from '@educard/shared';
import { SectionCard } from '../common';
import { ConsoleButton, ConsoleInput, ToneBadge } from '../console';
import { useUpdatePlatformFeedback } from '../../hooks';

// Mirrors the server check: https://github.com/<owner>/<repo>/(issues|pull)/<n>
const GITHUB_LINK =
  /^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/(\d+)\/?([?#].*)?$/i;

const describe = (url: string) => {
  const match = GITHUB_LINK.exec(url);
  if (!match) {
    return { repo: '', kind: 'Issue', number: '' };
  }
  const [owner, repo] = url.replace(/^https:\/\/(www\.)?github\.com\//i, '').split('/');
  return {
    repo: `${owner}/${repo}`,
    kind: match[2] === 'pull' ? 'Pull request' : 'Issue',
    number: match[3],
  };
};

export function GithubIssueCard({ ticket }: Readonly<{ ticket: PlatformFeedback }>) {
  const update = useUpdatePlatformFeedback();
  const linked = ticket.github_issue_url;
  const [editing, setEditing] = useState(!linked);
  const [value, setValue] = useState(linked);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(ticket.github_issue_url);
    setEditing(!ticket.github_issue_url);
    setError('');
  }, [ticket.github_issue_url]);

  const save = (url: string) => {
    const trimmed = url.trim();
    if (trimmed && !GITHUB_LINK.test(trimmed)) {
      setError(
        'Paste a GitHub issue or pull request link, e.g. https://github.com/owner/repo/issues/12.'
      );
      return;
    }
    setError('');
    update.mutate(
      { id: ticket.public_id, github_issue_url: trimmed },
      {
        onError: (failure) => {
          const message = getFieldErrors(failure).github_issue_url;
          if (message) {
            setError(String(message));
          }
        },
      }
    );
  };

  const info = linked ? describe(linked) : null;

  return (
    <SectionCard
      title="GitHub issue"
      description="Where the fix is tracked. Update it on GitHub and here."
      icon={Github}
      tone="slate"
    >
      {linked && info && !editing ? (
        <div className="space-y-3">
          <a
            href={linked}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-2.5 rounded-[8px] border border-slate-200 bg-[linear-gradient(135deg,#f8fafc,#f5f3ff)] p-3 transition-colors hover:border-violet-300"
          >
            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-slate-900 text-white">
              <Github className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                {info.number ? `#${info.number}` : 'Linked issue'}
                <ToneBadge tone="violet">{info.kind}</ToneBadge>
              </span>
              {info.repo && (
                <span className="text-3xs block truncate text-slate-500">{info.repo}</span>
              )}
            </span>
            <ExternalLink
              className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 group-hover:text-violet-600"
              aria-hidden
            />
          </a>
          <div className="flex flex-wrap gap-2">
            <ConsoleButton
              variant="outline"
              onClick={() => setEditing(true)}
              disabled={update.isPending}
            >
              <Pencil aria-hidden /> Change link
            </ConsoleButton>
            <ConsoleButton variant="ghost" onClick={() => save('')} disabled={update.isPending}>
              {update.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Unlink aria-hidden />
              )}
              Unlink
            </ConsoleButton>
          </div>
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            save(value);
          }}
        >
          {!linked && (
            <p className="text-3xs text-slate-500">
              No GitHub issue linked yet. Paste the issue or pull request link.
            </p>
          )}
          <ConsoleInput
            type="url"
            inputMode="url"
            placeholder="https://github.com/owner/repo/issues/12"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label="GitHub issue link"
            aria-invalid={!!error}
          />
          {error && <p className="text-3xs text-rose-600">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <ConsoleButton
              type="submit"
              disabled={update.isPending || !value.trim() || value.trim() === linked}
            >
              {update.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Link2 aria-hidden />
              )}
              Link issue
            </ConsoleButton>
            {linked && (
              <ConsoleButton
                type="button"
                variant="outline"
                onClick={() => {
                  setValue(linked);
                  setEditing(false);
                  setError('');
                }}
              >
                Cancel
              </ConsoleButton>
            )}
          </div>
        </form>
      )}
    </SectionCard>
  );
}
