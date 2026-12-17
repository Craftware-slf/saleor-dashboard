import { defineMessages } from "react-intl";

export const actionButtonsMessages = defineMessages({
  refund: {
    id: "K//bUK",
    defaultMessage: "Refund",
    description: "refund button",
  },
  editTracking: {
    id: "dTkmON",
    defaultMessage: "Edit tracking",
    description: "edit tracking button",
  },
  addTracking: {
    id: "bS7A8u",
    defaultMessage: "Add tracking",
    description: "add tracking button",
  },
  printLabel: {
    id: "hrga6y",
    defaultMessage: "Print Label",
    description: "print shipping label button",
  },
  openCarrierSite: {
    defaultMessage: "Open in {carrier}",
    id: "HLG39Y",
    description: "button that copies the tracking number and opens the carrier's website",
  },
  trackingNumberCopied: {
    defaultMessage:
      "Tracking number {trackingNumber} copied. Paste it into the search in {carrier}.",
    id: "zfekLi",
    description: "notification after opening the carrier's website",
  },
  trackingNumberCopyFailed: {
    defaultMessage:
      "Could not copy. Tracking number: {trackingNumber}. Type it into the search in {carrier}.",
    id: "GN0g6I",
    description: "notification after opening the carrier's website when copying failed",
  },
});
