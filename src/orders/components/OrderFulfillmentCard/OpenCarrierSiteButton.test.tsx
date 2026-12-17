import { type CarrierSite } from "@dashboard/orders/carrierSite";
import Wrapper from "@test/wrapper";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { OpenCarrierSiteButton } from "./OpenCarrierSiteButton";

const mockNotify = jest.fn();

// The global react-intl mock does not fill in placeholders, and the wording is under test.
jest.mock("react-intl", () => jest.requireActual("../../../../node_modules/react-intl"));

jest.mock("@dashboard/hooks/useNotifier", () => ({
  useNotifier: () => mockNotify,
}));

const DROPP: CarrierSite = {
  id: "dropp",
  name: "Dropp",
  url: "https://umsjon.dropp.is/sendingar",
};

const POSTURINN: CarrierSite = {
  id: "posturinn",
  name: "Pósturinn",
  url: "https://fyrirtaeki.posturinn.is/shipments",
};

const TRACKING_NUMBER = "RR123456789IS";
const BUTTON_TEST_ID = "open-carrier-site-button";

interface SiteCase {
  carrier: string;
  site: CarrierSite;
  label: string;
  successText: string;
  failureText: string;
}

const siteCases: SiteCase[] = [
  {
    carrier: "Dropp",
    site: DROPP,
    label: "Open in Dropp",
    successText: "Tracking number RR123456789IS copied. Paste it into the search in Dropp.",
    failureText:
      "Could not copy. Tracking number: RR123456789IS. Type it into the search in Dropp.",
  },
  {
    carrier: "Pósturinn",
    site: POSTURINN,
    label: "Open in Pósturinn",
    successText: "Tracking number RR123456789IS copied. Paste it into the search in Pósturinn.",
    failureText:
      "Could not copy. Tracking number: RR123456789IS. Type it into the search in Pósturinn.",
  },
];

describe("D2 — The button does its job", () => {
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

  it.each(siteCases)(
    "is a link to $carrier in a new tab, named and titled after it",
    ({ site, label }) => {
      // Arrange & Act
      render(<OpenCarrierSiteButton site={site} trackingNumber={TRACKING_NUMBER} />, {
        wrapper: Wrapper,
      });

      // Assert
      const link = screen.getByRole("link", { name: label });

      expect(link).toBe(screen.getByTestId(BUTTON_TEST_ID));
      expect(link).toHaveAttribute("title", label);
      expect(link).toHaveAttribute("href", site.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")?.split(/\s+/)).toEqual(
        expect.arrayContaining(["noopener", "noreferrer"]),
      );
    },
  );

  it("copies exactly the tracking number during the click and lets the link open", async () => {
    // Arrange
    render(<OpenCarrierSiteButton site={DROPP} trackingNumber={TRACKING_NUMBER} />, {
      wrapper: Wrapper,
    });

    // Act
    const defaultActionAllowed = fireEvent.click(screen.getByTestId(BUTTON_TEST_ID));

    // Assert - nothing has been awaited since the click
    expect(mockWriteText).toHaveBeenCalledTimes(1);
    expect(mockWriteText).toHaveBeenCalledWith(TRACKING_NUMBER);
    expect(defaultActionAllowed).toBe(true);

    await waitFor(() => expect(mockNotify).toHaveBeenCalled());
  });

  it.each(siteCases)(
    "shows one success notification naming $carrier when the copy succeeds",
    async ({ site, successText }) => {
      // Arrange
      render(<OpenCarrierSiteButton site={site} trackingNumber={TRACKING_NUMBER} />, {
        wrapper: Wrapper,
      });

      // Act
      fireEvent.click(screen.getByTestId(BUTTON_TEST_ID));

      // Assert
      await waitFor(() => expect(mockNotify).toHaveBeenCalled());
      expect(mockNotify).toHaveBeenCalledTimes(1);
      expect(mockNotify).toHaveBeenCalledWith(
        expect.objectContaining({ status: "success", autohide: 10000, text: successText }),
      );
    },
  );

  it.each(siteCases)(
    "still opens $carrier and shows one lasting warning when the copy fails",
    async ({ site, failureText }) => {
      // Arrange
      mockWriteText.mockRejectedValue(new Error("Clipboard permission denied"));
      render(<OpenCarrierSiteButton site={site} trackingNumber={TRACKING_NUMBER} />, {
        wrapper: Wrapper,
      });

      // Act
      const defaultActionAllowed = fireEvent.click(screen.getByTestId(BUTTON_TEST_ID));

      // Assert
      expect(defaultActionAllowed).toBe(true);
      await waitFor(() => expect(mockNotify).toHaveBeenCalled());
      expect(mockNotify).toHaveBeenCalledTimes(1);
      expect(mockNotify).toHaveBeenCalledWith(
        expect.objectContaining({ status: "warning", autohide: Infinity, text: failureText }),
      );
    },
  );

  it("does not throw and shows the same warning when the browser offers no clipboard", async () => {
    // Arrange
    // Errors thrown in a React event handler reach the window, not the caller of fireEvent.
    const onWindowError = jest.fn();

    Object.assign(navigator, { clipboard: undefined });
    render(<OpenCarrierSiteButton site={DROPP} trackingNumber={TRACKING_NUMBER} />, {
      wrapper: Wrapper,
    });
    window.addEventListener("error", onWindowError);

    try {
      // Act
      const defaultActionAllowed = fireEvent.click(screen.getByTestId(BUTTON_TEST_ID));

      // Assert
      expect(defaultActionAllowed).toBe(true);
      await waitFor(() => expect(mockNotify).toHaveBeenCalled());
      expect(onWindowError).not.toHaveBeenCalled();
      expect(mockNotify).toHaveBeenCalledTimes(1);
      expect(mockNotify).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "warning",
          autohide: Infinity,
          text: "Could not copy. Tracking number: RR123456789IS. Type it into the search in Dropp.",
        }),
      );
    } finally {
      window.removeEventListener("error", onWindowError);
    }
  });
});
