import { CARRIER_SITES } from "@dashboard/orders/carrierSite";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { OpenCarrierSiteButton } from "./OpenCarrierSiteButton";

// The label shows on windows 1536px and wider; below that the button is icon only.
const meta: Meta<typeof OpenCarrierSiteButton> = {
  title: "Orders/OrderFulfillmentCard/OpenCarrierSiteButton",
  component: OpenCarrierSiteButton,
  args: {
    trackingNumber: "TRK-12345",
  },
};

export default meta;
type Story = StoryObj<typeof OpenCarrierSiteButton>;

export const Dropp: Story = {
  args: { site: CARRIER_SITES.dropp },
};

export const Posturinn: Story = {
  args: { site: CARRIER_SITES.posturinn },
};
