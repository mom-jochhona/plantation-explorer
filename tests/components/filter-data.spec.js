import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../lib/components/filter-data/filter-data.js";

describe("FilterData", () => {
  const options = [
    { value: "weak", label: "Weak" },
    { value: "healthy", label: "Healthy" },
  ];

  let filter;

  beforeEach(() => {
    filter = document.createElement("filter-data");
    document.body.appendChild(filter);
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("creates its internal UI when connected", () => {
    expect(filter.querySelector("label")).not.toBeNull();
    expect(filter.querySelector("select")).not.toBeNull();
  });

  it("initializes the label, accessible name, and options", () => {
    filter.setAttribute("label", "Status");

    filter.initialize({ options });

    expect(filter.querySelector(".filter-label").textContent).toBe("Status");
    expect(filter.select.getAttribute("aria-label")).toBe("Status filter");
    expect(filter.select.options).toHaveLength(2);
    expect(filter.select.options[0].value).toBe("weak");
    expect(filter.select.options[0].textContent).toBe("Weak");
  });

  it("allows the accessible name to be configured", () => {
    filter.initialize({
      options,
      config: {
        label: "Plant status",
        ariaLabel: "Filter plants by status",
      },
    });

    expect(filter.select.getAttribute("aria-label")).toBe(
      "Filter plants by status",
    );
  });

  it("calls onChange with the selected value", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });
    filter.select.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("weak");
  });

  it("replaces options and preserves the selected value when possible", () => {
    filter.initialize({ options });
    filter.value = "healthy";

    filter.setOptions([
      { value: "healthy", label: "Healthy plant" },
      { value: "damaged", label: "Damaged" },
    ]);

    expect(filter.select.value).toBe("healthy");
    expect(filter.select.options).toHaveLength(2);
    expect(filter.select.selectedOptions[0].textContent).toBe("Healthy plant");
  });

  it("clears the selected value when it is no longer available", () => {
    filter.initialize({ options });
    filter.value = "healthy";

    filter.setOptions([{ value: "weak", label: "Weak" }]);

    expect(filter.select.value).toBe("");
  });

  it("sets the selected value through its value setter", () => {
    filter.initialize({ options });

    filter.value = "healthy";

    expect(filter.select.value).toBe("healthy");
  });

  it("rejects options that are not an array", () => {
    expect(() => filter.initialize({ options: "invalid" })).toThrow(TypeError);
  });

  it("rejects options without string value and label properties", () => {
    expect(() => filter.initialize({ options: [{ value: "weak" }] })).toThrow(
      TypeError,
    );
  });

  it("rejects a non-function change handler", () => {
    expect(() => filter.initialize({ options, onChange: "invalid" })).toThrow(
      TypeError,
    );
  });

  it("rejects an empty accessible name", () => {
    expect(() =>
      filter.initialize({ options, config: { ariaLabel: " " } }),
    ).toThrow(TypeError);
  });

  it("resets all component state when destroyed", () => {
    const onChange = vi.fn();

    filter.initialize({
      options,
      onChange,
      config: { label: "Status", ariaLabel: "Filter by status" },
    });
    filter.value = "healthy";

    const select = filter.select;
    const label = filter.label;

    filter.destroy();
    select.dispatchEvent(new Event("change"));

    expect(onChange).not.toHaveBeenCalled();
    expect(filter.eventListenerController).toBeNull();
    expect(filter.label).toBeNull();
    expect(filter.select).toBeNull();
    expect(select.options).toHaveLength(0);
    expect(select.value).toBe("");
    expect(select.hasAttribute("aria-label")).toBe(false);
    expect(label.textContent).toBe("");
  });

  it("automatically resets when disconnected", () => {
    const onChange = vi.fn();

    filter.initialize({
      options,
      onChange,
      config: { label: "Status", ariaLabel: "Filter by status" },
    });

    const select = filter.select;
    const label = filter.label;

    filter.remove();
    select.dispatchEvent(new Event("change"));

    expect(onChange).not.toHaveBeenCalled();
    expect(filter.eventListenerController).toBeNull();
    expect(filter.label).toBeNull();
    expect(filter.select).toBeNull();
    expect(select.options).toHaveLength(0);
    expect(select.hasAttribute("aria-label")).toBe(false);
    expect(label.textContent).toBe("");
  });

  it("can be reinitialized after being disconnected and reconnected", () => {
    const firstOnChange = vi.fn();
    const secondOnChange = vi.fn();

    filter.initialize({ options, onChange: firstOnChange });
    const firstSelect = filter.select;
    const firstLabel = filter.label;

    filter.remove();

    expect(filter.select).toBeNull();
    expect(filter.label).toBeNull();

    document.body.appendChild(filter);

    expect(filter.select).toBe(firstSelect);
    expect(filter.label).toBe(firstLabel);

    filter.initialize({ options, onChange: secondOnChange });
    filter.select.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(firstOnChange).not.toHaveBeenCalled();
    expect(secondOnChange).toHaveBeenCalledOnce();
    expect(secondOnChange).toHaveBeenCalledWith("weak");
  });

  it("updates configuration, options, and callback when reinitialized", () => {
    const firstOnChange = vi.fn();
    const secondOnChange = vi.fn();

    filter.initialize({
      options,
      onChange: firstOnChange,
      config: { label: "Initial", ariaLabel: "Initial filter" },
    });
    filter.value = "healthy";

    filter.initialize({
      options: [
        { value: "damaged", label: "Damaged" },
        { value: "healthy", label: "Healthy plant" },
      ],
      onChange: secondOnChange,
      config: { label: "Updated", ariaLabel: "Updated filter" },
    });

    filter.select.value = "damaged";
    filter.select.dispatchEvent(new Event("change"));

    expect(filter.querySelector(".filter-label").textContent).toBe("Updated");
    expect(filter.select.getAttribute("aria-label")).toBe("Updated filter");
    expect(filter.select.options).toHaveLength(2);
    expect(filter.select.options[0].textContent).toBe("Damaged");
    expect(filter.select.value).toBe("damaged");
    expect(firstOnChange).not.toHaveBeenCalled();
    expect(secondOnChange).toHaveBeenCalledOnce();
    expect(secondOnChange).toHaveBeenCalledWith("damaged");
  });

  it("preserves the current initialization when new options are invalid", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });

    expect(() =>
      filter.initialize({
        options: [{ value: "invalid" }],
        onChange: vi.fn(),
      }),
    ).toThrow(TypeError);

    filter.select.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(filter.select.options).toHaveLength(2);
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("weak");
  });

  it("preserves the current initialization when config is invalid", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });

    expect(() =>
      filter.initialize({ options, onChange: vi.fn(), config: null }),
    ).toThrow(TypeError);

    filter.select.value = "healthy";
    filter.select.dispatchEvent(new Event("change"));

    expect(filter.select.options).toHaveLength(2);
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("healthy");
  });

  it("resets the previous selection when reinitialized", () => {
    filter.initialize({ options });
    filter.value = "healthy";

    filter.initialize({
      options: [
        { value: "damaged", label: "Damaged" },
        { value: "weak", label: "Weak" },
      ],
    });

    expect(filter.select.value).toBe("");
  });

  it("does not register duplicate change listeners when reinitialized", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });
    filter.initialize({ options, onChange });
    filter.select.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(onChange).toHaveBeenCalledOnce();
  });
});
