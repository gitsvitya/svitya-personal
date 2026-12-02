import { expect, test } from "@playwright/test";
import { getDownloadFilename } from "../src/utils/downloads";
import { expectSuggestedFilename } from "./helpers/downloads";

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
});

for (const language of ["ru", "en"] as const) {
  const title = language === "ru" ? "Терминал" : "Terminal";
  const label = language === "ru" ? "Команда" : "Command";

  test(`discovers the ${language} terminal, lists its commands and clears only the log`, async ({
    page,
  }) => {
    await page.goto(`/${language}/about`);
    await page.getByRole("navigation").getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${language}/terminal$`));
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    const introduction =
      language === "ru"
        ? main.getByText(
            "Это место для приколов и экспериментов с сайтом. Введите /help, чтобы увидеть список всех доступных команд.",
            { exact: true }
          )
        : main.getByText(/experiment/i).first();
    await expect(introduction).toBeVisible();
    await expect(main.getByText(/\/help/i).first()).toBeVisible();

    const command = main.getByRole("textbox", { name: label, exact: true });
    const log = main.getByRole("log");
    await command.fill("/help");
    await command.press("Enter");
    for (const name of ["/help", "/cv", "/clear"]) {
      await expect(log).toContainText(name);
    }
    await command.fill("/clear");
    await main.locator("form").getByRole("button").click();
    await expect(log).not.toContainText("/cv");
    await expect(log).not.toContainText("/help");
    await expect(introduction).toBeVisible();
    await expect(main.getByText(/\/help/i).first()).toBeVisible();
    await page.reload();
    await expect(command).toBeVisible();
    await expect(log).not.toContainText("/cv");
  });
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`keeps the command log and input in place at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/ru/terminal");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const input = page.getByRole("textbox", { name: "Команда" });
    const log = page.getByRole("log");
    const geometry = () =>
      log.evaluate((element) => {
        const form = document.querySelector("#terminal form")!;
        return [
          element.clientHeight,
          form.getBoundingClientRect().top - element.getBoundingClientRect().top,
        ];
      });
    const empty = await geometry();
    for (let index = 0; index < 8; index++) {
      await input.fill("/help");
      await input.press("Enter");
    }
    await expect(log.getByRole("button", { name: "/clear", exact: true })).toHaveCount(8);
    expect(await geometry()).toEqual(empty);
    await expect(log).toHaveCSS("overflow-y", /^(auto|scroll)$/);
    await expect.poll(() => log.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(
      await log.evaluate(
        (element) => element.scrollHeight - element.clientHeight - element.scrollTop
      )
    ).toBeLessThanOrEqual(1);

    await input.fill("/clear");
    await input.press("Enter");
    await expect(log).toBeEmpty();
    expect(await geometry()).toEqual(empty);
    expect(await log.evaluate((element) => element.scrollHeight)).toBe(empty[0]);
  });
}

test("downloads both selected CV variants and restores the log without repeating downloads", async ({
  browserName,
  page,
}) => {
  await page.goto("/ru/terminal");
  const command = page.getByRole("textbox", { name: "Команда", exact: true });
  const log = page.getByRole("log");
  const downloads: string[] = [];
  page.on("download", (download) => downloads.push(download.url()));

  for (const [input, path] of [
    ["/cv", "/cv/ru/CV_Строков_Виктор.pdf"],
    ["/cv en docx", "/cv/en/CV_Strokov_Victor.docx"],
  ] as const) {
    await command.fill(input);
    const pendingDownload = page.waitForEvent("download");
    await command.press("Enter");
    const download = await pendingDownload;
    expect(decodeURI(new URL(download.url()).pathname).normalize("NFC")).toBe(path);
    expectSuggestedFilename(download, getDownloadFilename(path), browserName);
    await expect(log.getByRole("link").last()).toHaveAttribute(
      "download",
      getDownloadFilename(path)
    );
    await download.delete();
  }

  await page.getByRole("navigation").getByRole("link", { name: "Проекты", exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/projects$/);
  await page.goBack();
  await expect(log.getByRole("link")).toHaveCount(2);
  await page.reload();
  await expect(log).toContainText("/cv en docx");
  await expect(log.getByRole("link")).toHaveCount(2);
  expect(downloads).toHaveLength(2);
});
