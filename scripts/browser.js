// Only runs against a fresh isolated demo started by this script.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const preview = process.env.TEST_PREVIEW === "1";
const child = spawn(
  process.execPath,
  preview
    ? [
        "--input-type=module",
        "-e",
        'import express from "express"; express().use(express.static("preview")).listen(3187,"127.0.0.1",()=>console.log("http://127.0.0.1:3187"))',
      ]
    : ["server/start.js", "--demo"],
  {
    env: { ...process.env, PORT: "3187" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const ready = new Promise((resolve, reject) => {
    child.stdout.on("data", (data) => {
      if (data.toString().includes("http://127.0.0.1:3187")) resolve();
    });
    child.on("exit", () => reject(Error("Demo exited before listening")));
  });
  await ready;
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 1100 },
  });
  page.setDefaultTimeout(6000);
  const text = (value) => page.getByText(value, { exact: true });
  const click = (value) => text(value).click();
  await page.goto("http://127.0.0.1:3187");
  await text("Linear").waitFor();
  if (!preview) await page.screenshot({ path: "demo.png", fullPage: true });
  await click("Add application");
  await page.getByLabel("Company").fill("Aurora");
  await page.getByLabel("Role", { exact: true }).fill("Engineer");
  await click("Save application");
  await text("Aurora").waitFor();
  await page.reload();
  await click("Aurora");
  await page.getByLabel("Stage").selectOption("Interview");
  await page.getByLabel("Follow-up date").fill("2028-04-10");
  if (!preview) {
    // Inject an invalid field after client validation to exercise the real API.
    await page.route(
      "**/api/jobs/*",
      (route) =>
        route.continue({
          postData: JSON.stringify({
            ...route.request().postDataJSON(),
            status: "invalid",
          }),
        }),
      { times: 1 },
    );
    const rejected = page.waitForResponse(
      (r) => r.request().method() === "PUT",
    );
    await click("Save application");
    assert.equal((await rejected).status(), 400);
    await page.getByRole("alert").waitFor();
    assert.equal(await page.getByLabel("Stage").inputValue(), "Interview");
    assert.equal(
      await page.getByLabel("Follow-up date").inputValue(),
      "2028-04-10",
    );
    const rows = page.locator("button.row").filter({ hasText: "Aurora" });
    assert.equal(await rows.count(), 1);
    assert.match(await rows.innerText(), /Saved/);
    console.log("Rejected update retained draft and original row");
  }
  await click("Save application");
  await page.locator("dialog").waitFor({ state: "detached" });
  await page.locator("section .Interview").click();
  assert.equal(await page.locator("button.row").count(), 2);
  await page.getByRole("searchbox").fill("aurora");
  assert.equal(await page.locator("button.row").count(), 1);
  await page.setViewportSize({ width: 375, height: 800 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Aurora");
  assert.equal(
    await page.getByLabel("Follow-up date").inputValue(),
    "2028-04-10",
  );
  await click("Delete");
  await click("Delete permanently");
  await text("No matches. Change the search or stage.").waitFor();
  console.log("Browser workflow passed");
} finally {
  await browser?.close();
  child.kill();
}
