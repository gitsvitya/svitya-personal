import { expect, test, type Page } from "@playwright/test";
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
    const introduction = main.getByText(
      language === "ru"
        ? "Это место для экспериментальных функций сайта. Введите /help, чтобы увидеть список доступных команд."
        : "This terminal is for experimental site features. Type /help to see the available commands.",
      { exact: true }
    );
    await expect(introduction).toBeVisible();
    await expect(main.getByText(/\/help/i).first()).toBeVisible();

    const command = main.getByRole("textbox", { name: label, exact: true });
    const log = main.getByRole("log");
    await command.fill("/help");
    await command.press("Enter");
    for (const name of ["/help", "/cv", "/clear", "/set_theme"]) {
      await expect(log.getByRole("button", { name, exact: true })).toBeVisible();
    }
    const options =
      language === "ru"
        ? [
            /0\s*[-–—:]?\s*системная/i,
            /1\s*[-–—:]?\s*светлая/i,
            /2\s*[-–—:]?\s*т[её]мная/i,
            /3\s*[-–—:]?\s*русский модерн.*экспериментальн/i,
          ]
        : [
            /0\s*[-–—:]?\s*system/i,
            /1\s*[-–—:]?\s*light/i,
            /2\s*[-–—:]?\s*dark/i,
            /3\s*[-–—:]?\s*russian art nouveau.*experimental/i,
          ];
    for (const option of options) {
      await expect(log).toContainText(option);
    }
    await expect(log).not.toContainText("/experemental_theme_rusmodern");
    await expect(log).not.toContainText("/clean");
    await command.fill("/clear");
    await main.locator("form").getByRole("button").click();
    await expect(log).toBeEmpty();
    await command.press("ArrowUp");
    await expect(command).toHaveValue("/clear");
    await command.press("ArrowUp");
    await expect(command).toHaveValue("/help");
    await expect(introduction).toBeVisible();
    await expect(main.getByText(/\/help/i).first()).toBeVisible();
    await page.reload();
    await expect(page.locator("#theme-init")).toHaveCount(0);
    await expect(log).toBeEmpty();
    await command.press("ArrowUp");
    await expect(command).toHaveValue("/clear");
    await command.press("ArrowUp");
    await expect(command).toHaveValue("/help");
  });
}

async function setThemeInTerminal(page: Page, value: 0 | 1 | 2 | 3) {
  const input = page.getByRole("main").getByRole("textbox");
  await input.fill(`/set_theme ${value}`);
  await input.press("Enter");
}

test("accepts the first terminal command once its handlers are ready", async ({ page }) => {
  let releaseScripts = () => {};
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route(/\.js(?:\?|$)/, async (route) => {
    await scriptsReady;
    await route.continue();
  });
  try {
    await page.goto("/en/terminal", { waitUntil: "commit" });
    const terminal = page.getByRole("main");
    const input = terminal.getByRole("textbox", { name: "Command" });
    const help = terminal.getByRole("button", { name: "/help", exact: true });
    const run = terminal.getByRole("button", { name: "Run", exact: true });
    await expect(input).toBeDisabled();
    await expect(help).toBeDisabled();
    await expect(run).toBeDisabled();

    releaseScripts();
    await input.fill("/set_theme 3");
    await expect(help).toBeEnabled();
    await expect(run).toBeEnabled();
    await input.press("Enter");
    await expect(terminal.getByRole("log")).toContainText("/set_theme 3");
    await expect(page.locator("html")).toHaveAttribute("data-theme-style", "rusmodern");
  } finally {
    releaseScripts();
    await page.unrouteAll({ behavior: "ignoreErrors" });
  }
});

test("sets all four themes by number and keeps Russian Modern after reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/ru/terminal");
  const root = page.locator("html");
  await setThemeInTerminal(page, 2);
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "dark" });
  await setThemeInTerminal(page, 1);
  await expect(root).toHaveAttribute("data-theme", "light");
  await setThemeInTerminal(page, 3);
  await expect(root).toHaveAttribute("data-theme-style", "rusmodern");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(242, 231, 206)");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en/settings");
  await page.reload();
  const choices = page.locator("[data-theme-choice]");
  await expect(choices).toHaveCount(3);
  await expect(page.locator('[data-theme-choice][aria-pressed="false"]')).toHaveCount(3);
  await expect(root).toHaveAttribute("data-theme-style", "rusmodern");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(242, 231, 206)");

  await page.goto("/en/terminal");
  await setThemeInTerminal(page, 0);
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(root).not.toHaveAttribute("data-theme-style", "rusmodern");
  await page.goto("/en/settings");
  await expect(page.locator('[data-theme-choice="system"]')).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "light");
});

test("shows no standard theme as selected before settings hydrates in Russian Modern", async ({
  context,
  page,
  baseURL,
}) => {
  await context.addCookies([{ name: "theme", value: "rusmodern", url: baseURL! }]);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route(/\.js(?:\?|$)/, (route) => route.abort());
  await page.goto("/ru/settings", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme-style", "rusmodern");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('[data-theme-choice][aria-pressed="false"]')).toHaveCount(3);
});

for (const choice of ["light", "dark", "system"] as const) {
  test(`selecting ${choice} exits Russian Modern even after terminal history is restored`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/en/terminal");
    const root = page.locator("html");
    await setThemeInTerminal(page, 3);
    await expect(root).toHaveAttribute("data-theme-style", "rusmodern");

    await page.goto("/en/settings");
    const selected = page.locator(`[data-theme-choice="${choice}"]`);
    await selected.click();
    await expect(selected).toHaveAttribute("aria-pressed", "true");
    await expect(root).not.toHaveAttribute("data-theme-style", "rusmodern");
    await page.goto("/en/terminal");
    await expect(page.getByRole("log")).toContainText("/set_theme 3");
    await expect(root).not.toHaveAttribute("data-theme-style", "rusmodern");
    await expect(root).toHaveAttribute("data-theme", choice === "system" ? "light" : choice);
    await page.goto("/en/settings");
    await expect(selected).toHaveAttribute("aria-pressed", "true");
  });
}

test("recalls submitted commands in order and restores the unsent draft", async ({ page }) => {
  await page.goto("/en/terminal");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  const log = page.getByRole("log");
  for (const command of ["/help", "/set_theme 2"]) {
    await input.fill(command);
    await input.press("Enter");
  }
  await page.reload();
  await expect(log).toContainText("/set_theme 2");
  await input.fill("unfinished");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/set_theme 2");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/help");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/help");
  await input.press("ArrowDown");
  await expect(input).toHaveValue("/set_theme 2");
  await input.press("ArrowDown");
  await expect(input).toHaveValue("unfinished");
  await expect(log.getByRole("button", { name: "/clear", exact: true })).toHaveCount(1);

  await input.fill("/clear");
  await input.press("Enter");
  await expect(log).toBeEmpty();
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/clear");
});

test("refreshes a restored terminal from the tab's latest history before appending", async ({
  page,
}) => {
  await page.goto("/en/terminal");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  const log = page.getByRole("log");
  await input.fill("/help");
  await input.press("Enter");
  await expect(log.getByRole("button", { name: "/clear", exact: true })).toBeVisible();

  // Another document in the same tab updated its journal while this one was frozen.
  await page.evaluate(() => {
    sessionStorage.setItem(
      "svitya:terminal:history:v2",
      JSON.stringify([
        { input: "/help", language: "en" },
        { input: "/clear", language: "ru", clearedScreen: true },
        { input: "/set_theme 3", language: "en" },
      ])
    );
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await expect(log).toContainText("Russian Art Nouveau theme enabled.");
  await expect(log.getByRole("button")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-style", "rusmodern");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/set_theme 3");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/clear");

  await input.fill("/help /cv");
  await input.press("Enter");
  await page.reload();
  await expect(log).toContainText("Russian Art Nouveau theme enabled.");
  await expect(log).toContainText("/help /cv");
});

test("keeps new commands in memory when history is readable but cannot be written", async ({
  page,
}) => {
  await page.goto("/en/terminal");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  const log = page.getByRole("log");
  await input.fill("/help");
  await input.press("Enter");
  await expect(log.getByRole("button", { name: "/clear", exact: true })).toBeVisible();
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "svitya:terminal:history:v2") throw new DOMException("Storage quota exceeded");
      return setItem.call(this, key, value);
    };
  });
  await input.fill("/clear");
  await input.press("Enter");
  await expect(log).toBeEmpty();
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/clear");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/help");
});

test("accepts only the slash-prefixed theme command and uses it in help examples", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en/terminal");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  const log = page.getByRole("log");

  await input.fill("set_theme 2");
  await input.press("Enter");
  await expect(log).toContainText("Unknown command");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(log).toContainText("Unknown command");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await input.fill("/help /set_theme");
  await input.press("Enter");
  await log.getByRole("button", { name: "/set_theme 3", exact: true }).click();
  await expect(input).toHaveValue("/set_theme 3");
});

test("restores older commands without replaying a theme change or clearing the screen", async ({
  page,
}) => {
  await page.goto("/en/about");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "svitya:terminal:history:v1",
      JSON.stringify([
        { input: "set_theme 3", language: "en" },
        { input: "/clean", language: "en" },
      ])
    )
  );
  await page.goto("/en/terminal");
  const log = page.getByRole("log");
  await expect(log).toContainText("Russian Art Nouveau theme enabled.");
  await expect(log).toContainText("Unknown command.");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-style", "rusmodern");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/clean");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/set_theme 3");
});

test("restores previously cleared screens and recalls the supported clear command", async ({
  page,
}) => {
  await page.goto("/en/about");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "svitya:terminal:history:v2",
      JSON.stringify([
        { input: "/help", language: "en" },
        { input: "/clean", language: "en", clearedScreen: true },
      ])
    )
  );
  await page.goto("/en/terminal");
  await expect(page.locator("#theme-init")).toHaveCount(0);
  const log = page.getByRole("log");
  const input = page.getByRole("textbox", { name: "Command", exact: true });
  await expect(log).toBeEmpty();
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/clear");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("/help");

  await input.fill("/clean");
  await input.press("Enter");
  await expect(log).toContainText("Unknown command.");
  await page.reload();
  await expect(log).toContainText("Unknown command.");
  await expect(log).not.toContainText("List commands or show help");
});

test("Tab moves focus out of the command field without changing its contents", async ({ page }) => {
  await page.goto("/en/terminal");
  const input = page.getByRole("textbox", { name: "Command", exact: true });

  for (const draft of ["/set_t", "/cle", "/c", "/set_theme 3", ""]) {
    await input.fill(draft);
    await input.press("Tab");
    await expect(input).toHaveValue(draft);
    await expect(input).not.toBeFocused();
  }
  await expect(page.getByRole("log")).toBeEmpty();
});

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
