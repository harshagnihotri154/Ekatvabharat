import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const path = "/programs/retail-management";
test.beforeEach(async ({ page }) => {
  await page.route("https://www.googletagmanager.com/**", route => route.fulfill({ body: "", contentType: "application/javascript" }));
  await page.clock.install({ time: new Date("2026-12-07T12:00:00+05:30") });
});
test("course content, contact links, video loading and accessibility", async ({ page }) => {
  const media = [];
  page.on("request", request => { if (request.url().endsWith(".mp4")) media.push(request.url()); });
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Free Retail Management Course in Pune.");
  await expect(page.locator("main")).not.toContainText(/\bseats?\b/i);
  const whatsapp = page.getByRole("link", { name: "Enquire on WhatsApp" }).first();
  const url = new URL(await whatsapp.getAttribute("href"));
  expect(url.origin + url.pathname).toBe("https://wa.me/919970667166");
  expect(url.searchParams.get("text")).toContain("Retail Management");
  await expect(page.getByRole("link", { name: "Call the course team" }).first()).toHaveAttribute("href", "tel:+919970667166");
  await expect(page.locator("video")).toHaveAttribute("preload", "none");
  expect(media).toEqual([]);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  // Prevent external navigation while exercising the real click handler.
  await whatsapp.evaluate(el => el.addEventListener("click", event => event.preventDefault()));
  await whatsapp.click();
  expect(await page.evaluate(() => window.dataLayer.filter(item => item.event === "retail_whatsapp_click"))).toEqual([{ event: "retail_whatsapp_click" }]);
  expect(await page.evaluate(() => window.dataLayer.filter(item => item.event === "enquiry_success"))).toEqual([]);
});
test("deadline switches to upcoming batches at midnight India time", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-05T23:59:00+05:30"));
  await page.goto(path);
  await expect(page.getByRole("status")).toContainText("Advertised last date: 5 January 2027");
  await page.clock.setFixedTime(new Date("2027-01-06T00:00:01+05:30"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("status")).toContainText("deadline has passed");
  await page.goto("/");
  await expect(page.locator(".retail-announcement")).toContainText("upcoming batches");
});
test("mobile enquiry bar replaces donation overlay and fits the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await expect(page.locator(".retail-sticky")).toBeVisible();
  await expect(page.locator(".mobile-contribute")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "artifacts/retail-mobile.png", fullPage: true });
});
test("course is linked from homepage and programs", async ({ page }) => {
  for (const source of ["/", "/programs"]) {
    await page.goto(source);
    await page.getByRole("link", { name: "Explore the free course" }).click();
    await expect(page).toHaveURL(new RegExp(path + "$"));
  }
});
