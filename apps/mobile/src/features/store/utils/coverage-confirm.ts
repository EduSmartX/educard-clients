/**
 * Asks before an ID card design takes classes over from another one. Each class prints
 * with one live design, so the server refuses an overlap (409) and lists it; the school
 * confirms here and the action is repeated with `replace` (the other product is unpublished,
 * its designs kept), or cancels and nothing changes.
 */
import {
  coverageConflictLines,
  idCardCoverageConflicts,
} from '@educard/shared';
import { Alert } from 'react-native';

/** True when the error was an overlap: the question is shown and `retry` runs on Replace. */
export function confirmCoverage(error: unknown, retry: () => void): boolean {
  const conflicts = idCardCoverageConflicts(error);
  if (!conflicts) {
    return false;
  }
  Alert.alert(
    'Replace the current ID card design?',
    [
      'Each class prints with one design. These classes already print with another one:',
      ...coverageConflictLines(conflicts).map(line => `• ${line}`),
      '',
      'Replacing unpublishes that product. Its designs are kept, so you can switch back by publishing it again.',
    ].join('\n'),
    [
      { text: 'Keep current design', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: retry },
    ],
  );
  return true;
}
