import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

const SHOTS = fileURLToPath(new URL("./.screenshots/", import.meta.url));
const MIN_TOUCH_HEIGHT = 44;

// Real defects found by the render check, parked until the component is fixed.
// Each entry matches a group heading and the control's accessible label (or
// text). Remove an entry when its component is fixed; the run reports entries
// that no longer fail so the list cannot rot.
interface KnownIssue {
  group: string;
  label: RegExp;
  reason: string;
}
function knownTapIssues(): KnownIssue[] {
  return [];
}

// Inline text links inside running copy are exempt from the 44px rule: the
// line box, not the link, sets their height, and WCAG allows inline targets.
const INLINE_LINK = "p a, li a, label a, [data-inline-link]";

function viewportName(testInfo: { project: { name: string } }) {
  return testInfo.project.name;
}

function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-group]").first().waitFor();
});

test("no horizontal overflow", async ({ page }) => {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const offenders: string[] = [];
    if (Math.max(doc.scrollWidth, document.body.scrollWidth) > doc.clientWidth) {
      for (const group of document.querySelectorAll<HTMLElement>("[data-group]")) {
        if (group.scrollWidth > group.clientWidth) offenders.push(group.dataset.group ?? "?");
      }
      if (offenders.length === 0) offenders.push("(page chrome)");
    }
    const scrollWidth = Math.max(doc.scrollWidth, document.body.scrollWidth);
    return { scrollWidth, clientWidth: doc.clientWidth, offenders };
  });
  expect(
    overflow.scrollWidth,
    `horizontal overflow in: ${overflow.offenders.join(", ")}`,
  ).toBeLessThanOrEqual(overflow.clientWidth);
});

const DATA_GROUPS = ["StatTile", "TrendChart", "PricingLadder", "AuditLogTable", "AuditLogTable uneven rows", "DataTable and DataTablePager", "Skeletons", "Activity filled", "Vendor page filled"];

// Clipped content leaves no page-level scroll, so the page check alone cannot
// see it. Any element inside these groups whose content is wider than its box
// is hiding data (a truncated value or a scrolling table).
test("data components show every value without clipping or inner scroll", async ({ page }) => {
  const clipped = await page.evaluate((names) => {
    const out: string[] = [];
    for (const group of document.querySelectorAll<HTMLElement>("[data-group]")) {
      if (!names.includes(group.dataset.group ?? "")) continue;
      for (const el of group.querySelectorAll<HTMLElement>("*")) {
        if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !(el instanceof SVGElement) && !el.closest(".sr-only")) {
          out.push(`${group.dataset.group}: <${el.tagName.toLowerCase()}> ${(el.textContent ?? "").slice(0, 40)}`);
        }
      }
    }
    return out;
  }, DATA_GROUPS);
  expect(clipped).toEqual([]);
});

interface SmallTarget {
  group: string;
  label: string;
  height: number;
  width: number;
}

function findSmallTargets(page: Page): Promise<SmallTarget[]> {
  return page.evaluate(
    ({ min, inline }) => {
      const selector = "button, a[href], input, textarea, select, [role=radio], [role=tab], [role=menuitem]";
      const out: SmallTarget[] = [];
      const isVisible = (el: HTMLElement) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return style.visibility !== "hidden" && style.display !== "none" && box.width > 0 && box.height > 0;
      };
      // A pseudo-element hit area (the tooltip trigger's after:size-11) makes a
      // control tappable beyond its painted box, but only when it sits over
      // the control and is at least `min` in both dimensions.
      const effectiveHeight = (el: HTMLElement, box: DOMRect, min: number) => {
        const after = getComputedStyle(el, "::after");
        if (after.position !== "absolute" || after.display === "none") return box.height;
        const style = getComputedStyle(el);
        const width = Number.parseFloat(after.width);
        const height = Number.parseFloat(after.height);
        const top = Number.parseFloat(after.top);
        const left = Number.parseFloat(after.left);
        if ([width, height, top, left].some(Number.isNaN)) return box.height;
        const [tx = "0px", ty = tx] = after.translate === "none" ? [] : after.translate.split(" ");
        const shift = (token: string, size: number) =>
          token.endsWith("%") ? (Number.parseFloat(token) / 100) * size : Number.parseFloat(token);
        const originX = box.left + Number.parseFloat(style.borderLeftWidth);
        const originY = box.top + Number.parseFloat(style.borderTopWidth);
        const x = originX + left + shift(tx, width);
        const y = originY + top + shift(ty, height);
        const covers =
          x <= box.left && y <= box.top && x + width >= box.right && y + height >= box.bottom;
        return covers && width >= min && height >= min ? height : box.height;
      };
      // A visually hidden input (sr-only, clipped to 1x1) is never what a
      // finger lands on; its label is, so the label is what gets measured.
      const tapTarget = (el: HTMLElement) => {
        const box = el.getBoundingClientRect();
        const label = el instanceof HTMLInputElement ? el.labels?.[0] : undefined;
        return label && box.width <= 1 && box.height <= 1 ? label : el;
      };
      for (const el of document.querySelectorAll<HTMLElement>(`#preview-root ${selector}`)) {
        if (el.matches(inline)) continue;
        if (!isVisible(el)) continue;
        const target = tapTarget(el);
        if (target !== el && !isVisible(target)) continue;
        const box = target.getBoundingClientRect();
        if (effectiveHeight(target, box, min) >= min) continue;
        const label =
          el.getAttribute("aria-label") ??
          (el.textContent?.trim() || el.getAttribute("placeholder") || el.tagName.toLowerCase());
        out.push({
          group: el.closest<HTMLElement>("[data-group]")?.dataset.group ?? "?",
          label: label.slice(0, 60),
          height: Math.round(box.height),
          width: Math.round(box.width),
        });
      }
      return out;
    },
    { min: MIN_TOUCH_HEIGHT, inline: INLINE_LINK },
  );
}

test("touch targets are at least 44px tall", async ({ page }, testInfo) => {
  const small = await findSmallTargets(page);
  const known = knownTapIssues();
  const matched = new Set<KnownIssue>();
  const unexpected = small.filter((item) => {
    const hit = known.find((k) => k.group === item.group && k.label.test(item.label));
    if (hit) matched.add(hit);
    return !hit;
  });
  for (const k of known) {
    testInfo.annotations.push({
      type: matched.has(k) ? "known-issue" : "known-issue-resolved",
      description: `${k.group} ${k.label}: ${k.reason}`,
    });
  }
  expect(
    unexpected,
    unexpected.map((u) => `${u.group}: "${u.label}" is ${u.width}x${u.height}`).join("\n"),
  ).toEqual([]);
});

test("page loads without console errors and screenshots", async ({ page }, testInfo) => {
  const errors = watchConsole(page);
  await page.reload();
  await page.locator("[data-group]").first().waitFor();
  await page.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-page.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test("sheets open by pointer without console errors", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  const errors = watchConsole(page);
  const sheets: { opener: string; name: string }[] = [
    { opener: "Open feedback with NPS", name: "nps" },
    { opener: "Open feedback", name: "feedback" },
    { opener: "Open help", name: "help" },
  ];
  for (const sheet of sheets) {
    await page.getByRole("button", { name: sheet.opener, exact: true }).scrollIntoViewIfNeeded();
    const opener = page.getByRole("button", { name: sheet.opener, exact: true });
    if (touch) await opener.tap();
    else await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    if (sheet.name === "nps") {
      await expect(dialog.getByRole("radio").first()).toBeVisible();
      if (touch) {
        const boxes = await dialog.getByRole("radio").evaluateAll((els) =>
          els.map((el) => Math.round(el.getBoundingClientRect().height)),
        );
        expect(Math.min(...boxes), `NPS score heights: ${boxes.join(",")}`).toBeGreaterThanOrEqual(MIN_TOUCH_HEIGHT);
      }
    }
    await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await page.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-sheet-${sheet.name}.png` });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  expect(errors).toEqual([]);
});

const MIN_TAP_WIDTH = 32;

type Dialog = ReturnType<Page["getByRole"]>;

async function openSheet(page: Page, opener: string, touch: boolean) {
  const button = page.getByRole("button", { name: opener, exact: true });
  await button.scrollIntoViewIfNeeded();
  if (touch) await button.tap();
  else await button.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return dialog;
}

async function press(target: Dialog, touch: boolean) {
  if (touch) await target.tap();
  else await target.click();
}

async function expectSheetFits(dialog: Dialog, state: string) {
  const result = await dialog.evaluate((el) => {
    const bounds = el.getBoundingClientRect();
    const clipped: string[] = [];
    for (const child of el.querySelectorAll<HTMLElement>("*")) {
      const box = child.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      if (box.right > bounds.right + 0.5 || box.left < bounds.left - 0.5) {
        clipped.push(`${child.tagName.toLowerCase()}:${(child.textContent ?? "").trim().slice(0, 20)}`);
      }
    }
    return { scroll: el.scrollWidth, client: el.clientWidth, clipped };
  });
  expect(result.scroll, `${state}: sheet scrolls horizontally`).toBeLessThanOrEqual(result.client);
  expect(result.clipped, `${state}: elements outside the sheet`).toEqual([]);
}

// Sizes are enforced on the touch project only: the 44px rule is a coarse-pointer
// class (pointer-coarse:min-h-11), so the desktop run has nothing to assert.
async function expectTapTargets(dialog: Dialog, state: string, touch: boolean) {
  const small = await dialog.evaluate(
    (el, { minH, minW }) => {
      const out: string[] = [];
      for (const node of el.querySelectorAll<HTMLElement>("button, input, textarea, [role=radio]")) {
        const box = node.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        if (node.textContent?.trim() === "Close") continue;
        if (box.height < minH || box.width < minW) {
          const name = node.getAttribute("aria-label") ?? (node.textContent?.trim() || node.tagName);
          out.push(`${name} ${Math.round(box.width)}x${Math.round(box.height)}`);
        }
      }
      return out;
    },
    { minH: touch ? MIN_TOUCH_HEIGHT : 0, minW: touch ? MIN_TAP_WIDTH : 0 },
  );
  expect(small, `${state}: small tap targets`).toEqual([]);
}

async function shoot(page: Page, testInfo: { project: { name: string } }, name: string) {
  await page.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-sheet-${name}.png` });
}

async function finishSend(
  page: Page,
  dialog: Dialog,
  testInfo: { project: { name: string } },
  expected: { touch: boolean; heading: string; shot: string },
) {
  const { touch, heading, shot } = expected;
  await expect(dialog.getByText(heading)).toBeVisible();
  const done = dialog.getByRole("button", { name: "Done", exact: true });
  await expect(done).toBeInViewport();
  await expectSheetFits(dialog, `${shot} sent`);
  await expectTapTargets(dialog, `${shot} sent`, touch);
  await shoot(page, testInfo, `${shot}-sent`);
  await press(done, touch);
  await expect(dialog).toBeHidden();
}

test("hand-rolled controls show a focus ring when tabbed to", async ({ page }) => {
  const group = page.locator('[data-group="Touch and focus controls"]');
  await group.scrollIntoViewIfNeeded();
  const burger = group.getByRole("button", { name: "Mobile navigation menu" });
  const navEntry = (await burger.isVisible()) ? burger : group.getByRole("link", { name: "Orders" });
  const targets = [
    navEntry,
    group.getByRole("checkbox"),
    group.getByRole("button", { name: "Save changes" }),
  ];
  for (const target of targets) {
    await target.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(target).toBeFocused();
    const ring = await target.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(ring, "focus-visible ring").not.toBe("none");
  }
});

// A 2px gap in the page colour, then the ring out to 4px.
const OFFSET_RING = /0px 0px 0px 2px(?!.*inset).*0px 0px 0px 4px/;

async function tabTo(page: Page, target: ReturnType<Page["locator"]>) {
  await target.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

const boxShadow = (target: ReturnType<Page["locator"]>) =>
  target.evaluate((el) => getComputedStyle(el).boxShadow);

test("a filled button keeps a gap between its fill and the ring", async ({ page }) => {
  const group = page.locator('[data-group="Focus rings and flat card"]');
  for (const name of ["Start orders", "Delete stall"]) {
    const button = group.getByRole("button", { name });
    await tabTo(page, button);
    await expect.poll(() => boxShadow(button), { message: `${name} ring` }).toMatch(OFFSET_RING);
  }
});

test("a focused link in the scrolling tab strip shows an unclipped ring", async ({ page }) => {
  const nav = page.locator('[data-group="AdminShell with ten tabs"] nav');
  const link = nav.getByRole("link", { name: "Printers" });
  await tabTo(page, link);
  await expect.poll(() => boxShadow(link), { message: "tab ring" }).toMatch(OFFSET_RING);
  await expect
    .poll(() =>
      link.evaluate((el) => {
        const ring = 4;
        const own = el.getBoundingClientRect();
        const strip = el.closest("nav")!.getBoundingClientRect();
        return (
          own.left - ring >= strip.left &&
          own.right + ring <= strip.right &&
          own.top - ring >= strip.top &&
          own.bottom + ring <= strip.bottom
        );
      }),
    )
    .toBe(true);
});

test("feedback sheet with NPS: fit, targets, validation and sent states", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  const errors = watchConsole(page);
  const dialog = await openSheet(page, "Open feedback with NPS", touch);

  await expect(dialog.getByText("How likely are you to recommend us?").first()).toBeVisible();
  await expect(dialog.getByRole("radio")).toHaveCount(11);
  await expectSheetFits(dialog, "nps open");
  await expectTapTargets(dialog, "nps open", touch);
  await shoot(page, testInfo, "nps-open");

  const send = dialog.getByRole("button", { name: "Send", exact: true });
  await press(send, touch);
  await expect(dialog.getByText("Pick a score first")).toBeVisible();
  await expectSheetFits(dialog, "nps score error");
  await shoot(page, testInfo, "nps-score-error");

  const pill = dialog.getByRole("radio", { name: "9", exact: true });
  await press(pill, touch);
  await expect(pill).toBeChecked();
  await press(send, touch);
  await finishSend(page, dialog, testInfo, { touch, heading: "Feedback sent", shot: "nps" });
  expect(errors).toEqual([]);
});

test("feedback sheet: empty submit error and sent state", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  const errors = watchConsole(page);
  const dialog = await openSheet(page, "Open feedback", touch);
  await expectSheetFits(dialog, "feedback open");
  await expectTapTargets(dialog, "feedback open", touch);

  const send = dialog.getByRole("button", { name: "Send", exact: true });
  await press(send, touch);
  await expect(dialog.getByText("Write a message first")).toBeVisible();
  await expectSheetFits(dialog, "feedback error");
  await shoot(page, testInfo, "feedback-error");

  await dialog.getByRole("textbox").fill("Looks good on a phone");
  await press(send, touch);
  await finishSend(page, dialog, testInfo, { touch, heading: "Feedback sent", shot: "feedback" });
  expect(errors).toEqual([]);
});

test("help sheet: fit, empty submit error and sent state", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  const errors = watchConsole(page);
  const dialog = await openSheet(page, "Open help", touch);
  await expectSheetFits(dialog, "help open");
  await expectTapTargets(dialog, "help open", touch);
  await shoot(page, testInfo, "help-open");

  const send = dialog.getByRole("button", { name: "Send", exact: true });
  await press(send, touch);
  await expect(dialog.getByText("Write a message first")).toBeVisible();
  await expectSheetFits(dialog, "help error");
  await shoot(page, testInfo, "help-error");

  await dialog.getByRole("textbox").fill("I need a hand with billing");
  await press(send, touch);
  await finishSend(page, dialog, testInfo, { touch, heading: "Message sent", shot: "help" });
  expect(errors).toEqual([]);
});

// The title box includes its end padding, so overlap is judged against the
// rendered text lines, which is what a vendor would see run under the mark.
test("signature slot stays clear of the title text and inside the card", async ({ page }) => {
  const group = page.locator('[data-group="Signature slot"]');
  await group.scrollIntoViewIfNeeded();
  const result = await group.evaluate((root) => {
    const rects = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    return Array.from(root.querySelectorAll<HTMLElement>("main > div > div")).map((card) => {
      const mark = card.querySelector<HTMLElement>('[aria-hidden="true"]')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(card.querySelector("h1")!);
      const lines = Array.from(range.getClientRects()).map(rects);
      const box = card.getBoundingClientRect();
      const hit = lines.some(
        (l) => l.left < mark.right && mark.left < l.right && l.top < mark.bottom && mark.top < l.bottom,
      );
      return { hit, lines: lines.length, inside: mark.right <= box.right && mark.left >= box.left };
    });
  });
  expect(result).toHaveLength(2);
  for (const card of result) {
    expect(card.lines).toBeGreaterThan(0);
    expect(card.hit).toBe(false);
    expect(card.inside).toBe(true);
  }
});

test("DataTable with a long email stays inside the page and amounts share a right edge", async ({ page }) => {
  const result = await page.evaluate(() => {
    const group = document.querySelector<HTMLElement>('[data-group="DataTable and DataTablePager"]');
    const table = group?.querySelector<HTMLElement>("table");
    const wrapper = table?.parentElement;
    if (!group || !table || !wrapper) return null;
    const amountCol = Array.from(table.querySelectorAll("th")).findIndex((th) => th.textContent === "Amount");
    const edges = Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
      Math.round((tr.children[amountCol] as HTMLElement).getBoundingClientRect().right),
    );
    return {
      pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      wrapperOverflow: wrapper.scrollWidth - wrapper.clientWidth,
      edges,
    };
  });
  expect(result).not.toBeNull();
  expect(result!.pageOverflow).toBeLessThanOrEqual(0);
  expect(result!.wrapperOverflow).toBeLessThanOrEqual(0);
  expect(new Set(result!.edges).size).toBe(1);
});

test("Money and Timestamp stay inside the page and a tap shows the exact time", async ({ page }) => {
  const group = page.locator('[data-group="Money and Timestamp"]');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const trigger = group.getByRole("button", { name: /3h ago/ }).first();
  const touch = await page.evaluate(() => "ontouchstart" in window);
  if (touch) await trigger.tap();
  else await trigger.click();
  await expect(page.getByRole("dialog").getByText("20 Nov 2026, 5:30 am")).toBeVisible();
});

test("admin shell header keeps the hub link and account inside the page", async ({ page }) => {
  const group = page.locator('[data-group="AdminShell"]');
  const header = group.locator("header");
  const bounds = (await header.boundingBox())!;
  for (const control of [
    header.getByRole("link", { name: "Merqo admin" }),
    header.getByRole("button", { name: "Alerts" }),
    header.getByRole("button", { name: "Staff account" }),
  ]) {
    const box = (await control.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
  }
  expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test("each admin action level works end to end", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  const errors = watchConsole(page);
  const group = page.locator('[data-group="AdminActionDialog"]');
  const log = group.getByTestId("admin-log");
  const trigger = (name: string) => group.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("alertdialog");
  const confirm = (name: string) => dialog.getByRole("button", { name, exact: true });

  await press(trigger("Resend invite"), touch);
  await expect(log).toContainText("Invite resent");
  await press(page.getByRole("button", { name: "Undo" }), touch);
  await expect(log).toContainText("Undone");

  await press(trigger("Reset device"), touch);
  await expect(group.getByRole("alert")).toContainText("The device is offline");

  await press(trigger("Pause booth"), touch);
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await expectTapTargets(dialog, "Pause booth", touch);
  await press(confirm("Pause booth"), touch);
  await expect(dialog).toBeHidden();
  await expect(log).toContainText("Booth paused");

  for (const [name, done, phrase] of [
    ["Suspend vendor", "Vendor suspended", undefined],
    ["Delete vendor", "Vendor deleted", "Ah Seng"],
  ] as const) {
    await press(trigger(name), touch);
    await expect(confirm(name)).toBeDisabled();
    await dialog.getByRole("textbox", { name: "Reason" }).fill("Asked by the owner");
    if (phrase) await dialog.getByRole("textbox", { name: /to confirm/ }).fill(phrase);
    await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await expectSheetFits(dialog, name);
    await expectTapTargets(dialog, name, touch);
    await expect(confirm(name)).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeInViewport();
    await page.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-admin-${phrase ? "severe" : "high"}.png` });
    await press(confirm(name), touch);
    await expect(dialog).toBeHidden();
    await expect(log).toContainText(`${done}: Asked by the owner`);
  }
  expect(errors).toEqual([]);
});

test("a short phone screen can still reach a severe dialog's buttons", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await page.getByRole("button", { name: "Delete vendor", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  await cancel.scrollIntoViewIfNeeded();
  await expect(cancel).toBeInViewport();
  await dialog.getByRole("textbox", { name: "Reason" }).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole("textbox", { name: "Reason" })).toBeInViewport();
});

test("the pinned column stays put while the rest of the table scrolls", async ({ page }, testInfo) => {
  const group = page.locator('[data-group="DataTable with a pinned first column"]');
  const region = group.getByRole("region", { name: "Vendors" });
  await region.scrollIntoViewIfNeeded();
  // The preview column is wide enough for the whole table on a desktop.
  await region.evaluate((el) => (el.parentElement!.style.maxWidth = "24rem"));
  const first = region.locator("tbody td").first();
  const second = region.locator("tbody td").nth(1);
  await expect(group.locator("[data-slot=more-columns]")).toBeVisible();
  const before = { first: (await first.boundingBox())!, second: (await second.boundingBox())! };
  expect(before.first.width).toBeLessThanOrEqual(338);
  await region.evaluate((el) => (el.scrollLeft = 120));
  await expect(region.locator("..")).toHaveAttribute("data-scrolled", "true");
  expect((await first.boundingBox())!.x).toBe(before.first.x);
  expect((await second.boundingBox())!.x).toBeLessThan(before.second.x);
  // The pinned cell is what is painted where the other columns passed under it.
  const onTop = await first.evaluate((cell) => {
    const box = cell.getBoundingClientRect();
    const hit = document.elementFromPoint(box.right - 4, box.top + box.height / 2);
    return cell.contains(hit);
  });
  expect(onTop).toBe(true);
  await first.hover();
  expect(await first.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  await page.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-admin-table.png` });
});

const WIDTHS = [375, 768, 1280];

test("activity headings start where their values start", async ({ page }) => {
  for (const width of WIDTHS.filter((w) => w >= 640)) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of ["AuditLogTable", "AuditLogTable uneven rows", "Activity filled"]) {
      const lines = await page.evaluate((group) => {
        const header = [...document.querySelectorAll<HTMLElement>(`[data-group="${group}"] span`)].find(
          (el) => el.textContent === "Action",
        )!.parentElement!;
        return [...header.parentElement!.children].map((line) =>
          [...line.children].map((cell) => {
            const box = cell.getBoundingClientRect();
            return [Math.round(box.left * 10), Math.round(box.right * 10)];
          }),
        );
      }, name);
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) expect(line, `${name} at ${width}px`).toEqual(lines[0]);
    }
  }
});

function tabVisibility(page: Page, group: string) {
  return page.locator(`[data-group="${group}"] nav`).evaluate((nav) => {
    const box = nav.getBoundingClientRect();
    const tab = nav.querySelector('[aria-current="page"]')!.getBoundingClientRect();
    const cue = (side: string) =>
      nav.parentElement!.querySelector(`[data-slot="${side}-tabs"]`)?.getBoundingClientRect();
    return {
      inside: tab.left >= box.left - 0.5 && tab.right <= box.right + 0.5,
      covered: (cue("earlier")?.right ?? box.left) > tab.left + 0.5 || (cue("later")?.left ?? box.right) < tab.right - 0.5,
      earlier: Boolean(cue("earlier")),
      later: Boolean(cue("later")),
      moreBefore: nav.scrollLeft > 1,
      moreAfter: nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1,
    };
  });
}

test("admin tabs keep the current one in view and show what is off-screen", async ({ page }, testInfo) => {
  const touch = Boolean(testInfo.project.use.hasTouch);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.reload();
    for (const group of ["AdminShell with a back link", "AdminShell with ten tabs"]) {
      const check = () =>
        expect(async () => {
          const seen = await tabVisibility(page, group);
          expect(seen, `${group} at ${width}px`).toMatchObject({
            inside: true,
            covered: false,
            earlier: seen.moreBefore,
            later: seen.moreAfter,
          });
        }).toPass();
      await check();
      // Loading a strip must leave the page where it was.
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const nav = page.locator(`[data-group="${group}"] nav`);
      await press(nav.getByRole("link", { name: "Overview" }), touch);
      await check();
      const height = await page.evaluate(() => window.scrollY);
      await press(nav.getByRole("link", { name: "Activity" }), touch);
      await check();
      expect(await page.evaluate(() => window.scrollY)).toBe(height);
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
  }
});

// The frame's subgrid rules only apply where `@supports` passes, so deleting
// them from the built stylesheet is what an older browser sees.
function dropSubgridRules(page: Page) {
  return page.evaluate(() => {
    let dropped = 0;
    type Holder = { cssRules: CSSRuleList; deleteRule(index: number): void };
    const walk = (holder: Holder) => {
      for (let i = holder.cssRules.length - 1; i >= 0; i -= 1) {
        const rule = holder.cssRules[i];
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes("subgrid")) {
          holder.deleteRule(i);
          dropped += 1;
        } else if ("cssRules" in rule) {
          walk(rule as unknown as Holder);
        }
      }
    };
    for (const sheet of document.styleSheets) walk(sheet);
    return dropped;
  });
}

test("activity rows stay in four columns without subgrid", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const lines = () =>
    page.locator('[data-group="AuditLogTable uneven rows"] span').first().evaluate((span) =>
      [...span.parentElement!.parentElement!.children].map((line) => ({
        template: getComputedStyle(line).gridTemplateColumns,
        stacked: [...line.children].some(
          (cell) => cell.getBoundingClientRect().top >= line.children[0].getBoundingClientRect().bottom,
        ),
        lefts: [...line.children].map((cell) => Math.round(cell.getBoundingClientRect().left)),
      })),
    );
  for (const line of await lines()) expect(line.template).toContain("subgrid");
  expect(await dropSubgridRules(page)).toBeGreaterThan(0);
  for (const line of await lines()) {
    expect(line.template.split(" ")).toHaveLength(4);
    expect(new Set(line.lefts).size).toBe(4);
    expect(line.stacked).toBe(false);
  }
});

// Whether the focused link is wholly inside the strip and clear of both cues.
function focusClear(page: Page) {
  return page.evaluate(() => {
    const link = document.activeElement!;
    const nav = link.closest("nav")!;
    const box = nav.getBoundingClientRect();
    const own = link.getBoundingClientRect();
    const cue = (side: string) =>
      nav.parentElement!.querySelector(`[data-slot="${side}-tabs"]`)?.getBoundingClientRect();
    return own.left >= (cue("earlier")?.right ?? box.left) - 0.5 && own.right <= (cue("later")?.left ?? box.right) + 0.5;
  });
}

test("a tab focused from the keyboard is never under a cue", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  const links = page.locator('[data-group="AdminShell with ten tabs"] nav a');
  const count = await links.count();
  const walk = async (key: string, order: number[]) => {
    for (const index of order) {
      await page.keyboard.press(key);
      await expect(links.nth(index)).toBeFocused();
      const height = await page.evaluate(() => window.scrollY);
      await expect.poll(() => focusClear(page), { message: `${key} to link ${index}` }).toBe(true);
      expect(await page.evaluate(() => window.scrollY)).toBe(height);
    }
  };
  const forward = [...Array(count).keys()];
  await links.first().focus();
  await walk("Tab", forward.slice(1));
  await walk("Shift+Tab", forward.slice(0, -1).reverse());
});

test("pressing a partly covered tab does not move it", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  const nav = page.locator('[data-group="AdminShell with ten tabs"] nav');
  await nav.scrollIntoViewIfNeeded();
  // Puts an earlier tab partly under the leading cue.
  const point = await nav.evaluate((el) => {
    const links = el.querySelectorAll("a");
    const link = links[4];
    el.scrollLeft += link.getBoundingClientRect().left - el.getBoundingClientRect().left - 10;
    const box = link.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  });
  const link = nav.locator("a").nth(4);
  const cue = (await nav.locator("..").locator('[data-slot="earlier-tabs"]').boundingBox())!;
  const tab = (await link.boundingBox())!;
  expect(tab.x).toBeLessThan(cue.x + cue.width);
  expect(tab.x + tab.width).toBeGreaterThan(cue.x + cue.width);
  const before = await nav.evaluate((el) => el.scrollLeft);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  expect(await nav.evaluate((el) => el.scrollLeft)).toBe(before);
  await page.mouse.up();
  await expect(link).toHaveAttribute("aria-current", "page");
});

// The kits bring their own fonts and CI renders with different ones from a
// developer's machine, so the card widths are derived from what is measured.
// One face keeps the title's longest word under the column's 6rem basis, the
// other pushes it well over.
const HEADER_FONTS = [
  { name: "narrow", family: "sans-serif", spacing: "-0.03em" },
  { name: "wide", family: "monospace", spacing: "0.25em" },
];

async function connectedTelegramCard(page: Page, font: (typeof HEADER_FONTS)[number]) {
  const card = page
    .locator('[data-group="VendorTelegramSection"] section')
    .filter({ has: page.getByText("Connected", { exact: true }) })
    .first();
  await card.evaluate((el, { family, spacing }) => {
    for (const node of [el, ...el.querySelectorAll<HTMLElement>("*")]) {
      node.style.fontFamily = family;
      node.style.letterSpacing = spacing;
    }
  }, font);
  await card.scrollIntoViewIfNeeded();
  return card;
}

function setContentWidth(card: Locator, width: number) {
  return card.evaluate((el, content) => {
    const style = getComputedStyle(el);
    const chrome = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"] as const;
    el.style.width = `${chrome.reduce((sum, side) => sum + parseFloat(style[side]), content)}px`;
  }, width);
}

// The narrowest header row that holds the icon, the title column and the aside
// on one line.
function oneLineWidth(card: Locator) {
  return card.evaluate((root) => {
    const row = root.querySelector("header > div")!;
    const [icon, column, aside] = Array.from(row.children);
    const words: number[] = [];
    const walker = document.createTreeWalker(column, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const match of node.textContent!.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        words.push(range.getBoundingClientRect().width);
      }
    }
    const basis = parseFloat(getComputedStyle(column).flexBasis);
    const gap = parseFloat(getComputedStyle(row).columnGap);
    const fixed = icon.getBoundingClientRect().width + aside.getBoundingClientRect().width + 2 * gap;
    return { width: fixed + Math.max(basis, ...words), longestWord: Math.max(...words), basis };
  });
}

function measureHeader(card: Locator) {
  return card.evaluate((root) => {
    const heading = root.querySelector("h3")!;
    const row = root.querySelector("header > div")!;
    const [icon, column, aside] = Array.from(row.children).map((c) => c.getBoundingClientRect());
    const range = document.createRange();
    range.selectNodeContents(heading);
    const lines = Array.from(range.getClientRects());
    const box = row.getBoundingClientRect();
    return {
      overlap: lines.some(
        (l) => l.left < aside.right && aside.left < l.right && l.top < aside.bottom && aside.top < l.bottom,
      ),
      spill: lines.some((l) => l.right > column.right + 0.5 || l.right > box.right + 0.5),
      besideIcon: lines[0].left >= icon.right && lines[0].top < icon.bottom && icon.top < lines[lines.length - 1].bottom,
      asideBelow: aside.top >= Math.max(icon.bottom, lines[lines.length - 1].bottom),
      asideAtRight: Math.abs(aside.right - box.right) <= 0.5,
      columnInside: column.right <= box.right + 0.5,
    };
  });
}

const FITS = { overlap: false, spill: false, besideIcon: true, asideAtRight: true, columnInside: true };

for (const font of HEADER_FONTS) {
  test(`a header aside wraps only when the title needs its room (${font.name} font)`, async ({ page }, testInfo) => {
    const card = await connectedTelegramCard(page, font);
    const { width, longestWord, basis } = await oneLineWidth(card);
    expect(longestWord > basis).toBe(font.name === "wide");

    await setContentWidth(card, Math.floor(width) - 4);
    await card.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-telegram-${font.name}-below.png` });
    expect(await measureHeader(card)).toEqual({ ...FITS, asideBelow: true });

    await setContentWidth(card, Math.ceil(width) + 4);
    await card.screenshot({ path: `${SHOTS}${viewportName(testInfo)}-telegram-${font.name}-beside.png` });
    expect(await measureHeader(card)).toEqual({ ...FITS, asideBelow: false });
  });
}

test("a long header title stays beside the icon", async ({ page }) => {
  const card = await connectedTelegramCard(page, HEADER_FONTS[1]);
  await setContentWidth(card, 216);
  const heading = card.locator("h3");

  await heading.evaluate((el) => (el.textContent = "Telegram alerts for every one of your stalls"));
  expect(await measureHeader(card)).toEqual({ ...FITS, asideBelow: true });

  // A word wider than the whole row cannot fit anywhere; it must not move the
  // column under the icon or cover the aside.
  await heading.evaluate((el) => (el.textContent = "Telegrammmmmmmmmmmmmmmmm"));
  expect(await measureHeader(card)).toEqual({ ...FITS, spill: true, asideBelow: true });
});
