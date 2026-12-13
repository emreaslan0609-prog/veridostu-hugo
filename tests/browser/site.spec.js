import { test, expect } from "@playwright/test";

const home = "/veridostu-hugo/";

test.beforeEach(async ({ context }) => {
  await context.route(/^https:\/\//, (route) =>
    route.fulfill({ status: 204, body: "" }),
  );
});

test("search button keeps queries local and Turkish text filters the catalog", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(home);
  await expect(page.locator(".url-card:visible")).toHaveCount(812);
  await page
    .getByRole("searchbox", { name: "Araç adı veya kullanım alanı" })
    .fill("sohbet");
  await page.getByRole("button", { name: "Ara", exact: true }).click();
  await expect(page).toHaveURL(/veridostu-hugo\/\?q=sohbet$/);
  await expect(page.locator("#vd-count")).toContainText("araç bulundu");
  expect(await page.locator(".url-card:visible").count()).toBeGreaterThan(0);
  expect(await page.locator(".url-card:visible").count()).toBeLessThan(812);
  expect(page.url()).not.toContain("undefined");
  await page.reload();
  await expect(page.locator("#search-text")).toHaveValue("sohbet");
  await page.locator("#search-text").fill("zzzxxyynotfound");
  await expect(page.locator("#vd-empty")).toBeVisible();
  await page.getByRole("button", { name: "Aramayı temizle" }).click();
  await expect(page.locator(".url-card:visible")).toHaveCount(812);
  expect(errors).toEqual([]);
});

test("about links reach the homepage, catalog and free tools under the deployment subpath", async ({
  page,
}) => {
  await page.goto(home + "about/");
  await expect(page.locator("h1")).toHaveText("Hakkımızda");
  await page
    .locator(".vd-top-nav")
    .getByRole("link", { name: "Ana Sayfa", exact: true })
    .click();
  await expect(page).toHaveURL(/veridostu-hugo\/$/);
  await page.goto(home + "about/");
  await page
    .locator(".vd-top-nav")
    .getByRole("link", { name: "Araçlar", exact: true })
    .click();
  await expect(page.locator("#vd-tools")).toBeVisible();
  await expect(page).toHaveURL(/#vd-tools$/);
  await expect(
    page.locator("#vd-tabs").getByRole("link", { name: /Ücretsiz Araçlar/ }),
  ).toHaveAttribute("href", "https://tools.veridostu.com/");
  await expect(
    page.locator('#footer-tools a[title="bilgi@veridostu.com"]'),
  ).toHaveAttribute("href", "mailto:bilgi@veridostu.com");
});

test("sidebar opens without layout animation without resizing the catalog and supports escape", async ({
  page,
}) => {
  await page.goto(home);
  const content = page.locator(".main-content");
  const before = await content.boundingBox();
  const toggle = page.getByRole("button", {
    name: "Yan menüyü aç",
    exact: true,
  });
  await toggle.click();
  await expect(page.locator("#sidebar")).toHaveClass(/is-open/);
  const after = await content.boundingBox();
  expect(after.width).toBe(before.width);
  const transition = await page
    .locator("#sidebar")
    .evaluate((node) => getComputedStyle(node).transitionProperty);
  expect(transition).toBe("clip-path");
  await page.locator("#vd-categories-toggle").click();
  await expect(page.locator("#vd-category-links")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#vd-menu-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(page.locator("#vd-menu-toggle")).toBeFocused();
});

test("sidebar links open model, price and glossary tabs from internal pages", async ({
  page,
}) => {
  await page.goto(home + "about/");
  await page.locator("#vd-menu-toggle").click();
  await page.locator('#sidebar a[data-section="vd-glossary"]').click();
  await expect(page.locator("#vd-glossary")).toBeVisible();
  await expect(page.locator("#vd-tools")).toBeHidden();
  await page.locator('#vd-tabs button[data-section="vd-models"]').click();
  await expect(page.locator("#vd-models")).toBeVisible();
  await expect(page.locator("#vd-glossary")).toBeHidden();
  await page.locator('#vd-tabs button[data-section="vd-prices"]').click();
  await expect(page.locator("#vd-prices")).toBeVisible();
  await page.locator('.vd-top-nav a[data-section="vd-tools"]').click();
  await expect(page.locator("#vd-tools")).toBeVisible();
  await expect(page.locator("#vd-prices")).toBeHidden();
});

test("tool cards expose stable detail URLs, schema, official site and correction form", async ({
  page,
}) => {
  await page.goto(home);
  await page.locator(".vd-card-detail").first().click();
  await expect(page).toHaveURL(/\/araclar\/chatgpt-[a-f0-9]{8}\/$/);
  await expect(page.locator("h1")).toHaveText("ChatGPT");
  await expect(
    page.getByRole("link", { name: "ChatGPT resmi sitesine git ↗" }),
  ).toHaveAttribute("href", "https://chatgpt.com/");
  const schema = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(
    schema
      .map(JSON.parse)
      .some((item) => item["@type"] === "SoftwareApplication"),
  ).toBe(true);
  await page
    .getByRole("link", { name: "Bu araç için düzeltme önerin." })
    .click();
  await expect(page.locator('[name="tool_name"]')).toHaveValue("ChatGPT");
  await expect(page.locator('[name="tool_url"]')).toHaveValue(
    "https://chatgpt.com/",
  );
  await expect(page.locator('[name="request_type"]')).toHaveValue(
    "Mevcut araç bilgisini düzeltme",
  );
});

for (const kind of ["arac-ekle", "sponsorlu-listeleme"]) {
  test(`${kind} validates and creates a reviewable email draft without submitting data`, async ({
    page,
  }) => {
    const posts = [];
    page.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url());
    });
    await page.goto(home + kind + "/");
    await page
      .getByRole("button", { name: "Başvuru taslağını hazırla →" })
      .click();
    await expect(page.locator("#vd-application-result")).toBeHidden();
    await page.locator('[name="contact_name"]').fill("Deneme Kişisi");
    await page.locator('[name="email"]').fill("deneme@example.com");
    await page.locator('[name="tool_name"]').fill("Örnek & Araç");
    await page.locator('[name="tool_url"]').fill("https://example.com/");
    if (kind === "arac-ekle") {
      await page.locator('[name="category"]').selectOption({ index: 1 });
      await page.locator('[name="pricing"]').selectOption("Ücretsiz");
    } else {
      await page
        .locator('[name="placement"]')
        .selectOption("Kategori içinde sponsorlu kart");
      await page.locator('[name="period"]').fill("Ocak 2027");
      await page.locator('[name="budget"]').fill("10.000 TL");
    }
    await page
      .locator('textarea[name="description"]')
      .fill("Türkçe örnek açıklama: araç önerisi ve kullanım alanları.");
    await page.locator('[name="consent"]').check();
    await page
      .getByRole("button", { name: "Başvuru taslağını hazırla →" })
      .click();
    await expect(page.locator("#vd-application-result")).toBeVisible();
    await expect(page.locator("#vd-application-result")).toContainText(
      "henüz gönderilmedi",
    );
    await expect(page.locator("#vd-application-draft")).toHaveValue(
      /Örnek & Araç/,
    );
    const mail = await page
      .locator("#vd-application-mail")
      .getAttribute("href");
    expect(mail.startsWith("mailto:bilgi@veridostu.com?subject=")).toBe(true);
    expect(decodeURIComponent(mail)).toContain("deneme@example.com");
    expect(posts).toEqual([]);
    await page.locator("#vd-application-copy").click();
    await expect(page.locator("#vd-copy-status")).toContainText("kopyalandı");
  });
}

test("mobile and desktop layouts fit, share navigation and respect reduced motion", async ({
  page,
}) => {
  for (const [name, width] of [
    ["desktop", 1440],
    ["mobile", 390],
    ["narrow", 320],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["", "about/", "arac-ekle/", "sponsorlu-listeleme/"]) {
      await page.goto(home + path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      ).toBe(true);
    }
    await page.goto(home);
    await page.screenshot({ path: `.tmp/preview-${name}.png` });
    await page.locator("#vd-menu-toggle").click();
    await expect(page.locator("#sidebar")).toHaveClass(/is-open/);
    const overlay = page.locator("#vd-menu-overlay");
    const bounds = await overlay.boundingBox();
    await overlay.click({ position: { x: bounds.width - 10, y: 300 } });
    await expect(page.locator("#vd-menu-toggle")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const duration = await page
    .locator("#sidebar")
    .evaluate((node) => getComputedStyle(node).transitionDuration);
  expect(duration).toBe("0s");
});

test("category navigation closes nested items and always exposes a close control", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(home);
    await page.locator("#vd-menu-toggle").click();
    const close = page.locator("#vd-sidebar-close");
    await expect(close).toBeVisible();
    await close.click();
    await expect(page.locator("#sidebar")).not.toHaveClass(/is-open/);
    await page.locator("#vd-menu-toggle").click();
    await page.locator("#vd-categories-toggle").click();
    await expect(page.locator("#vd-category-links")).toBeVisible();
    const links = page.locator("#vd-category-links a");
    for (const index of [
      0,
      Math.floor((await links.count()) / 2),
      (await links.count()) - 1,
    ]) {
      await links.nth(index).click();
      await expect(page.locator("#vd-category-links")).toBeHidden();
      await expect(page.locator("#vd-categories-toggle")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      await expect(page.locator("#sidebar")).not.toHaveClass(/is-open/);
      await page.locator("#vd-menu-toggle").click();
      await expect(close).toBeVisible();
      await page.locator("#vd-categories-toggle").click();
    }
  }
});
