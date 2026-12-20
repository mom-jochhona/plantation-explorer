import { test as base, expect } from "@playwright/test";
import { addCoverageReport } from "monocart-reporter";

export { expect };

const coverageEnabled = process.env.E2E_COVERAGE === "true";

export const test = base.extend({
  collectCoverage: [
    async ({ browser, page }, use) => {
      const shouldCollectCoverage =
        coverageEnabled && browser.browserType().name() === "chromium";

      if (!shouldCollectCoverage) {
        await use();
        return;
      }

      await page.coverage.startJSCoverage({ resetOnNavigation: false });

      try {
        await use();
      } finally {
        const coverage = await page.coverage.stopJSCoverage();

        if (coverage.length > 0) {
          await addCoverageReport(coverage, base.info());
        }
      }
    },
    { auto: true },
  ],
});
