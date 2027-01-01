import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/filter-data/filter-data.js";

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
    expect(filter.querySelector('[data-test="filter-label"]')).not.toBeNull();
    expect(filter.querySelector('[data-test="filter-select"]')).not.toBeNull();
  });

  it("initializes options with default labels", () => {
    filter.initialize({ options });

    const label = filter.querySelector('[data-test="filter-label"]');
    const select = filter.querySelector('[data-test="filter-select"]');

    expect(label.textContent).toBe("");
    expect(select.getAttribute("aria-label")).toBe("Filter");
    expect(select.options).toHaveLength(2);
    expect(select.options[0].value).toBe("weak");
    expect(select.options[0].textContent).toBe("Weak");
  });

  it("applies configured string attributes during initialization", () => {
    filter.setAttribute("label", "Plant status");
    filter.setAttribute("aria-label", "Filter plants by status");

    filter.initialize({ options });

    expect(filter.label.textContent).toBe("Plant status");
    expect(filter.select.getAttribute("aria-label")).toBe(
      "Filter plants by status",
    );
  });

  it("applies labels from attributes", () => {
    filter.setAttribute("label", "Plant status");
    filter.setAttribute("aria-label", "Filter plants by status");

    filter.remove();
    document.body.appendChild(filter);

    filter.initialize({ options });

    const label = filter.querySelector('[data-test="filter-label"]');
    const select = filter.querySelector('[data-test="filter-select"]');

    expect(label.textContent).toBe("Plant status");
    expect(select.getAttribute("aria-label")).toBe("Filter plants by status");
  });

  it("preserves labels when disconnected and reconnected", () => {
    filter.setAttribute("label", "Plant status");
    filter.setAttribute("aria-label", "Filter plants by status");

    filter.initialize({ options });

    const label = filter.querySelector('[data-test="filter-label"]');
    const select = filter.querySelector('[data-test="filter-select"]');

    filter.remove();
    document.body.appendChild(filter);

    expect(label.textContent).toBe("Plant status");
    expect(select.getAttribute("aria-label")).toBe("Filter plants by status");
  });

  it("calls onChange with the selected value", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });

    const select = filter.querySelector('[data-test="filter-select"]');
    select.value = "weak";
    select.dispatchEvent(new Event("change"));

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

    const select = filter.querySelector('[data-test="filter-select"]');

    expect(select.value).toBe("healthy");
    expect(select.options).toHaveLength(2);
    expect(select.selectedOptions[0].textContent).toBe("Healthy plant");
  });

  it("clears the selected value when it is no longer available", () => {
    filter.initialize({ options });
    filter.value = "healthy";

    filter.setOptions([{ value: "weak", label: "Weak" }]);

    expect(filter.value).toBe("");
  });

  it("sets the selected value through its value setter", () => {
    filter.initialize({ options });

    filter.value = "healthy";

    expect(filter.value).toBe("healthy");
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

  it("resets all component state when destroyed", () => {
    const onChange = vi.fn();

    filter.setAttribute("label", "Status");
    filter.setAttribute("aria-label", "Filter by status");
    filter.initialize({ options, onChange });
    filter.value = "healthy";

    const select = filter.querySelector('[data-test="filter-select"]');
    const label = filter.querySelector('[data-test="filter-label"]');

    filter.destroy();
    select.dispatchEvent(new Event("change"));

    expect(onChange).not.toHaveBeenCalled();
    expect(filter.eventListenerController).toBeNull();
    expect(filter.onChange).toBeNull();
    expect(filter.label).toBeNull();
    expect(filter.select).toBeNull();
    expect(select.options).toHaveLength(0);
    expect(select.value).toBe("");
    expect(select.getAttribute("aria-label")).toBe("Filter");
    expect(label.textContent).toBe("");
    expect(filter.getAttribute("label")).toBe("Status");
    expect(filter.getAttribute("aria-label")).toBe("Filter by status");
  });

  it("automatically resets when disconnected", () => {
    const onChange = vi.fn();

    filter.setAttribute("label", "Status");
    filter.setAttribute("aria-label", "Filter by status");
    filter.initialize({ options, onChange });

    const select = filter.querySelector('[data-test="filter-select"]');
    const label = filter.querySelector('[data-test="filter-label"]');

    filter.remove();
    select.dispatchEvent(new Event("change"));

    expect(onChange).not.toHaveBeenCalled();
    expect(filter.eventListenerController).toBeNull();
    expect(filter.onChange).toBeNull();
    expect(filter.label).toBeNull();
    expect(filter.select).toBeNull();
    expect(select.options).toHaveLength(0);
    expect(select.getAttribute("aria-label")).toBe("Filter");
    expect(label.textContent).toBe("");
    expect(filter.getAttribute("label")).toBe("Status");
    expect(filter.getAttribute("aria-label")).toBe("Filter by status");
  });

  it("can be reinitialized after being disconnected and reconnected", () => {
    const firstOnChange = vi.fn();
    const secondOnChange = vi.fn();

    filter.initialize({ options, onChange: firstOnChange });
    const firstSelect = filter.querySelector('[data-test="filter-select"]');
    const firstLabel = filter.querySelector('[data-test="filter-label"]');

    filter.remove();

    expect(filter.select).toBeNull();
    expect(filter.label).toBeNull();

    document.body.appendChild(filter);

    expect(filter.select).toBe(firstSelect);
    expect(filter.label).toBe(firstLabel);

    filter.initialize({ options, onChange: secondOnChange });
    filter.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(firstOnChange).not.toHaveBeenCalled();
    expect(secondOnChange).toHaveBeenCalledOnce();
    expect(secondOnChange).toHaveBeenCalledWith("weak");
  });

  it("updates options and callback when reinitialized", () => {
    const firstOnChange = vi.fn();
    const secondOnChange = vi.fn();

    filter.initialize({ options, onChange: firstOnChange });
    filter.value = "healthy";

    filter.initialize({
      options: [
        { value: "damaged", label: "Damaged" },
        { value: "healthy", label: "Healthy plant" },
      ],
      onChange: secondOnChange,
    });

    filter.value = "damaged";
    filter.select.dispatchEvent(new Event("change"));

    const select = filter.querySelector('[data-test="filter-select"]');

    expect(select.options).toHaveLength(2);
    expect(select.options[0].textContent).toBe("Damaged");
    expect(select.value).toBe("damaged");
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

    filter.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(filter.select.options).toHaveLength(2);
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("weak");
  });

  it("preserves the current initialization when new callbacks are invalid", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });

    expect(() =>
      filter.initialize({
        options,
        onChange: "invalid",
      }),
    ).toThrow(TypeError);

    filter.value = "healthy";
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

    expect(filter.value).toBe("");
  });

  it("does not register duplicate change listeners when reinitialized", () => {
    const onChange = vi.fn();

    filter.initialize({ options, onChange });
    filter.initialize({ options, onChange });
    filter.value = "weak";
    filter.select.dispatchEvent(new Event("change"));

    expect(onChange).toHaveBeenCalledOnce();
  });

  it("rolls back a failed initialization and can be initialized again", () => {
    const onChange = vi.fn();
    filter.setAttribute("label", "Status");
    filter.setAttribute("aria-label", "Filter by status");
    filter.mount();
    const select = filter.querySelector('[data-test="filter-select"]');
    vi.spyOn(select, "addEventListener").mockImplementationOnce(() => {
      throw new Error("Filter listener registration failed.");
    });

    expect(() => filter.initialize({ options, onChange })).toThrow(
      "Filter listener registration failed.",
    );

    expect(filter.eventListenerController).toBeNull();
    expect(filter.onChange).toBeNull();
    expect(select.options).toHaveLength(0);
    expect(select.getAttribute("aria-label")).toBe("Filter by status");
    expect(filter.label.textContent).toBe("Status");
    expect(filter.select).toBe(select);

    filter.initialize({ options, onChange });
    filter.value = "weak";
    select.dispatchEvent(new Event("change"));

    expect(onChange).toHaveBeenCalledOnce();
  });
});
