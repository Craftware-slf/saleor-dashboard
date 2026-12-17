export type CarrierSiteId = "dropp" | "posturinn";

export interface CarrierSite {
  id: CarrierSiteId;
  name: string;
  url: string;
}

export interface OrderCarrierFields {
  metadata?: ReadonlyArray<{ key: string; value: string }> | null;
  shippingMethodName?: string | null;
  deliveryMethod?: { __typename: string } | null;
}

export const getOrderCarrierSite = (
  _order: OrderCarrierFields | null | undefined,
): CarrierSite | null => {
  throw new Error("NOT_IMPLEMENTED (FEAT-302): getOrderCarrierSite");
};

export const copyTextToClipboard = (_text: string): Promise<boolean> => {
  throw new Error("NOT_IMPLEMENTED (FEAT-302): copyTextToClipboard");
};
