import { type MouseEvent, useRef } from "react";
import useRouter from "use-react-router";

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
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    // The router gives every page a key, except the first one loaded from a direct link.
    const cameFromDashboard = location.key !== undefined;
    // Steps an app adds are invisible to the router, but they do lengthen the history.
    const appAddedSteps = window.history.length > lengthAtOpen.current;

    if (opensElsewhere || (!cameFromDashboard && !appAddedSteps)) {
      return;
    }

    event.preventDefault();
    history.goBack();
  };
};
