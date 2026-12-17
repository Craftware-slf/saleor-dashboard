import {
  type CarrierSite,
  copyTextToClipboard,
  getOrderCarrierSite,
  type OrderCarrierFields,
} from "./carrierSite";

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

interface CarrierCase {
  title: string;
  order: OrderCarrierFields;
  expected: CarrierSite | null;
}

const carrierMetadata = (value: string): Array<{ key: string; value: string }> => [
  { key: "unrelated", value: "something else" },
  { key: "carrier", value },
];

describe("D1 — Right carrier, or none; and a copy helper that never breaks", () => {
  describe("getOrderCarrierSite", () => {
    const metadataCases: CarrierCase[] = [
      {
        title: "metadata dropp wins over the method name Pósturinn",
        order: { metadata: carrierMetadata("dropp"), shippingMethodName: "Pósturinn" },
        expected: DROPP,
      },
      {
        title: "metadata posturinn wins over the method name Frí sending",
        order: { metadata: carrierMetadata("posturinn"), shippingMethodName: "Frí sending" },
        expected: POSTURINN,
      },
      {
        title: "metadata carrier ignores surrounding spaces and letter case",
        order: { metadata: carrierMetadata(" Dropp "), shippingMethodName: null },
        expected: DROPP,
      },
      {
        title: "metadata dropp wins over a Warehouse delivery method",
        order: {
          metadata: carrierMetadata("dropp"),
          deliveryMethod: { __typename: "Warehouse" },
        },
        expected: DROPP,
      },
      {
        title: "metadata pickup gives no carrier even with the method name Dropp.is",
        order: { metadata: carrierMetadata("pickup"), shippingMethodName: "Dropp.is" },
        expected: null,
      },
      {
        title: "an unknown metadata carrier falls back to the method name",
        order: { metadata: carrierMetadata("dhl"), shippingMethodName: "Dropp.is" },
        expected: DROPP,
      },
    ];

    it.each(metadataCases)("$title", ({ order, expected }) => {
      // Arrange & Act
      const result = getOrderCarrierSite(order);

      // Assert
      expect(result).toEqual(expected);
    });

    const nameCases: CarrierCase[] = [
      {
        title: "method name Dropp.is gives Dropp",
        order: { shippingMethodName: "Dropp.is" },
        expected: DROPP,
      },
      {
        title: "method name Dropp.is with a region gives Dropp",
        order: { shippingMethodName: "Dropp.is – Höfuðborgarsvæðið" },
        expected: DROPP,
      },
      {
        title: "method name in another letter case gives Dropp",
        order: { shippingMethodName: "DROPP.IS" },
        expected: DROPP,
      },
      {
        title: "method name Pósturinn gives Pósturinn",
        order: { shippingMethodName: "Pósturinn" },
        expected: POSTURINN,
      },
      {
        title: "method name Pósturinn with a delivery type gives Pósturinn",
        order: { shippingMethodName: "Pósturinn – Póstbox/Pósthús" },
        expected: POSTURINN,
      },
      {
        title: "method name Pósturinn in decomposed NFD form gives Pósturinn",
        order: { shippingMethodName: "Pósturinn".normalize("NFD") },
        expected: POSTURINN,
      },
      {
        title: "method name is used when the delivery method is a ShippingMethod",
        order: {
          metadata: [],
          shippingMethodName: "Dropp.is",
          deliveryMethod: { __typename: "ShippingMethod" },
        },
        expected: DROPP,
      },
      {
        title: "a Warehouse delivery method gives no carrier even with the method name Dropp.is",
        order: {
          metadata: [],
          shippingMethodName: "Dropp.is",
          deliveryMethod: { __typename: "Warehouse" },
        },
        expected: null,
      },
      {
        title: "method name Sótt í verslun gives no carrier",
        order: { shippingMethodName: "Sótt í verslun" },
        expected: null,
      },
      {
        title: "method name Frí sending gives no carrier",
        order: { shippingMethodName: "Frí sending" },
        expected: null,
      },
      {
        title: "an empty method name gives no carrier",
        order: { shippingMethodName: "" },
        expected: null,
      },
      {
        title: "a null method name gives no carrier",
        order: { metadata: null, shippingMethodName: null, deliveryMethod: null },
        expected: null,
      },
    ];

    it.each(nameCases)("$title", ({ order, expected }) => {
      // Arrange & Act
      const result = getOrderCarrierSite(order);

      // Assert
      expect(result).toEqual(expected);
    });

    it("a null order gives no carrier", () => {
      // Arrange & Act
      const result = getOrderCarrierSite(null);

      // Assert
      expect(result).toBeNull();
    });

    it("an undefined order gives no carrier", () => {
      // Arrange & Act
      const result = getOrderCarrierSite(undefined);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe("copyTextToClipboard", () => {
    const originalClipboard = navigator.clipboard;
    let mockWriteText: jest.Mock;

    beforeEach(() => {
      mockWriteText = jest.fn().mockResolvedValue(undefined);
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } });
    });

    afterEach(() => {
      Object.assign(navigator, { clipboard: originalClipboard });
    });

    it("has already called writeText with the text when it returns", async () => {
      // Arrange & Act
      const pending = copyTextToClipboard("RR123456789IS");

      // Assert
      expect(mockWriteText).toHaveBeenCalledTimes(1);
      expect(mockWriteText).toHaveBeenCalledWith("RR123456789IS");
      await pending;
    });

    it("resolves true when the browser copies", async () => {
      // Arrange & Act
      const result = await copyTextToClipboard("RR123456789IS");

      // Assert
      expect(result).toBe(true);
    });

    it("resolves false when writeText rejects", async () => {
      // Arrange
      mockWriteText.mockRejectedValue(new Error("Clipboard permission denied"));

      // Act
      const result = await copyTextToClipboard("RR123456789IS");

      // Assert
      expect(result).toBe(false);
    });

    it("resolves false when writeText throws synchronously", async () => {
      // Arrange
      mockWriteText.mockImplementation(() => {
        throw new Error("Clipboard blocked");
      });

      // Act
      const result = await copyTextToClipboard("RR123456789IS");

      // Assert
      expect(result).toBe(false);
    });

    it("resolves false when the browser offers no clipboard", async () => {
      // Arrange
      Object.assign(navigator, { clipboard: undefined });

      // Act
      const result = await copyTextToClipboard("RR123456789IS");

      // Assert
      expect(result).toBe(false);
    });
  });
});
