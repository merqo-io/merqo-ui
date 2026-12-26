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

const LONG_TAGLINE = "Queues, orders and pickup calls for hawker stalls, pop-up booths and weekend markets all over the island";

// Screenshots the brand area with its own ink hidden: whatever is left differing
// from the page background is decoration showing through behind the text.
async function inkBehindBrand(page: Page) {
  const brand = page.locator("main .text-center").first();
  const clip = (await brand.boundingBox())!;
  await page.addStyleTag({
    content: "main .text-center > :not([data-slot=brand-clear]) { visibility: hidden !important }",
  });
  const shot = await page.screenshot({ clip, animations: "disabled" });
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, image.width, image.height);
    context.fillStyle = getComputedStyle(document.body).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const background = context.getImageData(0, 0, 1, 1).data;
    let ink = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if ([0, 1, 2].some((c) => Math.abs(pixels[i + c]! - background[c]!) > 2)) ink++;
    }
    return ink;
  }, shot.toString("base64"));
}

for (const festival of FESTIVALS) {
  for (const theme of ["light", "dark"]) {
    test(`${festival} ${theme}: nothing is drawn behind the login wordmark and tagline`, async ({ page }) => {
      await open(page, "login", festival, theme);
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
      expect(await overflow(page)).toBe(0);
      expect(await inkBehindBrand(page)).toBe(0);
    });
  }

  test(`${festival}: a wrapped tagline is clear too, on a short screen, without covering the strip`, async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 420 });
    await open(page, "login", festival);
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    await page.locator("main .text-center > div:not([data-slot])").evaluate((node, text) => (node.textContent = text), LONG_TAGLINE);
    expect(await overflow(page)).toBe(0);
    const garland = await box(page, strip);
    const clear = await box(page, '[data-slot="brand-clear"]');
    expect(clear.y).toBeGreaterThanOrEqual(garland.y + garland.height);
    const brand = await box(page, "main .text-center");
    const card = await box(page, "main h1");
    expect(clear.y + clear.height).toBeLessThan(card.y);
    expect(brand.height).toBeGreaterThan(60);
    expect(await inkBehindBrand(page)).toBe(0);
  });
}

test("out of season the login page has no clear zone", async ({ page }) => {
  await page.goto("/?scene=login");
  await page.getByRole("button", { name: "Continue with Google" }).waitFor();
  await expect(page.locator('[data-slot="brand-clear"]')).toBeHidden();
});

test.describe("dashboard wordmark ornament", () => {
  // The links collapse into the menu below sm, so both projects run this wide.
  test.use({ viewport: { width: 1280, height: 800 } });

  const links = "header nav a";
  const wordmark = "header nav";
  const rects = (page: Page) =>
    page.evaluate(
      ([nav, link]) => {
        const rect = (node: Element) => node.getBoundingClientRect();
        return {
          wordmarkRight: rect(document.querySelector(nav!)!.previousElementSibling!).right,
          links: [...document.querySelectorAll(link!)].map((node) => ({ left: rect(node).left, right: rect(node).right })),
        };
      },
      [wordmark, links],
    );

  for (const festival of FESTIVALS) {
    test(`${festival}: the ornament keeps clear of the first nav item`, async ({ page }) => {
      await open(page, "dashboard", festival);
      const motif = await box(page, "header svg.festive-beside");
      const first = (await rects(page)).links[0]!;
      expect(first.left - (motif.x + motif.width)).toBeGreaterThanOrEqual(8);
    });
  }

  test("out of season the nav items sit one row gap apart, as without any ornament", async ({ page }) => {
    await page.goto("/?scene=dashboard");
    await page.locator('[data-testid="content"]').waitFor();
    const { wordmarkRight, links: [first, second] } = await rects(page);
    expect(first!.left - wordmarkRight).toBeCloseTo(16, 1);
    expect(second!.left - first!.right).toBeCloseTo(16, 1);
  });
});

const pattern = '[data-festive="backdrop"] pattern';

/** Where each painted pattern shape sits between `--background` (0) and `--foreground` (1), and how far off that line. */
const tones = (page: Page) =>
  page.evaluate((selector) => {
    const oklab = (value: string) => {
      const match = /^oklab\(([^)/]+)\)$/.exec(value);
      return match ? match[1]!.trim().split(/\s+/).map(Number) : null;
    };
    const probe = document.body.appendChild(document.createElement("i"));
    const [from, to] = [0, 100].map((share) => {
      probe.style.color = `color-mix(in oklab, var(--foreground) ${share}%, var(--background))`;
      return oklab(getComputedStyle(probe).color)!;
    }) as [number[], number[]];
    probe.remove();
    return [...document.querySelectorAll(`${selector} *`)].flatMap((node) =>
      (["fill", "stroke"] as const).flatMap((paint) => {
        const drawn = node.getAttribute(paint);
        if (!drawn || drawn === "none") return [];
        const shown = oklab(getComputedStyle(node)[paint]);
        if (!shown) return [{ drawn, share: -1, stray: 1 }];
        const share = (shown[0]! - from[0]!) / (to[0]! - from[0]!);
        const stray = Math.max(...shown.map((v, i) => Math.abs(v - (from[i]! + share * (to[i]! - from[i]!)))));
        return [{ drawn, share, stray }];
      }),
    );
  }, pattern);

/** Shapes whose shown paint is not the colour they were drawn in. */
const repainted = (page: Page, selector: string) =>
  page.evaluate((within) => {
    const rgb = (hex: string) => {
      const full = hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex;
      return `rgb(${[1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16)).join(", ")})`;
    };
    const nodes = [...document.querySelectorAll(`${within} [fill^="#"], ${within} [stroke^="#"]`)];
    if (!nodes.length) return ["nothing painted"];
    return nodes.flatMap((node) =>
      (["fill", "stroke"] as const).flatMap((paint) => {
        const drawn = node.getAttribute(paint);
        return drawn?.startsWith("#") && getComputedStyle(node)[paint] !== rgb(drawn) ? [`${paint} ${drawn}`] : [];
      }),
    );
  }, selector);

const ornament = ":is(header span.relative > svg, main .text-center span.relative > svg)";

for (const theme of ["light", "dark"]) {
  for (const scene of ["dashboard", "login"]) {
    test(`${scene} ${theme}: only the pattern is toned to the page`, async ({ page }) => {
      for (const festival of FESTIVALS) {
        await open(page, scene, festival, theme);
        const shown = await tones(page);
        expect(await overflow(page)).toBe(0);
        expect(shown.length).toBeGreaterThan(0);
        expect(shown.filter((t) => t.share < 0.03 || t.share > 0.3 || t.stray > 0.004)).toEqual([]);
        expect(await repainted(page, strip)).toEqual([]);
        expect(await repainted(page, ornament)).toEqual([]);
      }
    });
  }
}

test("the account menu changes the look at once and it survives a reload", async ({ page, isMobile }) => {
  const press = (name: RegExp) => {
    const target = page.getByRole(name.source.startsWith("^") ? "menuitemradio" : "menuitem", { name });
    return isMobile ? target.tap() : target.click();
  };
  const openRow = async () => {
    const trigger = page.getByRole("button", { name: /Ah Seng|account/i });
    await (isMobile ? trigger.tap() : trigger.click());
    await press(/Festive decorations/);
  };
  const toned = page.locator('[data-festive="backdrop"] svg[data-festive-tone]');
  await open(page, "dashboard", "christmas");
  await expect(toned).toHaveCount(1);
  await openRow();
  await press(/^Colour$/);
  await expect(toned).toHaveCount(0);
  expect(await repainted(page, pattern)).toEqual([]);
  await page.reload();
  await page.locator(`${strip} svg`).waitFor();
  await expect(toned).toHaveCount(0);
  await openRow();
  await press(/^Off$/);
  await expect(page.locator("[data-festive]")).toHaveCount(0);
  await page.reload();
  await page.getByTestId("content").waitFor();
  await expect(page.locator("[data-festive]")).toHaveCount(0);
  await openRow();
  await press(/^Subtle$/);
  await expect(toned).toHaveCount(1);
  expect(await overflow(page)).toBe(0);
});

const panes = "[data-festive-side]";

for (const width of [1854, 1440]) {
  for (const scene of ["dashboard", "long"]) {
    test(`${scene} at ${width}: the pattern runs down both margins and never under the content`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, scene, "christmas", "dark");
      await expect(page.locator(panes)).toHaveCount(2);
      expect(await overflow(page)).toBe(0);
      const header = await box(page, "header");
      const main = await box(page, "main");
      const content = await box(page, '[data-testid="content"]');
      const view = await page.evaluate(() => document.documentElement.clientWidth);
      const left = await box(page, '[data-festive-side="left"]');
      const right = await box(page, '[data-festive-side="right"]');
      expect(left.x).toBeCloseTo(0, 0);
      expect(left.x + left.width).toBeLessThanOrEqual(content.x + 0.5);
      expect(right.x + right.width).toBeCloseTo(view, 0);
      expect(right.x).toBeGreaterThanOrEqual(content.x + content.width - 0.5);
      for (const pane of [left, right]) {
        expect(pane.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
        expect(pane.y + pane.height).toBeCloseTo(main.y + main.height, 0);
      }
    });
  }
}

test("a long page is no taller for its backdrop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "long", "christmas");
  await expect(page.locator(panes)).toHaveCount(2);
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await page.locator('[data-festive="backdrop"]').evaluate((node) => node.remove());
  expect(await height()).toBe(before);
});

test("a phone has no side panes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "dashboard", "christmas");
  await expect(page.locator(fill)).toHaveCount(1);
  await expect(page.locator(panes)).toHaveCount(0);
});
