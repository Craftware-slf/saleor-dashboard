import { iconSize, iconStrokeWidth } from "@dashboard/components/icons";
import { Button, sprinkles } from "@saleor/macaw-ui-next";
import { ArrowLeft } from "lucide-react";
import { type MouseEvent } from "react";
import { Link } from "react-router-dom";

type Variant = "secondary" | "tertiary";

interface TopNavLinkProps {
  to: string;
  variant?: Variant;
  /** Runs before the link is followed; call `preventDefault` to go elsewhere. */
  onClick?: (event: MouseEvent) => void;
}

export const TopNavLink = ({ to, variant = "secondary", onClick }: TopNavLinkProps) => (
  <Link to={to} onClick={onClick} className={sprinkles({ marginRight: 3 })}>
    <Button
      icon={<ArrowLeft size={iconSize.medium} strokeWidth={iconStrokeWidth} />}
      variant={variant}
      size="large"
      data-test-id="app-header-back-button"
    />
  </Link>
);
