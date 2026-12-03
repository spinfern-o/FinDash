/* Before launch, the dashboard and the stock workspace are closed and send
   visitors to the waitlist; FINDASH_APP_OPEN=1 opens the dashboard only, and
   /stock stays closed for good. Every other page, the log in page among them,
   stays open either way. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { isClosedAppPage, appIsOpen, appStateScript } from "../../backend/lib/app-gate.js";

const CLOSED = {};
const OPEN = { FINDASH_APP_OPEN: "1" };

test("the dashboard and the stock workspace are closed, however their address is written", function () {
  for (const address of ["/dashboard", "/dashboard.html", "/dashboard/", "/stock", "/stock.html", "/stock/"]) {
    assert.equal(isClosedAppPage(address, CLOSED), true, address);
  }
});

test("every other page stays open, the log in page and the dashboard's Markdown among them", function () {
  for (const address of ["/", "/index.html", "/waitlist", "/help", "/login", "/thanks", "/privacy",
    "/dashboard.md", "/dashboard/llms.txt", "/dashboards", "/stock-take"]) {
    assert.equal(isClosedAppPage(address, CLOSED), false, address);
  }
});

test("FINDASH_APP_OPEN=1 opens the app, and nothing else does", function () {
  assert.equal(appIsOpen(OPEN), true);
  assert.equal(isClosedAppPage("/dashboard", OPEN), false);
  for (const value of [undefined, "", "0", "true", "yes"]) {
    assert.equal(appIsOpen({ FINDASH_APP_OPEN: value }), false, String(value));
  }
});

test("/stock stays closed even when FINDASH_APP_OPEN=1", function () {
  for (const address of ["/stock", "/stock.html", "/stock/"]) {
    assert.equal(isClosedAppPage(address, OPEN), true, address);
  }
});

test("/Stock, //stock, /stock%2Ehtml and /STOCK.HTML are closed", function () {
  for (const address of ["/Stock", "//stock", "/stock%2Ehtml", "/STOCK.HTML"]) {
    assert.equal(isClosedAppPage(address, {}), true, address);
  }
});

test("encoded and upper case spellings of /stock stay closed with the app open", function () {
  for (const address of ["/%73tock", "/stock%2F", "/stock%2f", "/stock%2Ehtml/", "/STOCK/"]) {
    assert.equal(isClosedAppPage(address, OPEN), true, address);
  }
});

test("malformed addresses near /stock do not throw and give a yes or no answer", function () {
  for (const address of ["/stock%", "/stock%20", "/stock;x", "/stock%00"]) {
    assert.equal(typeof isClosedAppPage(address, OPEN), "boolean", address);
  }
});

test("backslash spellings of the dashboard are closed, as Vercel serves them as the dashboard", function () {
  for (const address of ["/dashboard%5C", "/dashboard\\"]) {
    assert.equal(isClosedAppPage(address, {}), true, address);
  }
  assert.equal(isClosedAppPage("/dashboard%5C", OPEN), false);
});

test("backslash spellings of /stock stay closed with the app open", function () {
  for (const address of ["/stock%5C", "/stock\\"]) {
    assert.equal(isClosedAppPage(address, OPEN), true, address);
  }
});

test("a backslash or slash before .html still names the page", function () {
  for (const address of ["/dashboard\\.html", "/dashboard%5C.html", "/dashboard/.html", "/dashboard.html/", "/dashboard\\.html\\"]) {
    assert.equal(isClosedAppPage(address, {}), true, address);
    assert.equal(isClosedAppPage(address, OPEN), false, address + " opens with the app");
  }
  for (const address of ["/stock\\.html", "/stock%5C.html", "/stock/.html"]) {
    assert.equal(isClosedAppPage(address, OPEN), true, address);
  }
  assert.equal(isClosedAppPage("/help\\.html", {}), false);
});

test("/dashboard opens with FINDASH_APP_OPEN=1", function () {
  assert.equal(isClosedAppPage("/dashboard", OPEN), false);
});

test("the pages' script marks them open only when the app is open", function () {
  assert.match(appStateScript(OPEN), /document\.documentElement\.classList\.add\("app-open"\)/);
  assert.doesNotMatch(appStateScript(CLOSED), /app-open"\)/);
  assert.doesNotMatch(appStateScript({ FINDASH_APP_OPEN: "true" }), /app-open"\)/);
});
