// @ts-strict-ignore
import { type FetchResult } from "@apollo/client";
import { TopNav } from "@dashboard/components/AppLayout/TopNav";
import { CardSpacer } from "@dashboard/components/CardSpacer";
import { type ConfirmButtonTransitionState } from "@dashboard/components/ConfirmButton";
import { useDevModeContext } from "@dashboard/components/DevModePanel/hooks";
import Form from "@dashboard/components/Form";
import { DetailPageLayout } from "@dashboard/components/Layouts";
import { type MetadataIdSchema } from "@dashboard/components/Metadata";
import { Savebar } from "@dashboard/components/Savebar";
import { getSaleorAppBcUrl } from "@dashboard/config";
import { AppWidgets } from "@dashboard/extensions/components/AppWidgets/AppWidgets";
import { extensionMountPoints } from "@dashboard/extensions/extensionMountPoints";
import { getExtensionsItemsForOrderDetails } from "@dashboard/extensions/getExtensionsItems";
import { useExtensions } from "@dashboard/extensions/hooks/useExtensions";
import {
  type OrderDetailsFragment,
  type OrderDetailsQuery,
  type OrderErrorFragment,
  type OrderNoteUpdateMutation,
  OrderStatus,
  type TransactionActionEnum,
} from "@dashboard/graphql";
import { useBackLinkWithState } from "@dashboard/hooks/useBackLinkWithState";
import { type SubmitPromise } from "@dashboard/hooks/useForm";
import useNavigator from "@dashboard/hooks/useNavigator";
import { useNotifier } from "@dashboard/hooks/useNotifier";
import { storage } from "@dashboard/legacy-sdk/core/storage";
import { getOrderCarrierSite } from "@dashboard/orders/carrierSite";
import { defaultGraphiQLQuery } from "@dashboard/orders/queries";
import { rippleOrderMetadata } from "@dashboard/orders/ripples/orderMetadata";
import { orderShouldUseTransactions } from "@dashboard/orders/types";
import { orderListUrl } from "@dashboard/orders/urls";
import { OrderDiscountContext } from "@dashboard/products/components/OrderDiscountProviders/OrderDiscountProvider";
import { Divider } from "@saleor/macaw-ui-next";
import { useContext, useState } from "react";
import { useIntl } from "react-intl";

import { getMutationErrors, maybe } from "../../../misc";
import OrderCustomer from "../OrderCustomer";
import OrderCustomerNote from "../OrderCustomerNote";
import OrderDraftDetails from "../OrderDraftDetails/OrderDraftDetails";
import { type FormData as OrderDraftDetailsProductsFormData } from "../OrderDraftDetailsProducts/OrderDraftDetailsProducts";
import { OrderFulfillmentCard } from "../OrderFulfillmentCard/OrderFulfillmentCard";
import { type FormData as HistoryFormData, OrderHistory } from "../OrderHistory";
import OrderInvoiceList from "../OrderInvoiceList";
import { LinePriceWaterfallModal } from "../OrderLinePriceBreakdown/components/LinePriceWaterfallModal";
import { useOrderLinePriceWaterfall } from "../OrderLinePriceBreakdown/hooks/useOrderLinePriceWaterfall";
import { OrderSummary } from "../OrderSummary/OrderSummary";
import { OrderTransactionsSection } from "../OrderTransactionsSection/OrderTransactionsSection";
import { OrderUnfulfilledProductsCard } from "../OrderUnfulfilledProductsCard/OrderUnfulfilledProductsCard";
import { messages } from "./messages";
import Title from "./Title";
import {
  createOrderMetadataIdSchema,
  filteredConditionalItems,
  hasAnyItemsReplaceable,
} from "./utils";

interface OrderDetailsPageProps {
  order: OrderDetailsFragment | OrderDetailsFragment;
  shop: OrderDetailsQuery["shop"];
  shippingMethods?: Array<{
    id: string;
    name: string;
  }>;
  loading: boolean;
  saveButtonBarState: ConfirmButtonTransitionState;
  errors: OrderErrorFragment[];
  onOrderLineAdd?: () => void;
  onOrderLineChange?: (id: string, data: OrderDraftDetailsProductsFormData) => void;
  onOrderLineRemove?: (id: string) => void;
  onShippingMethodEdit?: () => void;
  onBillingAddressEdit: () => any;
  onFulfillmentApprove: (id: string) => any;
  onFulfillmentCancel: (id: string) => any;
  onOrderLineShowMetadata: (id: string) => void;
  onOrderShowMetadata: () => void;
  onFulfillmentShowMetadata: (id: string) => void;
  onFulfillmentTrackingNumberUpdate: (id: string) => any;
  onOrderFulfill: () => any;
  onProductClick?: (id: string) => any;
  onPaymentCapture: () => any;
  onMarkAsPaid: () => any;
  onPaymentRefund: () => any;
  onPaymentVoid: () => any;
  onShippingAddressEdit: () => any;
  onOrderCancel: () => any;
  onNoteAdd: (data: HistoryFormData) => any;
  onNoteUpdate: (id: string, message: string) => Promise<FetchResult<OrderNoteUpdateMutation>>;
  onNoteUpdateLoading: boolean;
  onProfileView: () => any;
  onOrderReturn: () => any;
  onInvoiceClick: (invoiceId: string) => any;
  onInvoiceGenerate: () => any;
  onInvoiceSend: (invoiceId: string) => any;
  onTransactionAction: (transactionId: string, actionType: TransactionActionEnum) => any;
  onAddManualTransaction: () => any;
  onRefundAdd: () => void;
  onSubmit: (data: MetadataIdSchema) => SubmitPromise;
}

const OrderDetailsPage = (props: OrderDetailsPageProps) => {
  const {
    loading,
    order,
    shop,
    saveButtonBarState,
    errors,
    onBillingAddressEdit,
    onFulfillmentApprove,
    onFulfillmentCancel,
    onFulfillmentTrackingNumberUpdate,
    onNoteAdd,
    onNoteUpdate,
    onNoteUpdateLoading,
    onOrderCancel,
    onOrderFulfill,
    onPaymentCapture,
    onPaymentRefund,
    onPaymentVoid,
    onShippingAddressEdit,
    onProfileView,
    onInvoiceClick,
    onInvoiceGenerate,
    onInvoiceSend,
    onOrderReturn,
    onOrderLineAdd,
    onOrderLineChange,
    onOrderLineRemove,
    onShippingMethodEdit,
    onTransactionAction,
    onAddManualTransaction,
    onOrderLineShowMetadata,
    onOrderShowMetadata,
    onFulfillmentShowMetadata,
    onMarkAsPaid,
    onRefundAdd,
    onSubmit,
  } = props;
  const navigate = useNavigator();
  const intl = useIntl();
  const notify = useNotifier();
  const orderDiscountContext = useContext(OrderDiscountContext);
  const [pricingLineId, setPricingLineId] = useState<string | null>(null);
  const pricingWaterfall = useOrderLinePriceWaterfall({ order, lineId: pricingLineId });
  const isOrderUnconfirmed = order?.status === OrderStatus.UNCONFIRMED;
  const canCancel = order?.status !== OrderStatus.CANCELED;
  const canEditAddresses = order?.status !== OrderStatus.CANCELED;
  const canFulfill = order?.status !== OrderStatus.CANCELED;
  const notAllowedToFulfillUnpaid =
    shop?.fulfillmentAutoApprove && !shop?.fulfillmentAllowUnpaid && !order?.isPaid;
  const unfulfilled = (order?.lines || []).filter(line => line.quantityToFulfill > 0);
  const handleSubmit = async (data: MetadataIdSchema) => {
    const result = await onSubmit(data);

    return getMutationErrors(result);
  };
  const initial = createOrderMetadataIdSchema(order);
  const saveLabel = isOrderUnconfirmed
    ? { confirm: intl.formatMessage(messages.confirmOrder) }
    : undefined;
  const allowSave = () => {
    if (!isOrderUnconfirmed) {
      return loading;
    } else if (!order?.lines?.length) {
      return true;
    }

    return loading;
  };
  // Craftware: "Print Dropp label" — fetch the carrier label PDF from
  // saleor-app-bc (which holds the Dropp key + verifies the staff token) and
  // print it. Only shown when the order carries a carrier reference / tracking.
  const hasDroppLabel = !!order?.metadata?.some(
    m => m.key === "carrier_reference" || m.key === "tracking_number",
  );
  // Craftware: the carrier's shipments page, opened from each fulfillment card.
  const carrierSite = getOrderCarrierSite(order);
  const handlePrintDroppLabel = async () => {
    const token = storage.getAccessToken();
    const base = getSaleorAppBcUrl().replace(/\/+$/, "");

    if (!token || !order?.id) {
      notify({ status: "error", text: "Vantar auðkenni eða pöntun." });

      return;
    }

    if (!base) {
      notify({ status: "error", text: "SALEOR_APP_BC_URL er ekki stillt." });

      return;
    }

    try {
      const res = await fetch(`${base}/api/label?orderId=${encodeURIComponent(order.id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const url = URL.createObjectURL(await res.blob());
      const iframe = document.createElement("iframe");

      iframe.style.display = "none";
      iframe.src = url;
      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
          iframe.remove();
        }, 60_000);
      };
      document.body.appendChild(iframe);
    } catch (e) {
      notify({
        status: "error",
        text: `Tókst ekki að sækja miða: ${e instanceof Error ? e.message : String(e)}`,
      });
    }
  };
  // Craftware (Örninn FEAT-198): Return/Replace is hidden — see the comment on
  // the menu item below. Typed `boolean` rather than inferred `false` so TS does
  // not narrow the guard below into dead code.
  const RETURNS_ENABLED: boolean = false;

  const selectCardMenuItems = filteredConditionalItems([
    {
      item: {
        label: intl.formatMessage(messages.cancelOrder),
        onSelect: onOrderCancel,
        color: "critical1" as const,
      },
      shouldExist: canCancel,
    },
    {
      item: {
        label: intl.formatMessage(messages.returnOrder),
        onSelect: onOrderReturn,
      },
      // Craftware (Örninn FEAT-198): hidden. Örninn issue refunds from the
      // Refunds card only — "Refund with line items" (the default) and
      // "Refund with manual amount" (goodwill / overcharge).
      //
      // This flow is not merely unused, it is unsafe here: it fires
      // orderFulfillmentReturnProducts FIRST and grants the refund second, so
      // when the grant fails the return is already committed — lines marked
      // returned, stock possibly restocked, a replacement draft order possibly
      // created — with no refund. That half-done state is unpicked by hand.
      // The grant is expected to fail: this Saleor instance requires a
      // reasonReference (refundSettings.reasonReferenceType = "Refund reason")
      // and the return flow hardcodes reason: "" and sends no reference.
      //
      // Re-enable when the returns process is designed: flip the flag below.
      shouldExist: RETURNS_ENABLED && hasAnyItemsReplaceable(order),
    },
    {
      // Craftware: print the Dropp shipping label.
      item: {
        label: intl.formatMessage(messages.printDroppLabel),
        onSelect: handlePrintDroppLabel,
      },
      shouldExist: hasDroppLabel,
    },
  ]);
  const { ORDER_DETAILS_MORE_ACTIONS, ORDER_DETAILS_WIDGETS } = useExtensions(
    extensionMountPoints.ORDER_DETAILS,
  );
  const extensionMenuItems = getExtensionsItemsForOrderDetails(
    ORDER_DETAILS_MORE_ACTIONS,
    order?.id,
  );
  const context = useDevModeContext();
  const openPlaygroundURL = () => {
    context.setDevModeContent(defaultGraphiQLQuery);
    context.setVariables(`{ "id": "${order?.id}" }`);
    context.setDevModeVisibility(true);
  };

  const backLinkUrl = useBackLinkWithState({
    path: orderListUrl(),
  });

  return (
    <Form confirmLeave initial={initial} onSubmit={handleSubmit} mergeData={false}>
      {({ submit }) => {
        return (
          <DetailPageLayout>
            <TopNav href={backLinkUrl} title={<Title order={order} />} actionsGap={3}>
              <TopNav.MetadataButton
                onClick={onOrderShowMetadata}
                data-test-id="show-order-metadata"
                title={intl.formatMessage(messages.editOrderMetadata)}
                ripple={rippleOrderMetadata}
              />

              <TopNav.Menu
                dataTestId="menu"
                items={[
                  ...selectCardMenuItems,
                  ...extensionMenuItems,
                  {
                    label: intl.formatMessage(messages.openGraphiQL),
                    onSelect: openPlaygroundURL,
                    testId: "graphiql-redirect",
                  },
                ]}
              />
            </TopNav>

            <DetailPageLayout.Content data-test-id="order-fulfillment">
              {!isOrderUnconfirmed ? (
                <OrderUnfulfilledProductsCard
                  showFulfillmentAction={canFulfill}
                  notAllowedToFulfillUnpaid={notAllowedToFulfillUnpaid}
                  lines={unfulfilled}
                  onFulfill={onOrderFulfill}
                  loading={loading}
                  onOrderLineShowMetadata={onOrderLineShowMetadata}
                  onShowLinePriceBreakdown={setPricingLineId}
                />
              ) : (
                <>
                  <OrderDraftDetails
                    order={order}
                    errors={errors}
                    loading={loading}
                    onOrderLineShowMetadata={onOrderLineShowMetadata}
                    onOrderLineAdd={onOrderLineAdd}
                    onOrderLineChange={onOrderLineChange}
                    onOrderLineRemove={onOrderLineRemove}
                  />
                  <CardSpacer />
                </>
              )}
              {order?.fulfillments?.map(fulfillment => (
                <OrderFulfillmentCard
                  dataTestId="fulfilled-order-section"
                  key={fulfillment.id}
                  fulfillment={fulfillment}
                  fulfillmentAllowUnpaid={shop?.fulfillmentAllowUnpaid}
                  order={order}
                  onOrderLineShowMetadata={onOrderLineShowMetadata}
                  onShowLinePriceBreakdown={setPricingLineId}
                  onFulfillmentShowMetadata={() => onFulfillmentShowMetadata(fulfillment.id)}
                  onOrderFulfillmentCancel={() => onFulfillmentCancel(fulfillment.id)}
                  onTrackingCodeAdd={() => onFulfillmentTrackingNumberUpdate(fulfillment.id)}
                  onOrderFulfillmentApprove={() => onFulfillmentApprove(fulfillment.id)}
                  hasLabel={hasDroppLabel}
                  onPrintLabel={handlePrintDroppLabel}
                  carrierSite={carrierSite}
                />
              ))}

              {order && !isOrderUnconfirmed && (
                <>
                  <OrderSummary
                    order={order}
                    onMarkAsPaid={onMarkAsPaid}
                    useLegacyPaymentsApi={!orderShouldUseTransactions(order)}
                    onLegacyPaymentsApiCapture={onPaymentCapture}
                    onLegacyPaymentsApiRefund={onPaymentRefund}
                    onLegacyPaymentsApiVoid={onPaymentVoid}
                  />
                  <CardSpacer />

                  {orderShouldUseTransactions(order) && (
                    <>
                      <OrderTransactionsSection
                        order={order}
                        shop={shop}
                        onTransactionAction={onTransactionAction}
                        onPaymentCapture={onPaymentCapture}
                        onPaymentVoid={onPaymentVoid}
                        onAddManualTransaction={onAddManualTransaction}
                        onRefundAdd={onRefundAdd}
                      />
                      <CardSpacer />
                    </>
                  )}
                </>
              )}

              {order && isOrderUnconfirmed && orderDiscountContext && (
                <>
                  <OrderSummary
                    order={order}
                    onMarkAsPaid={onMarkAsPaid}
                    useLegacyPaymentsApi={!orderShouldUseTransactions(order)}
                    onLegacyPaymentsApiCapture={onPaymentCapture}
                    onLegacyPaymentsApiRefund={onPaymentRefund}
                    onLegacyPaymentsApiVoid={onPaymentVoid}
                    isEditable
                    onShippingMethodEdit={onShippingMethodEdit}
                    errors={errors}
                    {...orderDiscountContext}
                  />
                  <CardSpacer />

                  {orderShouldUseTransactions(order) && (
                    <OrderTransactionsSection
                      order={order}
                      shop={shop}
                      onTransactionAction={onTransactionAction}
                      onPaymentCapture={onPaymentCapture}
                      onPaymentVoid={onPaymentVoid}
                      onAddManualTransaction={onAddManualTransaction}
                      onRefundAdd={onRefundAdd}
                    />
                  )}
                </>
              )}

              <OrderHistory
                history={order?.events}
                onNoteUpdateLoading={onNoteUpdateLoading}
                orderCurrency={order?.total?.gross.currency}
                onNoteAdd={onNoteAdd}
                onNoteUpdate={onNoteUpdate}
              />
            </DetailPageLayout.Content>
            <DetailPageLayout.RightSidebar>
              <OrderCustomer
                canEditAddresses={canEditAddresses}
                canEditCustomer={false}
                order={order}
                errors={errors}
                onBillingAddressEdit={onBillingAddressEdit}
                onShippingAddressEdit={onShippingAddressEdit}
                onProfileView={onProfileView}
              />
              <CardSpacer />
              <Divider />
              {!isOrderUnconfirmed && (
                <>
                  <OrderInvoiceList
                    invoices={order?.invoices}
                    onInvoiceClick={onInvoiceClick}
                    onInvoiceGenerate={onInvoiceGenerate}
                    onInvoiceSend={onInvoiceSend}
                  />
                  <CardSpacer />
                  <Divider />
                </>
              )}
              <OrderCustomerNote note={maybe(() => order.customerNote)} />
              {ORDER_DETAILS_WIDGETS.length > 0 && order?.id && (
                <>
                  <CardSpacer />
                  <Divider />
                  <AppWidgets extensions={ORDER_DETAILS_WIDGETS} params={{ orderId: order.id }} />
                </>
              )}
            </DetailPageLayout.RightSidebar>
            <Savebar>
              <Savebar.Spacer />
              <Savebar.CancelButton onClick={() => navigate(orderListUrl())} />
              <Savebar.ConfirmButton
                transitionState={saveButtonBarState}
                onClick={submit}
                disabled={allowSave()}
              >
                {saveLabel?.confirm}
              </Savebar.ConfirmButton>
            </Savebar>
            {pricingWaterfall && (
              <LinePriceWaterfallModal
                waterfall={pricingWaterfall}
                onClose={() => setPricingLineId(null)}
              />
            )}
          </DetailPageLayout>
        );
      }}
    </Form>
  );
};

OrderDetailsPage.displayName = "OrderDetailsPage";
export default OrderDetailsPage;
