import { useNotifier } from "@dashboard/hooks/useNotifier";
import { DEFAULT_ICON_SIZE } from "@dashboard/icons/utils";
import { type CarrierSite, copyTextToClipboard } from "@dashboard/orders/carrierSite";
import { Button } from "@saleor/macaw-ui-next";
import { ExternalLink } from "lucide-react";
import { useIntl } from "react-intl";

import { actionButtonsMessages } from "./messages";
import styles from "./OpenCarrierSiteButton.module.css";

// The new tab takes focus, so the toast has to outlast the default 3 s for staff to see it.
export const CARRIER_SITE_COPIED_TOAST_MS = 10_000;

interface OpenCarrierSiteButtonProps {
  site: CarrierSite;
  trackingNumber: string;
}

/**
 * Craftware: link to the carrier's shipments page that also copies the tracking number,
 * ready to paste into the carrier's search. The label is hidden on narrow windows.
 */
export const OpenCarrierSiteButton = ({
  site,
  trackingNumber,
}: OpenCarrierSiteButtonProps): JSX.Element => {
  const intl = useIntl();
  const notify = useNotifier();
  const label = intl.formatMessage(actionButtonsMessages.openCarrierSite, { carrier: site.name });

  // Not awaited and no preventDefault: the link itself opens the tab, whether or not the copy works.
  const handleClick = (): void => {
    copyTextToClipboard(trackingNumber).then(copied => {
      const values = { trackingNumber, carrier: site.name };

      if (copied) {
        notify({
          status: "success",
          autohide: CARRIER_SITE_COPIED_TOAST_MS,
          text: intl.formatMessage(actionButtonsMessages.trackingNumberCopied, values),
        });

        return;
      }

      notify({
        status: "warning",
        autohide: Infinity,
        text: intl.formatMessage(actionButtonsMessages.trackingNumberCopyFailed, values),
      });
    });
  };

  return (
    <Button
      as="a"
      variant="secondary"
      className={styles.button}
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={label}
      data-test-id="open-carrier-site-button"
      onClick={handleClick}
    >
      <ExternalLink size={DEFAULT_ICON_SIZE} />
      <span className={styles.label}>{label}</span>
    </Button>
  );
};
