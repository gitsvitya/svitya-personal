import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 320, height: 320 }, hasTouch: true });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
});

function watchRouteRequests(page: Page) {
  const paths = new Set<string>();
  page.on("request", (request) => {
    if (request.headers().rsc === "1") paths.add(new URL(request.url()).pathname);
  });
  return paths;
}

for (const language of ["ru", "en"]) {
  test(`prepares the two offscreen About links in ${language} before the first tap`, async ({
    page,
  }) => {
    const destinations = [`/${language}/work`, `/${language}/projects`] as const;
    const requestedPaths = watchRouteRequests(page);

    // A route-tree response alone does not mean the first tap can use the page.
    // Wait for the catalog contents themselves to arrive from each destination.
    const catalogsReady = destinations.map((path) =>
      page.waitForResponse(async (response) => {
        if (new URL(response.url()).pathname !== path || response.request().headers().rsc !== "1") {
          return false;
        }
        return response.ok() && (await response.text()).includes(`"${path}/`);
      })
    );
    await Promise.all([page.goto(`/${language}/about`), ...catalogsReady]);
    await expect(page.locator("header details")).toHaveJSProperty("open", false);
    for (const path of destinations) {
      await expect(page.locator(`main a[href="${path}"]`)).not.toBeInViewport();
    }
    expect([...requestedPaths].sort()).toEqual([...destinations].sort());

    // Withhold any new response for this route. Only the warmed page can open.
    const path = destinations[0];
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      (url) => url.pathname === path,
      async (route) => {
        await gate;
        await route.continue();
      }
    );
    try {
      await page.locator(`main a[href="${path}"]`).click();
      await expect(page).toHaveURL(path);
      await expect(page.locator(`main a[href^="${path}/"]`).first()).toBeVisible();
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
    } finally {
      release();
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });
}

test("prepares a touch-screen case when its card enters the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 });
  const requested = watchRouteRequests(page);
  await page.goto("/en/work");
  const cards = page.locator('main a[href^="/en/work/"]');
  const first = cards.first();
  const last = cards.last();
  const firstPath = await first.getAttribute("href");
  const lastPath = await last.getAttribute("href");
  await expect(first).toBeInViewport();
  await expect(last).not.toBeInViewport();
  await expect.poll(() => [...requested]).toContain(firstPath);
  expect([...requested]).not.toContain(lastPath);
  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => [...requested]).toContain(lastPath);
  await expect(page).toHaveURL("/en/work");
});

test.describe("desktop keyboard", () => {
  test.use({ hasTouch: false, viewport: { width: 1280, height: 900 } });

  test("prepares the focused case without requesting every visible case", async ({
    page,
    context,
    browserName,
  }) => {
    // The cookie notice is rendered by the hydrated client. Closing it also
    // ensures it cannot change focus or scroll during keyboard navigation.
    await context.clearCookies({ name: "cookie_notice_closed" });
    const requested = watchRouteRequests(page);
    await page.goto("/en/work");
    await page.getByRole("region", { name: "Cookie notice" }).getByRole("button").click();
    const first = page.locator('main a[href^="/en/work/"]').first();
    const path = await first.getAttribute("href");
    const requestedCases = () => [...requested].filter((href) => href.startsWith("/en/work/"));
    expect(requestedCases()).toEqual([]);
    await page.locator('header a[lang="en"]').focus();
    const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(tab);
    await expect(first).toBeFocused();
    await expect.poll(requestedCases).toEqual([path]);
    await expect(page).toHaveURL("/en/work");
  });
});

test("Save-Data suppresses background and intent requests while links still open", async ({
  page,
  context,
}) => {
  await context.clearCookies({ name: "cookie_notice_closed" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: { saveData: true },
    });
  });
  await page.clock.install();
  const requested = watchRouteRequests(page);
  await page.goto("/en/about");
  await page.getByRole("region", { name: "Cookie notice" }).getByRole("button").click();
  const work = page.locator('main a[href="/en/work"]');
  await work.focus();
  await work.hover();
  // Advance past the idle and hover deadlines, including the timer fallback.
  await page.clock.runFor(1500);
  expect([...requested]).toEqual([]);

  await work.click();
  await expect(page).toHaveURL("/en/work");
  const first = page.locator('main a[href^="/en/work/"]').first();
  await first.scrollIntoViewIfNeeded();
  await expect(first).toBeInViewport();
  await first.focus();
  await page.clock.runFor(1500);
  expect([...requested]).toEqual(["/en/work"]);
});

test("marks only the latest tap while a slow navigation keeps the current page readable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let releaseWork = () => {};
  const workGate = new Promise<void>((resolve) => {
    releaseWork = resolve;
  });
  let releaseProjects = () => {};
  const projectsGate = new Promise<void>((resolve) => {
    releaseProjects = resolve;
  });
  await page.route(/\/en\/(work|projects)\?/, async (route) => {
    await (new URL(route.request().url()).pathname === "/en/work" ? workGate : projectsGate);
    await route.continue();
  });
  try {
    // The first background request signals that client navigation is available.
    // Its response stays blocked, so a real tap exercises the cold path.
    await Promise.all([page.waitForRequest(/\/en\/(work|projects)\?/), page.goto("/en/about")]);
    const main = page.locator("main");
    const heading = await main.locator("h1").innerText();
    const work = main.locator('a[href="/en/work"]');
    const projects = main.locator('a[href="/en/projects"]');
    const indicator = page.locator("[data-navigation-indicator]");
    await work.click();
    await expect(work).toHaveAttribute("data-navigation-pending", "true");
    await expect(main).toHaveAttribute("aria-busy", "true");
    await expect(indicator).toBeVisible();
    await expect(indicator).toHaveCSS("transform", "none");
    await expect(main.locator("h1")).toHaveText(heading);
    await expect(main.locator(":scope > div")).toHaveCSS("opacity", "1");

    await projects.click();
    await expect(work).not.toHaveAttribute("data-navigation-pending", "true");
    await expect(projects).toHaveAttribute("data-navigation-pending", "true");
    releaseWork();
    await expect(page).toHaveURL("/en/about");
    await expect(main.locator("h1")).toHaveText(heading);
    releaseProjects();
    await expect(page).toHaveURL("/en/projects");
    await expect(main).toHaveAttribute("aria-busy", "false");
    await expect(indicator).toHaveCount(0);
    await expect(page.locator('[data-navigation-pending="true"]')).toHaveCount(0);
  } finally {
    releaseWork();
    releaseProjects();
    await page.unrouteAll({ behavior: "ignoreErrors" });
  }
});
