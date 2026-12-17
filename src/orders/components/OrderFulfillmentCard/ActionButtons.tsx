// @ts-strict-ignore
import { FulfillmentStatus } from "@dashboard/graphql";
import useNavigator from "@dashboard/hooks/useNavigator";
import { DEFAULT_ICON_SIZE } from "@dashboard/icons/utils";
import { buttonMessages, commonMessages } from "@dashboard/intl";
import { type CarrierSite } from "@dashboard/orders/carrierSite";
import { orderPaymentRefundUrl } from "@dashboard/orders/urls";
import { Box, Button, Text } from "@saleor/macaw-ui-next";
import { CheckIcon, PrinterIcon, TruckIcon } from "lucide-react";
import { FormattedMessage } from "react-intl";

import { RefundedIcon } from "../../../icons/RefundedIcon";
import { actionButtonsMessages } from "./messages";
import { OpenCarrierSiteButton } from "./OpenCarrierSiteButton";

interface ActionButtonsProps {
  orderId: string;
  status: FulfillmentStatus;
  trackingNumber?: string;
  orderIsPaid?: boolean;
  fulfillmentAllowUnpaid: boolean;
  hasTransactions: boolean;
  onTrackingCodeAdd: () => any;
  onApprove: () => any;
  // Craftware: print the carrier shipping label (sits next to Edit tracking).
  hasLabel?: boolean;
  onPrintLabel?: () => any;
  // Craftware: the carrier's shipments page for this order, if it has one.
  carrierSite?: CarrierSite | null;
}

const statusesToShow = [
  FulfillmentStatus.FULFILLED,
  FulfillmentStatus.RETURNED,
  FulfillmentStatus.WAITING_FOR_APPROVAL,
];

export const ActionButtons = ({
  orderId,
  status,
  trackingNumber,
  orderIsPaid,
  fulfillmentAllowUnpaid,
  hasTransactions,
  onTrackingCodeAdd,
  onApprove,
  hasLabel,
  onPrintLabel,
  carrierSite,
}: ActionButtonsProps) => {
  const navigate = useNavigator();
  const hasTrackingNumber = !!trackingNumber;
  const trimmedTrackingNumber = trackingNumber?.trim();
  const printLabelButton =
    hasLabel && onPrintLabel ? (
      <Button data-test-id="print-label-button" variant="secondary" onClick={onPrintLabel}>
        <PrinterIcon size={DEFAULT_ICON_SIZE} />
        <FormattedMessage {...actionButtonsMessages.printLabel} />
      </Button>
    ) : null;

  const handleRefundClick = () => {
    navigate(orderPaymentRefundUrl(orderId));
  };

  if (!statusesToShow.includes(status)) {
    return null;
  }

  if (status === FulfillmentStatus.WAITING_FOR_APPROVAL) {
    const cannotFulfill = !orderIsPaid && !fulfillmentAllowUnpaid;

    return (
      <Box>
        <Button variant="primary" onClick={onApprove} disabled={cannotFulfill}>
          <CheckIcon size={DEFAULT_ICON_SIZE} />
          <FormattedMessage {...buttonMessages.approve} />
        </Button>
        {cannotFulfill && (
          <Text color="critical1" size={2} fontWeight="light">
            <FormattedMessage {...commonMessages.cannotFullfillUnpaidOrder} />
          </Text>
        )}
      </Box>
    );
  }

  if (status === FulfillmentStatus.RETURNED && !hasTransactions) {
    return (
      <Box>
        <Button onClick={handleRefundClick} variant="primary">
          <RefundedIcon size={DEFAULT_ICON_SIZE} />
          <FormattedMessage {...actionButtonsMessages.refund} />
        </Button>
      </Box>
    );
  }

  return (
    <Box display="flex" alignItems="center" gap={3}>
      {hasTrackingNumber ? (
        <Button data-test-id="edit-tracking-button" variant="primary" onClick={onTrackingCodeAdd}>
          <TruckIcon size={DEFAULT_ICON_SIZE} />
          <FormattedMessage {...actionButtonsMessages.editTracking} />
        </Button>
      ) : (
        <Button variant="primary" onClick={onTrackingCodeAdd} data-test-id="add-tracking-button">
          <TruckIcon size={DEFAULT_ICON_SIZE} />
          <FormattedMessage {...actionButtonsMessages.addTracking} />
        </Button>
      )}
      {printLabelButton}
      {carrierSite && trimmedTrackingNumber && (
        <OpenCarrierSiteButton site={carrierSite} trackingNumber={trimmedTrackingNumber} />
      )}
    </Box>
  );
};
