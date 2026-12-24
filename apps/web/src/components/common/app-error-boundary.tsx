import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppErrorScreen } from './app-error-screen';
import { APP_ERROR_TEXT, STORAGE_KEYS } from '@/constants/app-config';

const RELOADED_FOR_UPDATE_KEY = STORAGE_KEYS.RELOADED_FOR_UPDATE;
const AUTO_RELOAD_GAP_MS = 60_000;

/** A page file from an older release that the server no longer has. */
function isMissingPageFile(error: Error): boolean {
  return /dynamically imported module|Importing a module script failed|Loading chunk/i.test(
    error.message
  );
}

interface AppErrorBoundaryProps {
  children: ReactNode;
  /** App level fills the window and offers Reload; layout level keeps the menu usable. */
  fullScreen?: boolean;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

/**
 * Shows a message instead of a blank page when a page fails to draw.
 *
 * A missing page file after a new release reloads the page by itself (at most once a
 * minute); if that does not help, a Reload button is offered. Any other error offers Try again (layout level, the
 * menu stays usable) or Reload (app level). The technical details go to the console only.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  /** At most one automatic reload a minute, so a file that is still missing cannot loop. */
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AppErrorBoundary]', error, info.componentStack);
    const lastReload = Number(sessionStorage.getItem(RELOADED_FOR_UPDATE_KEY) ?? 0);
    if (isMissingPageFile(error) && Date.now() - lastReload > AUTO_RELOAD_GAP_MS) {
      sessionStorage.setItem(RELOADED_FOR_UPDATE_KEY, String(Date.now()));
      window.location.reload();
    }
  }

  private readonly reload = () => window.location.reload();

  private readonly reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    const { children, fullScreen = true } = this.props;
    if (!error) {
      return children;
    }
    if (isMissingPageFile(error)) {
      return (
        <AppErrorScreen
          title={APP_ERROR_TEXT.updateTitle}
          message={APP_ERROR_TEXT.updateMessage}
          actionLabel={APP_ERROR_TEXT.reload}
          onAction={this.reload}
          fullScreen={fullScreen}
        />
      );
    }
    return (
      <AppErrorScreen
        title={APP_ERROR_TEXT.pageErrorTitle}
        message={APP_ERROR_TEXT.pageErrorMessage}
        actionLabel={fullScreen ? APP_ERROR_TEXT.reload : APP_ERROR_TEXT.retry}
        onAction={fullScreen ? this.reload : this.reset}
        fullScreen={fullScreen}
      />
    );
  }
}
