import { expect, test, type Locator } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getDownloadFilename } from "../src/utils/downloads";
import { expectSuggestedFilename } from "./helpers/downloads";

test.describe("server-rendered gallery captions", () => {
  test.use({ javaScriptEnabled: false });

  test("provides the description next to the sales infographic in both languages", async ({
    page,
  }) => {
    for (const [locale, caption] of [
      ["ru", "способах доставки и доле возвратов"],
      ["en", "bestsellers, delivery methods and return rate"],
    ] as const) {
      await page.goto(`/${locale}/projects/madburglarcat`);
      const card = page.locator('article:has(a[href*="sales-summary"])');
      await expect(card.locator("p")).toContainText(caption);
      await expect(card.locator("p")).toBeVisible();
    }
  });
});

const materialExamples = [
  {
    type: "document",
    path: "work/cheminsight",
    href: "/materials/work/cheminsight/polyethylene.pdf",
    title: { ru: "Полиэтилен", en: "Polyethylene" },
    active: [true, true, false],
  },
  {
    type: "photo",
    path: "activities/strokeoff",
    href: "/materials/activities/strokeoff/first-batch.pdf",
    title: {
      ru: "Первая партия перцовки",
      en: "First batch of chili-infused vodka",
    },
    active: [true, true, false],
  },
  {
    type: "article",
    path: "work/thomsonreuters",
    href: "/materials/work/thomsonreuters/russian-steel-demand-2017.pdf",
    sourceUrl: "https://www.reuters.com/article/business/-17--idUSKBN1611FE/",
    title: {
      ru: "Металлурги ждут подъёма спроса на сталь в РФ в 2017 году на фоне роста экономики",
      en: "Russian steelmakers expect steel demand to rebound in 2017 as economy grows",
    },
    active: [true, true, true],
  },
  {
    type: "website",
    path: "projects/venivi",
    href: "/materials/projects/venivi/retro-homepage.pdf",
    title: { ru: "Главная страница сайта", en: "Website homepage" },
    active: [true, true, false],
  },
  {
    type: "diagram",
    path: "projects/madburglarcat",
    href: "/materials/projects/madburglarcat/order-process.png",
    enHref: "/materials/projects/madburglarcat/order-process-en.png",
    title: {
      ru: "BPMN-модель процессов Mad Burglar Cat",
      en: "BPMN model of Mad Burglar Cat’s operations",
    },
    active: [true, true, false],
  },
] as const;

const labels = {
  ru: ["Скачать", "Открыть оригинал", "Перейти по ссылке"],
  en: ["Download", "Open original", "Visit link"],
} as const;

const mappngoMaterials = {
  ru: [
    {
      title: "Тестовые экраны",
      file: "final-test-screens.pdf",
      image: "final-test-screens-preview",
      url: undefined,
    },
    {
      title: "Шаблон наклеек",
      file: "souvenir-sticker.pdf",
      image: "souvenir-sticker-preview",
      url: undefined,
    },
    {
      title: "Архивная главная страница",
      file: "homepage-ru.pdf",
      image: "homepage-ru-preview",
      url: undefined,
    },
    {
      title: "Архивные вопросы и ответы",
      file: "faq-ru.pdf",
      image: "faq-ru-preview",
      url: undefined,
    },
  ],
  en: [
    {
      title: "Test screens",
      file: "final-test-screens-en.pdf",
      image: "final-test-screens-en-preview",
      url: undefined,
    },
    {
      title: "Sticker template",
      file: "souvenir-sticker.pdf",
      image: "souvenir-sticker-preview",
      url: undefined,
    },
    {
      title: "Archived website homepage",
      file: "homepage-en.pdf",
      image: "homepage-en-preview",
      url: undefined,
    },
    {
      title: "Archived questions and answers",
      file: "faq-en.pdf",
      image: "faq-en-preview",
      url: undefined,
    },
  ],
} as const;

for (const [language, title, downloadImageLabel] of [
  ["ru", "Дизайн svitya.com", "Скачать изображение"],
  ["en", "svitya.com design", "Download image"],
] as const) {
  test(`provides the Svitya.com Figma material in ${language}`, async ({
    context,
    page,
    baseURL,
    browserName,
  }) => {
    const directory = "/materials/activities/svityacom";
    const file = `${directory}/svitya-com-design.fig`;
    const image = `${directory}/svitya-com-design.png`;
    const figma = "https://www.figma.com/design/Xr6HM7fEmdumbRfVlaFVld/?node-id=400-48";
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.goto(`/${language}/activities/svityacom`);
    const gallery = page.locator('section[aria-labelledby="company-materials-title"]');
    const preview = gallery.getByRole("link", { name: `Svitya.com: ${title}` });
    await expect(gallery.getByRole("link")).toHaveCount(1);
    await expect(preview.locator("img")).toHaveAttribute("src", /svitya-com-design-preview/);
    await expect(preview).toHaveAttribute("href", file);
    await preview.click();

    const dialog = page.getByRole("dialog", { name: title });
    await expect(dialog.locator("img")).toHaveAttribute("src", /svitya-com-design-preview/);
    await expect(materialActionLink(dialog, labels[language][2])).toHaveAttribute("href", figma);
    const downloads = [
      [materialActionLink(dialog, labels[language][0]), file, "application/octet-stream"],
      [dialog.getByRole("link", { name: downloadImageLabel, exact: true }), image, "image/png"],
    ] as const;
    for (const [link, path, contentType] of downloads) {
      const filename = getDownloadFilename(path);
      await expect(link).toHaveAttribute("href", path);
      await expect(link).toHaveAttribute("download", filename);
      const response = await page.request.head(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe(contentType);

      const downloadPromise = page.waitForEvent("download");
      await link.click();
      const download = await downloadPromise;
      expectSuggestedFilename(download, filename, browserName);
      const contents = await readFile((await download.path())!);
      expect(contents.length).toBe(Number(response.headers()["content-length"]));
      await download.delete();
    }
  });
}

function materialActionLink(dialog: Locator, label: string) {
  return dialog
    .getByRole("link", { name: label, exact: true })
    .and(dialog.locator(".button-control"));
}

async function measureModalLayout(dialog: Locator) {
  return dialog.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const preview = element
      .querySelector("img")!
      .parentElement!.parentElement!.getBoundingClientRect();
    const description = element.querySelector("p")!.getBoundingClientRect();
    const actions = element
      .querySelector(".button-control")!
      .parentElement!.getBoundingClientRect();
    return {
      modalWidth: bounds.width,
      previewWidth: preview.width,
      contentInset: description.left - bounds.left,
      contentWidth: description.width,
      actionsInset: actions.left - bounds.left,
      actionsWidth: actions.width,
    };
  });
}

for (const language of ["ru", "en"] as const) {
  const materials = materialExamples.map((material) => ({
    ...material,
    href: language === "en" && "enHref" in material ? material.enHref : material.href,
  }));

  test(`provides four ${language} MappNgo materials with matching images and PDFs without external links`, async ({
    context,
    page,
    baseURL,
    browserName,
  }, testInfo) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.goto(`/${language}/projects/mappngo`);
    await expect(page.locator('main a[href^="https://www.mappngo.com"]')).toHaveCount(0);
    const previews = page.locator('main a[href^="/materials/projects/mappngo/"]');
    await expect(previews).toHaveCount(4);
    for (const [index, material] of mappngoMaterials[language].entries()) {
      const preview = previews.nth(index);
      const href = `/materials/projects/mappngo/${material.file}`;
      await expect(preview).toHaveAttribute("href", href);
      await expect(preview.locator("img")).toHaveAttribute("src", new RegExp(material.image));
      await preview.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toHaveAccessibleName(material.title);
      await expect(dialog.locator("img")).toHaveAttribute("src", new RegExp(material.image));
      await expect
        .poll(() =>
          dialog
            .locator("img")
            .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)
        )
        .toBe(true);
      await expect(dialog.locator(".button-control .button-label")).toHaveText([
        labels[language][1],
        labels[language][0],
      ]);
      await expect(materialActionLink(dialog, labels[language][1])).toHaveAttribute("href", href);
      if (material.url) {
        await expect(materialActionLink(dialog, labels[language][2])).toHaveAttribute(
          "href",
          material.url
        );
      } else {
        await expect(
          dialog.getByRole("button", { name: labels[language][2], exact: true })
        ).toHaveCount(0);
      }
      const link = materialActionLink(dialog, labels[language][0]);
      await expect(link).toHaveAttribute("download", getDownloadFilename(href));
      const downloadPromise = page.waitForEvent("download");
      await link.click();
      const download = await downloadPromise;
      expectSuggestedFilename(download, getDownloadFilename(href), browserName);
      const downloaded = await readFile((await download.path())!);
      const source = await readFile(join(process.cwd(), "public", href));
      expect(downloaded.subarray(0, 5).toString()).toBe("%PDF-");
      expect(createHash("sha256").update(downloaded).digest("hex")).toBe(
        createHash("sha256").update(source).digest("hex")
      );
      await download.delete();
      if (index === 0)
        await dialog.screenshot({
          path: testInfo.outputPath(`mappngo-${language}-test-screens.png`),
        });
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(preview).toBeFocused();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await previews.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCSS("opacity", "1");
    await expect(dialog.locator('[aria-live="polite"]')).toHaveText(`1 / 4`);
    const modifiersPassThrough = await dialog.evaluate((element) =>
      ["altKey", "ctrlKey", "metaKey", "shiftKey"].every((modifier) =>
        element.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowRight",
            bubbles: true,
            cancelable: true,
            [modifier]: true,
          })
        )
      )
    );
    expect(modifiersPassThrough).toBe(true);
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toHaveAccessibleName(mappngoMaterials[language][1].title);
    await page.keyboard.press("ArrowLeft");
    await expect(dialog).toHaveAccessibleName(mappngoMaterials[language][0].title);
    await expect(dialog.locator("img")).toHaveAttribute(
      "src",
      new RegExp(mappngoMaterials[language][0].image)
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false
    );
  });

  for (const material of materials) {
    test(`shows only available actions for the ${language} ${material.type} material`, async ({
      context,
      page,
      baseURL,
    }) => {
      await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
      await page.goto(`/${language}/${material.path}`);
      await page.locator(`main a[href="${material.href}"]`).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toHaveCSS("opacity", "1");
      await expect(dialog).toHaveAccessibleName(material.title[language]);
      const actions = dialog.locator(".button-control");
      await expect(actions).toHaveCount(material.active.filter(Boolean).length);
      await expect(actions.locator(".button-label")).toHaveText([
        labels[language][1],
        labels[language][0],
        ...(material.active[2] ? [labels[language][2]] : []),
      ]);

      for (const [index, label] of labels[language].entries()) {
        if (material.active[index]) {
          await expect(materialActionLink(dialog, label)).toHaveAttribute(
            "href",
            index === 2 && "sourceUrl" in material ? material.sourceUrl : material.href
          );
        } else {
          await expect(materialActionLink(dialog, label)).toHaveCount(0);
          await expect(dialog.getByRole("button", { name: label, exact: true })).toHaveCount(0);
        }
      }

      const lastAction = dialog.getByRole("link").last();
      await lastAction.focus();
      await page.keyboard.press("Tab");
      const close = dialog.getByRole("button", {
        name: language === "ru" ? "Закрыть окно" : "Close window",
      });
      await expect(close).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(lastAction).toBeFocused();

      if (material.active[0]) {
        const downloadLink = materialActionLink(dialog, labels[language][0]);
        const downloadPromise = page.waitForEvent("download");
        await downloadLink.click();
        const download = await downloadPromise;
        const downloaded = await readFile((await download.path())!);
        const source = await readFile(join(process.cwd(), "public", material.href));
        expect(createHash("sha256").update(downloaded).digest("hex")).toBe(
          createHash("sha256").update(source).digest("hex")
        );
        await expect(page).toHaveURL(`/${language}/${material.path}`);
        await download.delete();

        const openWindow = materialActionLink(dialog, labels[language][1]);
        await expect(openWindow).toHaveAttribute("target", "_blank");
        await expect(openWindow).toHaveAttribute("rel", "noopener noreferrer");
        await expect(openWindow).not.toHaveAttribute("download");
        if (material.href.endsWith(".png")) {
          const modalImage = dialog.getByRole("img");
          await expect
            .poll(() =>
              modalImage.evaluate((img: HTMLImageElement) =>
                img.complete && img.naturalWidth > 0
                  ? new URL(img.currentSrc).searchParams.get("url")
                  : null
              )
            )
            .toBe(material.href);
          const popupPromise = context.waitForEvent("page");
          await openWindow.click();
          const popup = await popupPromise;
          await expect(popup).toHaveURL(material.href);
          await expect(popup.locator("img")).toBeVisible();
          await popup.close();
        }
      }
      if ("sourceUrl" in material) {
        await context.route(material.sourceUrl, (route) =>
          route.fulfill({ contentType: "text/html", body: "<h1>External material</h1>" })
        );
        const popupPromise = context.waitForEvent("page");
        await materialActionLink(dialog, labels[language][2]).click();
        const popup = await popupPromise;
        await expect(popup).toHaveURL(material.sourceUrl);
        await expect(popup.getByRole("heading", { name: "External material" })).toBeVisible();
        await popup.close();
      }
      await expect(dialog).toHaveAccessibleName(material.title[language]);
    });
  }

  test(`provides all five ${language} Reuters articles with matching PDFs and original links`, async ({
    context,
    page,
    request,
    baseURL,
  }, testInfo) => {
    const articles = [
      ["russian-steel-demand-2017", "https://www.reuters.com/article/business/-17--idUSKBN1611FE/"],
      ["russian-steel-discounts", "https://forbes.kz/news/newsid_139809"],
      ["port-hedland-cyclone-joyce", "https://jp.reuters.com/article/markets/--idUSL8N1P63ZK/"],
      ["moscow-renovation-steel", "https://forbes.kz/news/newsid_146758"],
      [
        "iron-ore-price-forecast-2017",
        "https://www.reuters.com/article/markets/currencies/iron-ore-price-to-average-55t-in-2017-idUSKBN1441B7/",
      ],
    ] as const;
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.goto(`/${language}/work/thomsonreuters`);
    const previews = page.locator('main a[href^="/materials/work/thomsonreuters/"]');
    await expect(previews).toHaveCount(articles.length);
    await previews.first().click();
    const dialog = page.getByRole("dialog");
    const next = dialog.getByRole("button", {
      name: language === "ru" ? "Следующий материал" : "Next material",
      exact: true,
    });
    for (const [index, [slug, sourceUrl]] of articles.entries()) {
      await expect(next).toHaveAttribute("aria-disabled", "false");
      const href = `/materials/work/thomsonreuters/${slug}.pdf`;
      await expect(materialActionLink(dialog, labels[language][0])).toHaveAttribute("href", href);
      await expect(materialActionLink(dialog, labels[language][1])).toHaveAttribute("href", href);
      await expect(materialActionLink(dialog, labels[language][2])).toHaveAttribute(
        "href",
        sourceUrl
      );
      await expect(dialog.locator(".button-control")).toHaveCount(3);
      await expect(dialog.getByRole("button", { disabled: true })).toHaveCount(0);
      await expect(dialog.locator('[aria-live="polite"]')).toHaveText(`${index + 1} / 5`);
      await expect
        .poll(() =>
          dialog
            .locator("img")
            .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)
        )
        .toBe(true);
      const pdf = await request.get(href);
      expect(pdf.status()).toBe(200);
      expect(pdf.headers()["content-type"]).toContain("application/pdf");
      expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
      if (index < articles.length - 1) {
        await page.keyboard.press("ArrowRight");
      }
    }
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(previews.first()).toBeFocused();
    await page.locator('section[aria-labelledby="company-materials-title"]').screenshot({
      path: testInfo.outputPath("reuters-materials-gallery.png"),
    });
  });

  test(`switches language and opens the localized materials in the ${language} Mad Burglar Cat gallery`, async ({
    context,
    page,
    request,
    baseURL,
    browserName,
  }, testInfo) => {
    const suffix = language === "en" ? "-en" : "";
    const salesSummary = `sales-summary${suffix}.pdf`;
    const productRange = `product-range${suffix}.png`;
    const orderProcess = `order-process${suffix}.png`;
    const designUrl = "https://www.figma.com/design/WRjTYVLXG4GVMLZI5dN1Pj/?node-id=2-2";
    const materials = [
      salesSummary,
      productRange,
      orderProcess,
      designUrl,
      "trademark-certificate-1222341.pdf",
    ];
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    await page.goto(`/${language === "en" ? "ru" : "en"}/projects/madburglarcat`);
    await page.locator(`header a[lang="${language}"]`).click();
    await expect(page).toHaveURL(`/${language}/projects/madburglarcat`);
    await expect(page.locator('main a[href^="https://madburglarcat.ru"]')).toHaveCount(0);
    const gallery = page.locator('section[aria-labelledby="company-materials-title"]');
    const previews = gallery.getByRole("link");
    const materialCount = materials.length;
    await expect(previews).toHaveCount(materialCount);
    await previews.first().click();
    const dialog = page.getByRole("dialog");
    for (const [index, file] of materials.entries()) {
      if (index > 0) await page.keyboard.press("ArrowRight");
      const preview = previews.nth(index);
      await expect(dialog.locator('[aria-live="polite"]')).toHaveText(
        `${index + 1} / ${materialCount}`
      );
      if (file === designUrl) {
        const designTitle = language === "ru" ? "Дизайн сайта в Figma" : "Website design in Figma";
        await expect(preview).toHaveAttribute("href", designUrl);
        await expect(preview.locator("img")).toHaveAttribute("src", /store-design-preview/);
        await expect(dialog).toHaveAccessibleName(designTitle);
        await expect(dialog.locator("img")).toHaveAttribute("src", /store-design-preview/);
        await expect(dialog.locator(".button-control")).toHaveCount(1);
        const designLink = materialActionLink(dialog, labels[language][1]);
        await expect(designLink).toHaveAttribute("href", designUrl);
        await expect(designLink).toHaveAttribute("target", "_blank");
        await context.route(designUrl, (route) =>
          route.fulfill({ contentType: "text/html", body: "" })
        );
        const popupPromise = page.waitForEvent("popup");
        await designLink.click();
        const popup = await popupPromise;
        await expect(popup).toHaveURL(designUrl);
        await popup.close();
        continue;
      }
      const href = `/materials/projects/madburglarcat/${file}`;
      await expect(preview).toHaveAttribute("href", href);
      const [downloadLabel, openLabel, sourceLabel] = labels[language];
      const downloadLink = materialActionLink(dialog, downloadLabel);
      await expect(downloadLink).toHaveAttribute("href", href);
      await expect(materialActionLink(dialog, openLabel)).toHaveAttribute("href", href);
      await expect(materialActionLink(dialog, sourceLabel)).toHaveCount(0);
      await expect(dialog.getByRole("button", { name: sourceLabel, exact: true })).toHaveCount(0);
      await expect(dialog.locator(".button-control")).toHaveCount(2);
      await expect(dialog.getByRole("button", { disabled: true })).toHaveCount(0);
      await expect
        .poll(() =>
          dialog
            .locator("img")
            .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)
        )
        .toBe(true);
      const response = await request.get(href);
      expect(response.status()).toBe(200);
      if (file.endsWith(".pdf")) {
        expect(response.headers()["content-type"]).toContain("application/pdf");
        expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
      } else {
        expect(response.headers()["content-type"]).toContain("image/png");
      }
      if (file === salesSummary || file === orderProcess || file === productRange) {
        const basename = file.slice(0, -4);
        await expect(preview.locator("img")).toHaveAttribute(
          "src",
          new RegExp(`${basename}-preview`)
        );
        await expect(dialog.locator("img")).toHaveAttribute("src", new RegExp(`${basename}\\.png`));
      }
      if (file === productRange) {
        await expect(dialog).toHaveAccessibleName(
          language === "ru" ? "Товарная сетка" : "Product range"
        );
        const image = dialog.locator("img");
        await expect(image).toHaveAttribute("srcset", /\s\d+w/);
        const candidate = await image.evaluate((element: HTMLImageElement) =>
          new URL(element.currentSrc).searchParams.get("url")
        );
        expect(candidate).toBe(href);
      }
      if (file === productRange || file === salesSummary) {
        const downloadPromise = page.waitForEvent("download");
        await downloadLink.click();
        const download = await downloadPromise;
        expectSuggestedFilename(download, getDownloadFilename(href), browserName);
        const downloaded = await readFile((await download.path())!);
        expect(downloaded.equals(await readFile(join(process.cwd(), "public", href)))).toBe(true);
        await download.delete();
      }
      if (file === "trademark-certificate-1222341.pdf") {
        await expect(dialog).toHaveAccessibleName(
          language === "ru" ? "Свидетельство на товарный знак" : "Trademark certificate"
        );
        await expect(dialog.locator("p")).toContainText(
          language === "ru" ? "Роспатента" : "Rospatent"
        );
        const downloadPromise = page.waitForEvent("download");
        await materialActionLink(dialog, labels[language][0]).click();
        const download = await downloadPromise;
        const downloaded = await readFile((await download.path())!);
        const source = await readFile(join(process.cwd(), "public", href));
        expect(createHash("sha256").update(downloaded).digest("hex")).toBe(
          createHash("sha256").update(source).digest("hex")
        );
        await download.delete();
        await dialog.screenshot({
          path: testInfo.outputPath("madburglarcat-trademark-material.png"),
        });
        await page.setViewportSize({ width: 320, height: 568 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
          false
        );
        // Move focus off the download link before checking its mobile scroll behavior.
        await dialog
          .getByRole("button", {
            name: language === "ru" ? "Закрыть окно" : "Close window",
          })
          .focus();
        await materialActionLink(dialog, labels[language][0]).focus();
        await expect(materialActionLink(dialog, labels[language][0])).toBeInViewport({ ratio: 1 });
        await dialog.screenshot({
          path: testInfo.outputPath("madburglarcat-trademark-mobile.png"),
        });
        await page.setViewportSize({ width: 1280, height: 720 });
      }
      if (file === salesSummary) {
        await expect(dialog).toHaveAccessibleName(
          language === "ru" ? "Итоги продаж за 2024–2026 годы" : "Sales summary, 2024–2026"
        );
        await expect(materialActionLink(dialog, labels[language][1])).toHaveAttribute(
          "target",
          "_blank"
        );
        const imagePath = `/materials/projects/madburglarcat/sales-summary${suffix}.png`;
        const image = dialog.getByRole("link", {
          name: language === "ru" ? "Скачать изображение" : "Download image",
        });
        await expect(image).toHaveAttribute("href", imagePath);
        await expect(image).toHaveAttribute("download", getDownloadFilename(imagePath));
        const downloadPromise = page.waitForEvent("download");
        await image.click();
        const download = await downloadPromise;
        const downloaded = await readFile((await download.path())!);
        expect(downloaded.equals(await readFile(join(process.cwd(), "public", imagePath)))).toBe(
          true
        );
        await download.delete();
      }
    }
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(previews.first()).toBeFocused();
    await page.locator('section[aria-labelledby="company-materials-title"]').screenshot({
      path: testInfo.outputPath("madburglarcat-materials-gallery.png"),
    });
  });

  test(`uses consistent modal dimensions and one desktop action row for all ${language} materials`, async ({
    context,
    page,
    baseURL,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    for (const [width, height] of [
      [1024, 600],
      [1280, 720],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      let reference: Awaited<ReturnType<typeof measureModalLayout>> | undefined;
      for (const material of materials) {
        await page.goto(`/${language}/${material.path}`);
        await page.evaluate(() => document.fonts.ready);
        await page.locator(`main a[href="${material.href}"]`).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toHaveCSS("opacity", "1");
        const layout = await measureModalLayout(dialog);
        if (reference) {
          expect(layout.modalWidth).toBe(reference.modalWidth);
          expect(Math.abs(layout.previewWidth - reference.previewWidth)).toBeLessThanOrEqual(16);
          expect(layout.contentInset).toBe(reference.contentInset);
          expect(layout.actionsInset).toBe(layout.contentInset);
        } else reference = layout;

        const buttons = await dialog.locator(".button-control").evaluateAll((actions) =>
          actions.map((action) => {
            const bounds = action.getBoundingClientRect();
            return { left: bounds.left, right: bounds.right, top: bounds.top };
          })
        );
        for (const button of buttons) {
          expect(button.top).toBeCloseTo(buttons[0]!.top, 0);
          expect(button.left).toBeGreaterThanOrEqual(0);
          expect(button.right).toBeLessThanOrEqual(width);
        }
        expect(buttons[1]!.left).toBeGreaterThan(buttons[0]!.right);
        if (buttons[2]) expect(buttons[2].left).toBeGreaterThan(buttons[1]!.right);
      }
    }
  });

  test(`fits all ${language} material actions on narrow screens`, async ({
    context,
    page,
    baseURL,
  }) => {
    await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 568 });
      let reference: Awaited<ReturnType<typeof measureModalLayout>> | undefined;
      for (const material of materials) {
        await page.goto(`/${language}/${material.path}`);
        await page.locator(`main a[href="${material.href}"]`).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toHaveCSS("opacity", "1");
        await page.evaluate(() => document.fonts.ready);
        const layout = await measureModalLayout(dialog);
        if (reference) {
          expect(layout.modalWidth).toBe(reference.modalWidth);
          expect(Math.abs(layout.previewWidth - reference.previewWidth)).toBeLessThanOrEqual(16);
          expect(layout.contentInset).toBe(reference.contentInset);
          expect(layout.actionsInset).toBe(layout.contentInset);
        } else reference = layout;
        const overflowingActions = await dialog.locator(".button-control").evaluateAll((actions) =>
          actions.flatMap((action) => {
            const bounds = action.getBoundingClientRect();
            const label = action.querySelector("span")!.getBoundingClientRect();
            return bounds.left < 0 ||
              bounds.right > innerWidth ||
              label.left < bounds.left ||
              label.right > bounds.right ||
              label.top < bounds.top ||
              label.bottom > bounds.bottom
              ? [action.textContent]
              : [];
          })
        );
        expect(overflowingActions, `${material.type} at ${width}px`).toEqual([]);
        for (const action of await dialog.locator("a:not([aria-label])").all()) {
          await action.focus();
          await expect(action).toBeFocused();
          await expect(action).toBeInViewport({ ratio: 1 });
        }
        await page.keyboard.press("Tab");
        await expect(dialog.getByRole("button", { name: /Закрыть|Close/ })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(dialog.getByRole("link").last()).toBeFocused();
        await expect(dialog.getByRole("link").last()).toBeInViewport({ ratio: 1 });
      }
    }
  });
}

test("selects matching MappNgo material assets after changing the site language", async ({
  context,
  page,
  baseURL,
}) => {
  await context.addCookies([{ name: "cookie_notice_closed", value: "1", url: baseURL! }]);
  let currentLanguage = "ru";
  await page.goto("/ru/projects/mappngo");
  for (const language of ["en", "ru"] as const) {
    await page.goto(`/${currentLanguage}/settings`);
    await page.locator(`header a[lang="${language}"]`).click();
    await expect(page).toHaveURL(`/${language}/settings`);
    await page.locator(`nav a[href="/${language}/projects"]`).click();
    await page.locator(`main a[href="/${language}/projects/mappngo"]`).click();
    await expect(page).toHaveURL(`/${language}/projects/mappngo`);
    const previews = page.locator('main a[href^="/materials/projects/mappngo/"]');
    await expect(previews).toHaveCount(4);
    for (const [index, material] of mappngoMaterials[language].entries()) {
      await expect(previews.nth(index)).toHaveAttribute(
        "href",
        `/materials/projects/mappngo/${material.file}`
      );
      await expect(previews.nth(index).locator("img")).toHaveAttribute(
        "src",
        new RegExp(material.image)
      );
    }
    await previews.nth(2).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAccessibleName(mappngoMaterials[language][2].title);
    await expect(
      dialog.getByRole("button", { name: labels[language][2], exact: true })
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    currentLanguage = language;
  }
});

test("downloads the matching MappNgo language version when application scripts fail", async ({
  page,
  browserName,
}) => {
  await page.route(/\.js(?:\?|$)/, (route) => route.abort());
  for (const language of ["ru", "en"] as const) {
    await page.goto(`/${language}/projects/mappngo`);
    await expect(page.locator('main a[href^="https://www.mappngo.com"]')).toHaveCount(0);
    const previews = page.locator('main a[download][href^="/materials/projects/mappngo/"]');
    await expect(previews).toHaveCount(4);
    for (const [index, material] of mappngoMaterials[language].entries()) {
      await expect(previews.nth(index)).toHaveAttribute(
        "href",
        `/materials/projects/mappngo/${material.file}`
      );
      await expect(previews.nth(index)).toHaveAttribute(
        "download",
        getDownloadFilename(`/materials/projects/mappngo/${material.file}`)
      );
    }
    const downloadPromise = page.waitForEvent("download");
    await previews.first().click();
    const download = await downloadPromise;
    expectSuggestedFilename(
      download,
      getDownloadFilename(`/materials/projects/mappngo/${mappngoMaterials[language][0].file}`),
      browserName
    );
    const downloaded = await readFile((await download.path())!);
    const source = await readFile(
      join(process.cwd(), "public/materials/projects/mappngo", mappngoMaterials[language][0].file)
    );
    expect(createHash("sha256").update(downloaded).digest("hex")).toBe(
      createHash("sha256").update(source).digest("hex")
    );
    await download.delete();
    await expect(page).toHaveURL(`/${language}/projects/mappngo`);
  }
});
