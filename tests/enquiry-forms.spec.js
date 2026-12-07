import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("https://www.googletagmanager.com/**", r => r.fulfill({ body: "" }));
});
test("retail form sends course-specific fields and distinguishes enquiry from admission", async ({ page }) => {
  let body;
  await page.route("**/api/enquiries", route => { body = route.request().postDataJSON(); return route.fulfill({ status: 201, json: { id: "retail-test" } }); });
  await page.goto("/programs/retail-management");
  const form = page.getByRole("form", { name: "Retail Management Course form" });
  await form.getByLabel("Your name").fill("Test Learner");
  await form.getByLabel("Phone number").fill("9000000000");
  await form.getByLabel("Your age").fill("22");
  await form.getByLabel("City / area").fill("Pune");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.locator(".form-confirmation")).toContainText("not confirmation of admission");
  expect(body.formType).toBe("retail");
  expect(body.topic).toBe("Retail Management Course");
  expect(body.email).toBe("");
  expect(body.details).toEqual({ age: "22", location: "Pune", education: "" });
});
test("partnership and contact pages have their own forms", async ({ page }) => {
  await page.goto("/partnerships");
  const csr = page.getByRole("form", { name: "CSR partnership form" });
  await expect(csr.getByLabel("Organisation name")).toBeVisible();
  await expect(csr.getByLabel("Partnership focus")).toBeVisible();
  await page.goto("/contact");
  await expect(page.getByRole("form", { name: "General enquiry form" })).toBeVisible();
  await page.getByRole("button", { name: "Course admission", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("form", { name: "Course admission form" }).getByLabel("Course of interest")).toBeVisible();
});
test("document requests keep their topic and structured details visible to staff", async ({ page }) => {
  await page.goto("/transparency");
  await page.getByRole("button", { name: "Request from the team" }).first().click();
  await expect(page.getByRole("dialog").getByLabel("Documents requested")).toHaveValue("Registration documents");
  await page.goto("/admin");
  await page.route("**/api/admin/overview*", route => route.fulfill({ json: { donations: [], enquiries: [{ id: "test", name: "Learner", email: "", phone: "9000000000", topic: "Retail Management Course", formType: "retail", details: { age: "22", location: "Pune" }, status: "new", message: "" }], totals: { count: 0, received: 0 }, email: [], metrics: [] } }));
  await page.reload();
  await expect(page.locator(".admin-enquiries")).toContainText("Retail Management Course");
  await expect(page.locator(".admin-enquiries")).toContainText("Pune");
  await expect(page.locator(".admin-enquiries a[href='tel:9000000000']")).toBeVisible();
});
