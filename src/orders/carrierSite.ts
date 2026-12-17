// Craftware: which carrier an order shipped with, and its shipments page (Örninn FEAT-302).

export type CarrierSiteId = "dropp" | "posturinn";

export interface CarrierSite {
  id: CarrierSiteId;
  name: string;
  url: string;
}

/** Each carrier's own shipments page, where staff look a tracking number up. */
export const CARRIER_SITES: Record<CarrierSiteId, CarrierSite> = {
  dropp: {
    id: "dropp",
    name: "Dropp",
    url: "https://umsjon.dropp.is/sendingar",
  },
  posturinn: {
    id: "posturinn",
    name: "Pósturinn",
    url: "https://fyrirtaeki.posturinn.is/shipments",
  },
};

export interface OrderCarrierFields {
  metadata?: ReadonlyArray<{ key: string; value: string }> | null;
  shippingMethodName?: string | null;
  deliveryMethod?: { __typename: string } | null;
}

/**
 * The carrier an order shipped with, or null when it has none (e.g. store pickup).
 * The `carrier` metadata is written from a real booking, so it wins over the method
 * name, which is only a fallback for orders without it.
 */
export const getOrderCarrierSite = (
  order: OrderCarrierFields | null | undefined,
): CarrierSite | null => {
  if (!order) {
    return null;
  }

  const carrier = order.metadata
    ?.find(({ key }) => key === "carrier")
    ?.value.trim()
    .toLowerCase();

  if (carrier === "dropp" || carrier === "posturinn") {
    return CARRIER_SITES[carrier];
  }

  if (carrier === "pickup" || order.deliveryMethod?.__typename === "Warehouse") {
    return null;
  }

  // NFC, because "ó" can also be stored as "o" plus a combining accent.
  const name = (order.shippingMethodName ?? "").normalize("NFC").trim().toLowerCase();

  if (name.startsWith("dropp")) {
    return CARRIER_SITES.dropp;
  }

  if (name.startsWith("pósturinn") || name.startsWith("posturinn")) {
    return CARRIER_SITES.posturinn;
  }

  // Everything else has no carrier site, "Sótt í verslun" (store pickup) included.
  return null;
};

/**
 * Copies `text`, resolving to whether it worked. Never throws or rejects, not even where
 * `navigator.clipboard` is undefined (plain http). `writeText` is called before this
 * returns, so the caller can open a tab in the same click.
 */
export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return false;
  }
};
