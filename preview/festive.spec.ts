import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const FESTIVALS = ["chinese-new-year", "hari-raya-puasa", "national-day", "deepavali", "christmas"];
const strip = '[data-festive="strip"]';
const fill = '[data-festive="backdrop"] > div';

async function open(page: Page, scene: string, festival: string, theme = "light") {
  await page.goto(`/?scene=${scene}&festival=${festival}&theme=${theme}`);
  await page.locator(`${strip} svg`).waitFor();
}

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const festival of FESTIVALS) {
  test(`${festival}: dashboard strip and backdrop keep clear of the content`, async ({ page }) => {
    await open(page, "dashboard", festival);
    expect(await overflow(page)).toBe(0);
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    const header = await box(page, "header");
    const garland = await box(page, strip);
    const content = await box(page, '[data-testid="content"]');
    expect(garland.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(content.y).toBeGreaterThanOrEqual(garland.y + garland.height);
    const pattern = await box(page, fill);
    expect(pattern.y).toBeGreaterThanOrEqual(content.y + content.height - 1);
    expect(pattern.x).toBeCloseTo(0, 0);
    expect(pattern.width).toBeCloseTo(await page.evaluate(() => document.documentElement.clientWidth), 0);
  });

  test(`${festival}: the login wordmark and card sit below the strip`, async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 520 });
    await open(page, "login", festival);
    expect(await overflow(page)).toBe(0);
    const garland = await box(page, strip);
    const wordmark = await box(page, "main .text-center");
    expect(wordmark.y).toBeGreaterThanOrEqual(garland.y + garland.height);
    await page.getByRole("button", { name: "Continue with Google" }).click({ trial: true });
  });
}

test("a long page gives the backdrop no room and no extra scroll", async ({ page }) => {
  await open(page, "long", "christmas");
  expect((await box(page, '[data-festive="backdrop"]')).height).toBe(0);
  const withBackdrop = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.locator('[data-festive="backdrop"]').evaluate((node) => node.remove());
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(withBackdrop);
});

test("the strip scrolls away under the sticky header", async ({ page }) => {
  await open(page, "long", "christmas");
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  await page.mouse.wheel(0, 20);
  await page.waitForFunction(() => window.scrollY > 0);
  const header = await box(page, "header");
  const topmost = await page.evaluate(
    (y) => document.elementFromPoint(10, y)?.closest("header") !== null,
    header.y + header.height - 2,
  );
  expect(topmost).toBe(true);
  expect((await box(page, strip)).y).toBeLessThan(header.height);
});

test("print shows no decoration", async ({ page }) => {
  await open(page, "dashboard", "deepavali");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(strip)).toBeHidden();
  await expect(page.locator('[data-festive="backdrop"]')).toBeHidden();
});

test("reduced motion runs no animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "dashboard", "christmas");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the entrance animates once a day", async ({ page }) => {
  await open(page, "dashboard", "christmas");
  expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(1);
  await page.reload();
  await page.locator(`${strip} svg`).waitFor();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("the off switch removes every decoration", async ({ page }) => {
  await open(page, "dashboard", "christmas");
  await page.locator("header button").last().click();
  await page.getByRole("menuitem", { name: /Festive decorations/ }).click();
  await page.getByRole("menuitemradio", { name: "Off" }).click();
  await expect(page.locator("[data-festive]:not([data-festive=sway])")).toHaveCount(0);
});

test("out of season the page has no decoration", async ({ page }) => {
  await page.goto("/?scene=dashboard");
  await page.locator('[data-testid="content"]').waitFor();
  await expect(page.locator("[data-festive]")).toHaveCount(0);
});
