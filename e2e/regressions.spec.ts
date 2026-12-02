import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3100";

test("publishes indexable, localized HTML for every canonical URL in the sitemap", async ({
  request,
  page,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const locations = await page.evaluate(
    (xml) =>
      Array.from(
        new DOMParser().parseFromString(xml, "text/xml").querySelectorAll("loc"),
        (el) => el.textContent
      ),
    await sitemap.text()
  );
  expect(locations).toHaveLength(32);
  expect(new Set(locations).size).toBe(locations.length);

  for (const location of locations) {
    const url = new URL(location);
    const [, lang, ...segments] = url.pathname.split("/");
    expect(url.origin).toBe("https://svitya.com");
    const response = await request.get(url.pathname, { maxRedirects: 0 });
    expect(response.status(), location).toBe(200);
    const metadata = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        return {
          lang: doc.documentElement.lang,
          canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
          robots: doc.querySelector('meta[name="robots"]')?.getAttribute("content"),
          alternates: Object.fromEntries(
            Array.from(doc.querySelectorAll("link[hreflang]"), (link) => [
              link.getAttribute("hreflang"),
              link.getAttribute("href"),
            ])
          ),
          currentNav: Array.from(doc.querySelectorAll("nav a[aria-current]"), (link) => [
            link.getAttribute("href"),
            link.getAttribute("aria-current"),
          ]),
          heading: doc.querySelector("h1")?.textContent,
          structuredData: Array.from(
            doc.querySelectorAll('script[type="application/ld+json"]'),
            (script) => JSON.parse(script.textContent)
          ),
        };
      },
      await response.text()
    );
    expect(metadata.lang).toBe(lang);
    expect(metadata.canonical).toBe(location);
    expect(metadata.currentNav).toEqual([
      [`/${lang}/${segments[0]}`, segments.length === 1 ? "page" : "location"],
    ]);
    expect(metadata.robots).toContain("index");
    expect(metadata.robots).not.toContain("noindex");
    const path = segments.join("/");
    const english = `https://svitya.com/en/${path}`;
    const russian = `https://svitya.com/ru/${path}`;
    expect(metadata.alternates).toEqual({ en: english, ru: russian, "x-default": english });
    expect(locations).toContain(english);
    expect(locations).toContain(russian);
    if (path === "about") {
      expect(metadata.structuredData).toContainEqual(
        expect.objectContaining({
          "@type": "ProfilePage",
          url: location,
          mainEntity: expect.objectContaining({ "@type": "Person", name: metadata.heading }),
        })
      );
    }
  }
});

test("preserves published case URLs and query strings with permanent locale-specific redirects", async ({
  request,
}) => {
  const moves = [
    ["work/national-mercantile-exchange", "work/namex"],
    ["work/lukoil-rnp-trading", "work/lukoilrnpt"],
    ["work/kalashnikov-group", "work/kalashnikov"],
    ["work/thomson-reuters", "work/thomsonreuters"],
    ["projects/mad-burglar-cat", "projects/madburglarcat"],
    ["activities/stroke-off", "activities/strokeoff"],
    ["activities/svitya-website", "activities/svityacom"],
  ];
  for (const lang of ["en", "ru"]) {
    for (const [previous, current] of moves) {
      const response = await request.get(`/${lang}/${previous}?ref=archive`, { maxRedirects: 0 });
      expect(response.status(), response.url()).toBe(308);
      expect(response.headers().location).toBe(`/${lang}/${current}?ref=archive`);
      expect((await request.head(`/${lang}/${current}`, { maxRedirects: 0 })).status()).toBe(200);
    }
    const missing = await request.get(`/${lang}/work/missing-case`, { maxRedirects: 0 });
    expect(missing.status()).toBe(404);
    expect(await missing.text()).toMatch(/<meta[^>]+content="noindex/);
  }
});

test("canonicalizes the host and fixed entry points while allowing locale negotiation", async ({
  request,
}) => {
  for (const path of ["/", "/ru/about", "/materials/projects/mappngo/faq-en.pdf", "/sitemap.xml"]) {
    const response = await request.get(`${path}?ref=shared`, {
      headers: { host: "www.svitya.com" },
      maxRedirects: 0,
    });
    expect(response.status(), path).toBe(308);
    expect(new URL(response.headers().location!).href).toBe(`https://svitya.com${path}?ref=shared`);
  }
  for (const [from, to] of [
    ["/ru", "/ru/about"],
    ["/en", "/en/about"],
    ["/index.html", "/"],
  ]) {
    const response = await request.get(`${from}?ref=archive`, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(`${to}?ref=archive`);
  }
  for (const [header, lang] of [
    ["ru", "ru"],
    ["en", "en"],
    ["*;q=1, en;q=0", "ru"],
  ] as const) {
    for (const [from, section] of [
      ["/", "about"],
      ["/projects", "projects"],
      ["/terminal", "terminal"],
    ]) {
      const response = await request.get(`${from}?ref=a&ref=b&empty=`, {
        headers: { "accept-language": header },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(`/${lang}/${section}?ref=a&ref=b&empty=`);
    }
  }
});

test("keeps historical image embeds and declares the preferred copies of duplicate PDFs", async ({
  request,
}) => {
  const base = "/materials/activities/strokeoff";
  const alias = await request.head(`${base}/first-banch.png`, { maxRedirects: 0 });
  expect(alias.status()).toBe(308);
  expect(alias.headers().location).toBe(`${base}/first-batch.png`);
  const image = await request.head(`${base}/first-batch.png`);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
  for (const pdf of [
    "madburglarcat/catalog.pdf",
    "mappngo/final-test-screens.pdf",
    "mappngo/final-test-screens-en.pdf",
  ]) {
    const original = await request.head(`/materials/originals/projects/${pdf}`);
    expect(original.status()).toBe(200);
    expect(original.headers().link).toBe(
      `<https://svitya.com/materials/projects/${pdf}>; rel="canonical"`
    );
    expect(original.headers()["content-disposition"]).toContain("filename*=");
  }
});

test("opens bookmarked section fragments in the selected language", async ({ page }) => {
  for (const lang of ["en", "ru"]) {
    for (const [hash, section] of [
      ["workExp", "work"],
      ["projectsExp", "projects"],
      ["otherExp", "activities"],
      ["/work", "work"],
    ]) {
      await page.goto(`/${lang}#${hash}`);
      await expect(page).toHaveURL(`${origin}/${lang}/${section}`);
    }
  }
});

test("applies the saved theme and displays fallback text with application scripts and fonts blocked", async ({
  context,
  page,
}) => {
  await context.addCookies([{ name: "theme", value: "dark", url: origin }]);
  await page.emulateMedia({ colorScheme: "light" });
  await page.route(/\.(?:js|woff2?|ttf)(?:\?|$)/, (route) => route.abort());
  await page.goto("/ru/about", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 21, 27)");
  await expect(page.locator("main h1")).toBeVisible();
  const displays = await page.evaluate(() =>
    [...document.fonts]
      .filter((font) => !font.family.includes("Fallback"))
      .map((font) => font.display)
  );
  expect(displays.length).toBeGreaterThan(0);
  expect(displays.every((display) => display === "swap")).toBe(true);
});

test("changes locale without reloading the document or losing a saved theme", async ({
  context,
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await context.addCookies([
    { name: "theme", value: "dark", url: origin },
    { name: "cookie_notice_closed", value: "1", url: origin },
  ]);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en/settings");
  await page.evaluate(() => {
    const browserWindow = window as Window & {
      localeSentinel?: boolean;
      themeScriptInsertions?: number;
    };
    browserWindow.localeSentinel = true;
    browserWindow.themeScriptInsertions = 0;
    // React only warns in development. Observe script insertions as well so
    // the same regression is caught against the production build in CI.
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (
            node instanceof Element &&
            (node.matches("#theme-init") || node.querySelector("#theme-init"))
          ) {
            browserWindow.themeScriptInsertions! += 1;
          }
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  });
  for (const language of ["ru", "en"]) {
    await page.locator(`header a[lang="${language}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`/${language}/settings$`));
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(() => (window as Window & { localeSentinel?: boolean }).localeSentinel)
    ).toBe(true);
  }
  expect(
    await page.evaluate(
      () => (window as Window & { themeScriptInsertions?: number }).themeScriptInsertions
    )
  ).toBe(0);
  expect(errors).toEqual([]);
});

for (const width of [1280, 390]) {
  test(`keeps the current page and menu together while navigation loads at ${width}px`, async ({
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
      await expect(page.locator("main > div")).toHaveCSS("opacity", "1");
      const menu = page.locator('summary[aria-controls="app-nav-list"]');
      if (width < 769) await menu.click();
      await page.locator('nav a[href="/en/work"]').click();
      await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
      await expect(page.locator("main h1")).toHaveText(originalHeading!);
      await expect(page.locator("main > div")).toHaveCSS("opacity", "1");
      await expect(page.locator('nav a[href="/en/about"]')).toHaveAttribute("aria-current", "page");
      if (width < 769) await expect(page.locator("header details")).toHaveJSProperty("open", true);
      release();
      await expect(page).toHaveURL(/\/en\/work$/);
      await expect(page.locator('nav a[href="/en/work"]')).toHaveAttribute("aria-current", "page");
      await expect(page.locator("main h1")).not.toHaveText(originalHeading!);
      await expect(page.locator("main > div")).toHaveCSS("animation-duration", "0.3s");
      await expect(page.locator('nav a[aria-current="page"]')).toHaveCSS(
        "text-decoration-line",
        "none"
      );
      if (width < 769) {
        await expect(page.locator("header details")).toHaveJSProperty("open", false);
        await page.goBack();
        await expect(page).toHaveURL(/\/en\/about$/);
        await expect(page.locator("header details")).toHaveJSProperty("open", false);
      }
    } finally {
      release();
    }
  });
}

for (const width of [320, 1280]) {
  test(`keeps gallery navigation below the full-width preview as text grows at ${width}px`, async ({
    context,
    page,
    request,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/ru/work/cheminsight", { waitUntil: "domcontentloaded" });
    const trigger = page.getByRole("link", { name: "ХимИнсайт: Полиэтилен", exact: true });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Закрыть окно" })).toBeFocused();
    await page.evaluate(() => document.fonts.ready);
    const materialImage = dialog.getByRole("img");
    await expect
      .poll(() =>
        materialImage.evaluate(
          (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
        )
      )
      .toBe(true);
    const image = await materialImage.locator("../..").boundingBox();
    const next = dialog.getByRole("button", { name: "Следующий материал" });
    const previous = dialog.getByRole("button", { name: "Предыдущий материал" });
    const modal = (await dialog.boundingBox())!;
    const controls = [(await previous.boundingBox())!, (await next.boundingBox())!] as const;
    for (const control of controls) {
      expect(control.width).toBe(56);
      expect(control.height).toBe(56);
      expect(control.y).toBeGreaterThanOrEqual(image!.y + image!.height);
      expect(control.x).toBeGreaterThanOrEqual(modal.x);
      expect(control.x + control.width).toBeLessThanOrEqual(modal.x + modal.width);
    }
    expect(controls[0].y).toBeCloseTo(controls[1].y, 0);
    expect(controls[0].x).toBeCloseTo(image!.x, 0);
    expect(controls[1].x + controls[1].width).toBeCloseTo(image!.x + image!.width, 0);
    const counter = dialog.locator('[aria-live="polite"]');
    await expect(counter).toHaveText("1 / 7");
    await expect(counter).toBeVisible();
    const download = dialog.getByRole("link", { name: "Скачать", exact: true });
    const pdf = await request.get((await download.getAttribute("href"))!);
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
    await dialog.locator("p").evaluate((description) => {
      description.textContent = `${description.textContent} `.repeat(20);
    });
    expect((await dialog.boundingBox())!.height).toBeGreaterThanOrEqual(modal.height);
    expect((await dialog.boundingBox())!.height).toBeLessThanOrEqual(844 - 32);
    for (const [button, before] of [
      [previous, controls[0]],
      [next, controls[1]],
    ] as const) {
      const after = (await button.boundingBox())!;
      expect(Math.abs(after.x - before.x)).toBeLessThan(1);
      const resizedImage = (await materialImage.locator("../..").boundingBox())!;
      expect(after.y).toBeGreaterThanOrEqual(resizedImage.y + resizedImage.height);
      await button.focus();
      await expect(button).toBeInViewport({ ratio: 1 });
      await expect(button).toBeVisible();
    }
    await next.click();
    await expect(dialog).toHaveAccessibleName("Полипропилен");
    await expect(dialog.locator('[aria-live="polite"]')).toHaveText("2 / 7");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("renders a localized themed 404 and a landscape social preview", async ({
  context,
  page,
  request,
}) => {
  await context.addCookies([{ name: "theme", value: "dark", url: origin }]);
  const response = await page.goto("/ru/work/missing");
  expect(response?.status()).toBe(404);
  await expect(page.locator("main h1")).toHaveText("Страница не найдена");
  await expect(page.locator('main a[href="/ru/about"]')).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const preview = await request.get("/og/ru/work/cheminsight");
  expect(preview.status()).toBe(200);
  expect(preview.headers()["content-type"]).toContain("image/png");
  const png = await preview.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("honors reduced motion on routes and navigation", async ({ context, page }) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: origin }]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/about");
  await page.locator('nav a[href="/en/work"]').click();
  await expect(page).toHaveURL(/\/en\/work$/);
  const durations = await page.evaluate(() => ({
    content: parseFloat(getComputedStyle(document.querySelector("main > div")!).animationDuration),
    menu: parseFloat(
      getComputedStyle(document.querySelector('nav a[aria-current="page"]')!, "::after")
        .transitionDuration
    ),
  }));
  expect(durations.content).toBeLessThan(0.001);
  expect(durations.menu).toBeLessThan(0.001);
});

for (const legacyChoice of ["granted", "denied"]) {
  test(`removes analytics and migrates the old ${legacyChoice} choice on a public hostname`, async ({
    context,
    page,
    baseURL,
  }) => {
    const testOrigin = "http://review.svitya.test";
    const externalRequests: string[] = [];
    await context.addCookies([
      { name: "analytics_consent", value: legacyChoice, url: testOrigin },
      { name: "_ym_uid", value: "123456789", domain: ".svitya.test", path: "/" },
      { name: "_ym_d", value: "123456789", url: testOrigin },
    ]);
    await context.route("**/*", async (route) => {
      const url = route.request().url();
      if (url.startsWith(`${testOrigin}/`)) {
        const response = await route.fetch({ url: url.replace(testOrigin, baseURL!) });
        await route.fulfill({ response });
      } else {
        externalRequests.push(url);
        await route.abort();
      }
    });
    async function expectNoAnalytics() {
      await expect(page.locator('script[src*="mc.yandex"]')).toHaveCount(0);
      expect(
        await page.evaluate(() => "ym" in window || "__svityaYandexInitialized" in window)
      ).toBe(false);
      expect(externalRequests).toEqual([]);
    }
    try {
      await page.goto(`${testOrigin}/en/about`);
      await expect(page.getByRole("region", { name: "Cookie notice" })).toHaveCount(0);
      await expect
        .poll(
          async () =>
            (await context.cookies(testOrigin)).find(({ name }) => name === "cookie_notice_closed")
              ?.value
        )
        .toBe("1");
      expect(
        (await context.cookies(testOrigin)).filter(
          ({ name }) => name === "analytics_consent" || name.startsWith("_ym_")
        )
      ).toEqual([]);
      await expectNoAnalytics();

      await page.locator('nav a[href="/en/work"]').click();
      await expect(page).toHaveURL(/\/en\/work$/);
      await page.locator('main a[href="/en/work/cheminsight"]').click();
      await expect(page).toHaveURL(/\/en\/work\/cheminsight$/);
      await expectNoAnalytics();
      await page.locator('nav a[href="/en/settings"]').click();
      await expect(page).toHaveURL(/\/en\/settings$/);
      await page.getByRole("button", { name: "Show cookie notice", exact: true }).click();
      const banner = page.getByRole("region", { name: "Cookie notice" });
      await expect(banner.getByRole("button")).toHaveCount(1);
      await banner.getByRole("button", { name: "Close", exact: true }).click();
      await expect(banner).toHaveCount(0);
      await expectNoAnalytics();
      for (const language of ["ru", "en"]) {
        await page.locator(`header a[lang="${language}"]`).first().click();
        await expect(page).toHaveURL(new RegExp(`/${language}/settings$`));
        await expectNoAnalytics();
      }
      await page.goto(`${testOrigin}/en/missing-page`);
      await expect(page.locator("main h1")).toHaveText("Page not found");
      await expectNoAnalytics();
    } finally {
      // Disposal cancels background fetches that may still be loading images.
      await context.unrouteAll({ behavior: "ignoreErrors" });
    }
  });
}
