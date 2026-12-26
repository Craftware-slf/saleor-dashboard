import { renderHook } from "@testing-library/react";
import { type MouseEvent } from "react";
import useRouter from "use-react-router";

import { useAppPageBack, useAppSettingsBack } from "./useAppPageBack";

jest.mock("use-react-router");

const goBack = jest.fn();
const click = (modifiers: Partial<MouseEvent> = {}): MouseEvent =>
  ({ preventDefault: jest.fn(), ...modifiers }) as unknown as MouseEvent;
const setup = (key: string | undefined) => {
  (useRouter as jest.Mock).mockReturnValue({
    history: { goBack },
    location: { key },
  });

  return renderHook(() => useAppPageBack()).result;
};

describe("useAppPageBack", () => {
  beforeEach(() => goBack.mockClear());

  it("goes back one step when the app was opened from another dashboard page", () => {
    // Arrange
    const result = setup("abc123");
    const event = click();

    // Act
    result.current(event);

    // Assert
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it("follows the link when the app was opened from a direct link", () => {
    // Arrange
    const result = setup(undefined);
    const event = click();

    // Act
    result.current(event);

    // Assert
    expect(goBack).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("goes back when the app added a step after a direct link", () => {
    // Arrange
    const result = setup(undefined);

    window.history.pushState({}, "");

    // Act
    result.current(click());

    // Assert
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it("leaves a click with a modifier key to the browser", () => {
    // Arrange
    const result = setup("abc123");

    // Act
    result.current(click({ metaKey: true }));

    // Assert
    expect(goBack).not.toHaveBeenCalled();
  });
});

describe("useAppSettingsBack", () => {
  const setupSettings = (isActive: boolean, state?: object) => {
    (useRouter as jest.Mock).mockReturnValue({ history: { goBack }, location: { state } });

    return renderHook(() => useAppSettingsBack(isActive)).result;
  };

  beforeEach(() => goBack.mockClear());

  it.each([
    ["goes back when opened from the app", true, { openedFromApp: true }, 1],
    ["follows the link when opened from the extensions list", true, undefined, 0],
    ["follows the link when the app was deactivated", false, { openedFromApp: true }, 0],
  ])("%s", (_, isActive, state, times) => {
    // Arrange
    const result = setupSettings(isActive, state);

    // Act
    result.current(click());

    // Assert
    expect(goBack).toHaveBeenCalledTimes(times);
  });
});
