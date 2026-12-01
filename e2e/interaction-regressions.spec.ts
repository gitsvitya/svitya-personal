import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3100";

for (const width of [1280, 390]) {
  test(`cancels a pending navigation when the current section is reselected at ${width}px`, async ({
    context,
    page,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
    await page.setViewportSize({ width, height: 900 });
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/en/work?*", async (route) => {
      await gate;
      await route.continue();
    });
    try {
      await page.goto("/en/about");
      const originalHeading = await page.locator("main h1").textContent();
      const historyLength = await page.evaluate(() => history.length);
      const menu = page.locator('summary[aria-controls="app-nav-list"]');
      if (width < 769) await menu.click();
      await page.locator('nav a[href="/en/work"]').click();
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
      await page.locator('nav a[href="/en/about"]').click();
      const response = page.waitForResponse(/\/en\/work\?/);
      release();
      await response;
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
      await expect(page).toHaveURL(/\/en\/about$/);
      await expect(page.locator("main h1")).toHaveText(originalHeading!);
      await expect(page.locator('nav a[href="/en/about"]')).toHaveAttribute("aria-current", "page");
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
      if (width < 769) {
        await expect(page.locator("header details")).toHaveJSProperty("open", false);
        await menu.click();
      }
      // Cancellation must leave the router usable for the next selection.
      await page.locator('nav a[href="/en/projects"]').click();
      await expect(page).toHaveURL(/\/en\/projects$/);
    } finally {
      release();
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });
}

for (const control of ["header", "settings"] as const) {
  test(`cancels a pending language change when Russian is reselected in ${control}`, async ({
    context,
    page,
    baseURL,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.setViewportSize({ width: control === "header" ? 1280 : 390, height: 900 });
    const section = control === "header" ? "about" : "settings";
    const languageControl = (language: "ru" | "en") =>
      control === "header"
        ? page.locator(`header a[lang="${language}"]`)
        : page.locator(`[data-language-choice="${language}"]`);
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(`**/en/${section}?*`, async (route) => {
      await gate;
      await route.continue();
    });
    try {
      await page.goto(`/ru/${section}`);
      const originalHeading = await page.locator("main h1").textContent();
      const historyLength = await page.evaluate(() => history.length);
      await languageControl("en").click();
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
      await languageControl("ru").click();
      const response = page.waitForResponse((response) =>
        response.url().startsWith(`${baseURL}/en/${section}?`)
      );
      release();
      await response;
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
      await expect(page).toHaveURL(`/ru/${section}`);
      await expect(page.locator("html")).toHaveAttribute("lang", "ru");
      await expect(page.locator("main h1")).toHaveText(originalHeading!);
      await expect(page.locator('header a[lang="ru"]')).toHaveAttribute("aria-current", "true");
      expect(await page.evaluate(() => history.length)).toBe(historyLength);

      // The canceled response must not prevent a later language selection.
      await languageControl("en").click();
      await expect(page).toHaveURL(`/en/${section}`);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    } finally {
      release();
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });
}

test("synchronizes cookie notice dismissal between open tabs without focusing or navigating them", async ({
  context,
  page,
}) => {
  await page.goto("/en/about");
  const settings = await context.newPage();
  await settings.goto("/en/settings");
  const firstBanner = page.getByRole("region", { name: "Cookie notice" });
  const secondBanner = settings.getByRole("region", { name: "Cookie notice" });
  await expect(firstBanner).toBeVisible();
  await expect(secondBanner).toBeVisible();
  await secondBanner.getByRole("button", { name: "Close", exact: true }).click();
  await expect(secondBanner).toHaveCount(0);
  await expect(firstBanner).toHaveCount(0);
  await expect(page).toHaveURL("/en/about");

  await settings.getByRole("button", { name: "Show cookie notice", exact: true }).click();
  await expect(secondBanner).toBeVisible();
  await expect(firstBanner).toHaveCount(0);
  await secondBanner.getByRole("button", { name: "Close", exact: true }).click();
  await expect(secondBanner).toHaveCount(0);
  await page.reload();
  await expect(page.locator("main h1")).toBeVisible();
  await expect(firstBanner).toHaveCount(0);
});

test("keeps focus in the gallery when the original download action disappears", async ({
  context,
  page,
  browserName,
}) => {
  // macOS WebKit needs Option+Tab to include links without Full Keyboard Access.
  const nativeTab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
  await page.goto("/en/projects/mappngo");
  const trigger = page.getByRole("link", { name: "MappNgo: Test screens", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Close window" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: "Download original", exact: true })).toBeFocused();

  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("Sticker template");
  await expect(dialog.getByRole("link", { name: "Download original", exact: true })).toHaveCount(0);
  await expect(close).toBeFocused();
  await page.keyboard.press(nativeTab);
  await expect(
    dialog
      .getByRole("link", { name: "Open original", exact: true })
      .and(dialog.locator("a:has(img)"))
  ).toBeFocused();
  await page.keyboard.press(nativeTab);
  await expect(dialog.getByRole("button", { name: "Previous material" })).toBeFocused();

  // Recover keyboard navigation even if the browser has already reset focus to the body.
  for (const key of ["Tab", "Shift+Tab"]) {
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.keyboard.press(key);
    if (key === "Tab") await expect(close).toBeFocused();
    else await expect(dialog.getByRole("link", { name: "Download", exact: true })).toBeFocused();
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("preserves carousel button focus across repeated keyboard activation", async ({
  context,
  page,
}) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
  await page.goto("/ru/work/cheminsight");
  const trigger = page.getByRole("link", { name: "ХимИнсайт: Полиэтилен", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Закрыть окно" })).toBeFocused();
  const next = dialog.getByRole("button", { name: "Следующий материал" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(next).toBeFocused();
  await expect(dialog.locator('[aria-live="polite"]')).toHaveText("2 / 7");
  await expect(next).toBeEnabled();
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.locator('[aria-live="polite"]')).toHaveText("3 / 7");
  await expect(next).toBeEnabled();
  await expect(next).toBeFocused();

  const previous = dialog.getByRole("button", { name: "Предыдущий материал" });
  await previous.focus();
  await page.keyboard.press("Space");
  await expect(dialog.locator('[aria-live="polite"]')).toHaveText("2 / 7");
  await expect(previous).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

for (const width of [1280, 390]) {
  test(`opens a material from both its caption and arrow at ${width}px`, async ({
    context,
    page,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ru/work/cheminsight");
    const trigger = page.getByRole("link", { name: "ХимИнсайт: Полиэтилен", exact: true });
    const dialog = page.getByRole("dialog");
    for (const target of [
      trigger.getByRole("heading", { name: "Полиэтилен", exact: true }),
      trigger.locator("p"),
      trigger.getByText("→"),
    ]) {
      await target.click();
      await expect(dialog).toHaveAccessibleName("Полиэтилен");
      await expect(dialog.getByRole("button", { name: "Закрыть окно" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });
}

for (const javaScriptEnabled of [true, false]) {
  test.describe(`desktop navigation with JavaScript ${javaScriptEnabled ? "enabled" : "disabled"}`, () => {
    test.use({ javaScriptEnabled });

    test("exposes all five section links in keyboard order", async ({ browserName, page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/en/about");
      const links = page.getByRole("navigation", { name: "Sections" }).getByRole("link");
      await expect(links).toHaveCount(5);
      await page.locator('header a[href="#main-content"]').focus();
      // macOS WebKit uses Option+Tab for links with default keyboard settings.
      const tabToLink =
        browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
      for (const link of await links.all()) {
        await page.keyboard.press(tabToLink);
        await expect(link).toBeFocused();
      }
    });
  });
}

test("keeps mobile section links usable when application scripts cannot load", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route(/\.js(?:\?|$)/, (route) => route.abort());
  await page.goto("/en/about");
  const menu = page.getByRole("button", { name: "Sections", exact: true });
  await menu.click();
  for (const link of await page.locator("header nav a").all()) await expect(link).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('nav a[href="/en/work"]').click();
  await expect(page).toHaveURL(/\/en\/work$/);
  await expect(page.locator('nav a[href="/en/work"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator("main h1")).toBeVisible();
});

test("preserves mobile header geometry and an opened menu through delayed hydration", async ({
  context,
  page,
}) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\.js(?:\?|$)/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/en/about", { waitUntil: "commit" });
    const menu = page.locator('summary[aria-controls="app-nav-list"]');
    const main = page.locator("main");
    await expect(menu).toBeVisible();
    const topBefore = await main.evaluate((element) => element.getBoundingClientRect().top);
    await menu.click();
    await expect(page.locator('nav a[href="/en/work"]')).toBeVisible();
    release();
    // The head script is removed only after React hydrates.
    await expect
      .poll(() => page.evaluate(() => document.querySelector("#theme-init") === null))
      .toBe(true);
    await expect(page.locator("header details")).toHaveJSProperty("open", true);
    expect(await main.evaluate((element) => element.getBoundingClientRect().top)).toBe(topBefore);
    await page.locator('nav a[href="/en/work"]').click();
    await expect(page).toHaveURL(/\/en\/work$/);
    await expect(page.locator("header details")).toHaveJSProperty("open", false);
    expect(errors).toEqual([]);
  } finally {
    release();
    await page.unrouteAll({ behavior: "ignoreErrors" });
  }
});
