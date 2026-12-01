import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getTranslations } from "../src/content/ui-text";
import { getDownloadFile } from "../src/utils/downloads";
import { expectSuggestedFilename } from "./helpers/downloads";

for (const language of ["ru", "en"] as const) {
  const text = getTranslations(language).detail;
  const fileSrc = `/materials/projects/mappngo/final-test-screens${language === "en" ? "-en" : ""}.pdf`;
  test(`downloads optimized and original ${language} MappNgo PDFs with correct sizes and names`, async ({
    context,
    page,
    request,
    baseURL,
    browserName,
  }, testInfo) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.goto(`/${language}/projects/mappngo`);
    await page.locator(`main a[href="${fileSrc}"]`).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCSS("opacity", "1");
    const optimized = getDownloadFile(fileSrc);
    const originalSrc = optimized.originalSrc!;
    const original = getDownloadFile(originalSrc);
    expect(optimized.sizeBytes).toBeLessThan(original.sizeBytes);
    const openOriginal = dialog
      .getByRole("link", {
        name: language === "ru" ? "Открыть оригинал" : "Open original",
        exact: true,
      })
      .and(dialog.locator(".button-control"));
    await expect(openOriginal).toHaveAttribute("href", fileSrc);
    await expect(openOriginal).toHaveAttribute("target", "_blank");
    await expect(openOriginal).not.toHaveAttribute("download");

    for (const [href, file, label] of [
      [fileSrc, optimized, text.download],
      [originalSrc, original, text.downloadOriginal],
    ] as const) {
      const link = dialog.getByRole("link", { name: label, exact: true });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toHaveAttribute("download", file.filename);
      await expect(link).toHaveText(label);
      const response = await request.head(href);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("application/pdf");
      expect(response.headers()["content-disposition"]).toBe(
        `inline; filename*=UTF-8''${encodeURIComponent(file.filename)}`
      );
      const downloadPromise = page.waitForEvent("download");
      await link.click();
      const download = await downloadPromise;
      expectSuggestedFilename(download, file.filename, browserName);
      const downloaded = await readFile((await download.path())!);
      const source = await readFile(join(process.cwd(), "public", href));
      expect(downloaded.length).toBe(file.sizeBytes);
      expect(downloaded.subarray(0, 5).toString()).toBe("%PDF-");
      const checksum = createHash("sha256").update(downloaded).digest("hex");
      expect(checksum).toBe(createHash("sha256").update(source).digest("hex"));
      if (file.sha256) expect(checksum).toBe(file.sha256);
      await download.delete();
    }

    for (const theme of ["light", "dark"]) {
      await page.locator("html").evaluate((element, value) => {
        element.setAttribute("data-theme", value);
      }, theme);
      for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
        for (const label of [text.download, text.downloadOriginal]) {
          const link = dialog.getByRole("link", { name: label, exact: true });
          await link.focus();
          await expect(link).toBeInViewport({ ratio: 1 });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
          false
        );
        if (testInfo.project.name === "chromium") {
          await dialog.screenshot({
            path: testInfo.outputPath(`downloads-${language}-${theme}-${width}.png`),
          });
        }
      }
    }
  });
}

test("preserves direct downloads for the archived Mad Burglar Cat website PDFs", async ({
  request,
}) => {
  const directory = "/materials/projects/madburglarcat";
  const catalog = `${directory}/catalog.pdf`;
  for (const path of [
    catalog,
    getDownloadFile(catalog).originalSrc!,
    `${directory}/everything-is-fine.pdf`,
    `${directory}/everything-is-fine-checkout.pdf`,
  ]) {
    const file = getDownloadFile(path);
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");
    expect(response.headers()["content-disposition"]).toBe(
      `inline; filename*=UTF-8''${encodeURIComponent(file.filename)}`
    );
    const body = await response.body();
    expect(body.length).toBe(file.sizeBytes);
    expect(body.subarray(0, 5).toString()).toBe("%PDF-");
    expect(body.equals(await readFile(join(process.cwd(), "public", path)))).toBe(true);
  }
});
