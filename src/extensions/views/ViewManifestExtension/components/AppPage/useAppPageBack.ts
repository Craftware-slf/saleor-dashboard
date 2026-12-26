import { type MouseEvent, useRef } from "react";
import useRouter from "use-react-router";

const opensElsewhere = (event: MouseEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Click handler for the back arrow above an app: goes back one step, like the browser's own Back.
 *
 * An app can add steps of its own (e.g. an open record) from inside its iframe. They are part of the
 * same browser history, so going back closes the record before it leaves the app.
 *
 * When there is no earlier page (the app was opened from a direct link) the click is left alone and
 * the arrow follows its link.
 */
export const useAppPageBack = (): ((event: MouseEvent) => void) => {
  const { history, location } = useRouter();
  const lengthAtOpen = useRef(window.history.length);

  return (event: MouseEvent): void => {
    // The router gives every page a key, except the first one loaded from a direct link.
    const cameFromDashboard = location.key !== undefined;
    // Steps an app adds are invisible to the router, but they do lengthen the history.
    const appAddedSteps = window.history.length > lengthAtOpen.current;

    if (opensElsewhere(event) || (!cameFromDashboard && !appAddedSteps)) {
      return;
    }

    event.preventDefault();
    history.goBack();
  };
};

/** Router state set when an app's settings are opened from the app itself. */
export const openedFromAppState = { openedFromApp: true };

/**
 * Click handler for the back arrow above an app's settings.
 *
 * Settings opened from the app go back to it instead of adding the app to the history again:
 * otherwise the app's own arrow would lead back here, and the two would loop.
 */
export const useAppSettingsBack = (isAppActive: boolean): ((event: MouseEvent) => void) => {
  const { history, location } = useRouter<
    object,
    object,
    { openedFromApp?: boolean } | undefined
  >();

  return (event: MouseEvent): void => {
    // A deactivated app has no page to go back to, so the arrow follows its link to Installed.
    if (opensElsewhere(event) || !isAppActive || !location.state?.openedFromApp) {
      return;
    }

    event.preventDefault();
    history.goBack();
  };
};
