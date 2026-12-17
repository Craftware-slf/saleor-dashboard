import { FulfillmentStatus } from "@dashboard/graphql";
import { type CarrierSite } from "@dashboard/orders/carrierSite";
import Wrapper from "@test/wrapper";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type ComponentProps } from "react";

import { ActionButtons } from "./ActionButtons";

const mockNotify = jest.fn();

// The global react-intl mock does not fill in placeholders, and accessible names are under test.
jest.mock("react-intl", () => jest.requireActual("../../../../node_modules/react-intl"));

jest.mock("@dashboard/hooks/useNotifier", () => ({
  useNotifier: () => mockNotify,
}));

jest.mock("@dashboard/hooks/useNavigator", () => ({
  __esModule: true,
  default: () => jest.fn(),
}));

type ActionButtonsProps = ComponentProps<typeof ActionButtons>;

const DROPP: CarrierSite = {
  id: "dropp",
  name: "Dropp",
  url: "https://umsjon.dropp.is/sendingar",
};

const CARRIER_BUTTON = "open-carrier-site-button";
const EDIT_TRACKING_BUTTON = "edit-tracking-button";
const ADD_TRACKING_BUTTON = "add-tracking-button";
const PRINT_LABEL_BUTTON = "print-label-button";

const createProps = (overrides: Partial<ActionButtonsProps> = {}): ActionButtonsProps => ({
  orderId: "order-1",
  status: FulfillmentStatus.FULFILLED,
  trackingNumber: "RR123456789IS",
  orderIsPaid: true,
  fulfillmentAllowUnpaid: true,
  hasTransactions: false,
  onTrackingCodeAdd: jest.fn(),
  onApprove: jest.fn(),
  carrierSite: DROPP,
  ...overrides,
});

describe("D3 — Shown only where it should be", () => {
  const originalClipboard = navigator.clipboard;
  let mockWriteText: jest.Mock;

  beforeEach(() => {
    mockNotify.mockReset();
    mockWriteText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText: mockWriteText } });
  });

  afterEach(() => {
    Object.assign(navigator, { clipboard: originalClipboard });
  });

  it("shows the carrier link alongside Edit tracking on a fulfilled shipment", () => {
    // Arrange & Act
    render(<ActionButtons {...createProps()} />, { wrapper: Wrapper });

    // Assert
    const carrierLink = screen.getByRole("link", { name: "Open in Dropp" });

    expect(carrierLink).toBe(screen.getByTestId(CARRIER_BUTTON));
    expect(carrierLink).toHaveAttribute("href", DROPP.url);
    expect(screen.getByTestId(EDIT_TRACKING_BUTTON)).toBeInTheDocument();
  });

  it("keeps Edit tracking and Print Label working next to the carrier button", () => {
    // Arrange
    const onTrackingCodeAdd = jest.fn();
    const onPrintLabel = jest.fn();

    render(
      <ActionButtons {...createProps({ hasLabel: true, onPrintLabel, onTrackingCodeAdd })} />,
      { wrapper: Wrapper },
    );
    expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

    // Act
    fireEvent.click(screen.getByTestId(EDIT_TRACKING_BUTTON));

    // Assert
    expect(onTrackingCodeAdd).toHaveBeenCalledTimes(1);
    expect(onPrintLabel).not.toHaveBeenCalled();

    // Act
    fireEvent.click(screen.getByTestId(PRINT_LABEL_BUTTON));

    // Assert
    expect(onPrintLabel).toHaveBeenCalledTimes(1);
    expect(onTrackingCodeAdd).toHaveBeenCalledTimes(1);
  });

  it("places the carrier button after Print Label", () => {
    // Arrange & Act
    render(<ActionButtons {...createProps({ hasLabel: true, onPrintLabel: jest.fn() })} />, {
      wrapper: Wrapper,
    });

    // Assert
    const printLabel = screen.getByTestId(PRINT_LABEL_BUTTON);
    const carrierButton = screen.getByTestId(CARRIER_BUTTON);

    expect(printLabel.compareDocumentPosition(carrierButton)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it.each([
    { title: "undefined", trackingNumber: undefined },
    { title: "empty", trackingNumber: "" },
  ])(
    "swaps the carrier button for Add tracking when the tracking number is $title",
    ({ trackingNumber }) => {
      // Arrange
      const { rerender } = render(<ActionButtons {...createProps()} />, { wrapper: Wrapper });

      expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

      // Act
      rerender(<ActionButtons {...createProps({ trackingNumber })} />);

      // Assert
      expect(screen.queryByTestId(CARRIER_BUTTON)).not.toBeInTheDocument();
      expect(screen.getByTestId(ADD_TRACKING_BUTTON)).toBeInTheDocument();
    },
  );

  it("hides the carrier button when the tracking number is only spaces", () => {
    // Arrange
    const { rerender } = render(<ActionButtons {...createProps()} />, { wrapper: Wrapper });

    expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

    // Act
    rerender(<ActionButtons {...createProps({ trackingNumber: "   " })} />);

    // Assert
    expect(screen.queryByTestId(CARRIER_BUTTON)).not.toBeInTheDocument();
  });

  it.each([
    { title: "null", carrierSite: null },
    { title: "not given", carrierSite: undefined },
  ])("hides the carrier button when carrierSite is $title", ({ carrierSite }) => {
    // Arrange
    const { rerender } = render(<ActionButtons {...createProps()} />, { wrapper: Wrapper });

    expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

    // Act
    rerender(<ActionButtons {...createProps({ carrierSite })} />);

    // Assert
    expect(screen.queryByTestId(CARRIER_BUTTON)).not.toBeInTheDocument();
    expect(screen.getByTestId(EDIT_TRACKING_BUTTON)).toBeInTheDocument();
  });

  it("hides the carrier button while the fulfillment waits for approval", () => {
    // Arrange
    const { rerender } = render(<ActionButtons {...createProps()} />, { wrapper: Wrapper });

    expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

    // Act
    rerender(
      <ActionButtons {...createProps({ status: FulfillmentStatus.WAITING_FOR_APPROVAL })} />,
    );

    // Assert
    expect(screen.queryByTestId(CARRIER_BUTTON)).not.toBeInTheDocument();
  });

  it("shows the carrier button on a returned shipment only when there are transactions", () => {
    // Arrange
    const { rerender } = render(
      <ActionButtons
        {...createProps({ status: FulfillmentStatus.RETURNED, hasTransactions: true })}
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

    // Act
    rerender(
      <ActionButtons
        {...createProps({ status: FulfillmentStatus.RETURNED, hasTransactions: false })}
      />,
    );

    // Assert
    expect(screen.queryByTestId(CARRIER_BUTTON)).not.toBeInTheDocument();
  });

  it.each([{ status: FulfillmentStatus.REFUNDED }, { status: FulfillmentStatus.CANCELED }])(
    "renders nothing when the status is $status",
    ({ status }) => {
      // Arrange
      const { rerender } = render(
        <div data-test-id="host">
          <ActionButtons {...createProps()} />
        </div>,
        { wrapper: Wrapper },
      );

      expect(screen.getByTestId(CARRIER_BUTTON)).toBeInTheDocument();

      // Act
      rerender(
        <div data-test-id="host">
          <ActionButtons {...createProps({ status })} />
        </div>,
      );

      // Assert
      expect(screen.getByTestId("host")).toBeEmptyDOMElement();
    },
  );

  it("copies the number of the shipment whose button was clicked", async () => {
    // Arrange
    render(
      <>
        <ActionButtons {...createProps({ trackingNumber: "FIRST-111" })} />
        <ActionButtons {...createProps({ trackingNumber: "SECOND-222" })} />
      </>,
      { wrapper: Wrapper },
    );

    const carrierButtons = screen.getAllByTestId(CARRIER_BUTTON);

    expect(carrierButtons).toHaveLength(2);

    // Act
    fireEvent.click(carrierButtons[1]);

    // Assert
    expect(mockWriteText).toHaveBeenCalledTimes(1);
    expect(mockWriteText).toHaveBeenCalledWith("SECOND-222");
    await waitFor(() => expect(mockNotify).toHaveBeenCalled());
  });

  it("copies a tracking number without its surrounding spaces", async () => {
    // Arrange
    render(<ActionButtons {...createProps({ trackingNumber: "  RR123456789IS " })} />, {
      wrapper: Wrapper,
    });

    // Act
    fireEvent.click(screen.getByTestId(CARRIER_BUTTON));

    // Assert
    expect(mockWriteText).toHaveBeenCalledTimes(1);
    expect(mockWriteText).toHaveBeenCalledWith("RR123456789IS");
    await waitFor(() => expect(mockNotify).toHaveBeenCalled());
  });
});
