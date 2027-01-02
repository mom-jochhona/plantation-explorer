// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

describe("demo entry point", () => {
  afterEach(() => {
    vi.doUnmock("../../../demo/js/data/observations.js");
    vi.doUnmock("../../../demo/js/data/pits.js");
    vi.doUnmock("../../../demo/js/config.js");
    vi.doUnmock("../../../demo/assets/plantation-map.svg?raw");
    vi.doUnmock("../../../demo/js/app.js");
    vi.doUnmock("../../../lib/index.js");
    vi.doUnmock("../../../demo/js/components/filter-panel/filter-panel.js");
    vi.resetModules();
    document.body.replaceChildren();
  });

  it("loads demo modules and initializes the App", async () => {
    const initialize = vi.fn();
    const App = vi.fn(function () {
      return { initialize };
    });

    vi.doMock("../../../demo/js/data/observations.js", () => ({
      observations: [],
    }));
    vi.doMock("../../../demo/js/data/pits.js", () => ({ pits: [] }));
    vi.doMock("../../../demo/js/config.js", () => ({
      IMAGE_BASE_URL: "/images/",
      PIT_RENDERING_SPEC: {},
    }));
    vi.doMock("../../../demo/assets/plantation-map.svg?raw", () => ({
      default: "<svg></svg>",
    }));
    vi.doMock("../../../demo/js/app.js", () => ({ App }));
    vi.doMock("../../../lib/index.js", () => ({}));
    vi.doMock(
      "../../../demo/js/components/filter-panel/filter-panel.js",
      () => ({}),
    );

    document.body.innerHTML =
      "<plantation-explorer></plantation-explorer><map-component></map-component>";
    const root = document.querySelector("plantation-explorer");
    const map = document.querySelector("map-component");

    await import("../../../demo/js/main.js");

    expect(map.innerHTML).toBe("<svg></svg>");
    expect(App).toHaveBeenCalledWith(
      expect.objectContaining({
        plantationExplorer: root,
        pits: [],
        pitRenderingSpec: {},
        pitModalConfig: { imageBaseUrl: "/images/" },
      }),
    );
    expect(initialize).toHaveBeenCalledOnce();
  });
});
