import fs from "node:fs";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {}),
});
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
const logo = fs
  .readFileSync("static/assets/images/veridostu.svg")
  .toString("base64");
await page.setContent(
  `<html lang="tr"><meta charset="utf-8"><body style="margin:0;background:linear-gradient(120deg,#101827,#164e63);color:#fff;font-family:Arial,sans-serif;box-sizing:border-box;padding:68px 78px;width:1200px;height:630px"><div style="display:flex;align-items:center;gap:18px"><img src="data:image/svg+xml;base64,${logo}" width="65" height="65"><strong style="font-size:30px">VeriDostu</strong></div><p style="margin-top:46px;font-size:16px;letter-spacing:4px;color:#fff">KEŞFET · KARŞILAŞTIR · ÜRET</p><h1 style="font-size:64px;line-height:1.12;letter-spacing:-2px;margin:16px 0 28px">Yapay zekâ dünyasını<br><span style="color:#fff">keşfet.</span></h1><p style="font-size:25px;color:#d9e8ef">Türkçe araç rehberi · Modeller · Ücretsiz araçlar</p></body></html>`,
);
await page.screenshot({ path: "static/assets/images/veridostu-share.png" });
await browser.close();
