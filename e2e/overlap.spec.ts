import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const sum = (page: Page) => page.locator(".sum-total b");

async function openSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(page.getByRole("heading", { name: "Worth applying" })).toBeVisible();
}

test("the sample leads to a match with proof, gaps and a plan that can be saved", async ({ page }) => {
  await openSample(page);
  await expect(sum(page)).toHaveText("67");
  await expect(page.locator("#bring")).toContainText("Built 14 pages for two client websites");
  await expect(page.locator("#want")).toContainText("TypeScript in a real project");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add it to my calendar" }).click();
  expect((await download).suggestedFilename()).toBe("learning-plan-frontend-developer.ics");
});

test("a missing skill in the overlap raises the number, by drag and by keyboard", async ({ page }) => {
  await openSample(page);
  const label = page.locator('[data-label][data-zone="job"]').first();
  const id = await label.getAttribute("data-label");
  const skill = page.locator(`[data-label="${id}"]`);
  // Wait until the labels have found their places.
  await page.waitForTimeout(3200);
  // A label under the mouse stands still.
  await skill.hover({ force: true });
  const lens = await page.locator("[data-number]").boundingBox();
  if (!lens) throw new Error("The number is not on the page.");
  await page.mouse.down();
  await page.mouse.move(lens.x + lens.width / 2, lens.y + lens.height + 24, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(skill).toHaveAttribute("data-zone", "both");
  await expect.poll(async () => Number(await sum(page).textContent())).toBeGreaterThan(67);
  await skill.focus();
  await page.keyboard.press("Enter");
  await expect(sum(page)).toHaveText("67");
});

test("five jobs are put in order, and a learned skill moves them", async ({ page }) => {
  await page.goto("/compare");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start with Tiffin Trail");
  const numbers = page.locator(".phase-number");
  await expect(numbers).toHaveCount(5);
  const before = await numbers.allTextContents();
  await page.getByRole("switch", { name: "Count TypeScript as learned" }).click();
  await expect.poll(async () => (await numbers.allTextContents()).join()).not.toBe(before.join());
  await page.getByRole("button", { name: /^Open it/ }).last().click();
  await expect(page.locator("[data-number]")).toBeInViewport();
});

test("the pages are accessible in both themes", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const problems: string[] = [];
  const check = async (name: string) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    problems.push(...violations.map((violation) => `${name}: ${violation.id} ${violation.nodes[0].target}`));
  };
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await openSample(page);
    await check(`result ${theme}`);
    // Without motion a pressed skill is in its new place at once.
    const skill = page.locator('[data-label="typescript"]');
    const before = await skill.boundingBox();
    await skill.press("Enter");
    await expect.poll(async () => (await skill.boundingBox())?.x).not.toBe(before?.x);
    for (const path of ["/compare", "/privacy"]) {
      await page.goto(path);
      await check(`${path} ${theme}`);
    }
    // The next theme is for a new visitor, who sees the empty start again.
    await page.evaluate(() => sessionStorage.clear());
  }
  expect(problems).toEqual([]);
});
