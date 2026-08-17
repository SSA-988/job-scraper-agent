require("dotenv").config();
const express = require("express");
const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const cors = require("cors");

puppeteer.use(StealthPlugin());

const app = express();
app.use(cors());
app.use(express.json());

app.get("/test-proxy", async (req, res) => {
  const browser = await puppeteer.launch({
    headless: "new",
    args: [
      `--proxy-server=http://${process.env.DATAIMPULSE_HOST}:${process.env.DATAIMPULSE_PORT}`,
      "--no-sandbox",
    ],
  });
  try {
    const page = await browser.newPage();
    await page.authenticate({
      username: process.env.DATAIMPULSE_USER,
      password: process.env.DATAIMPULSE_PASS,
    });
    await page.goto("https://api.ipify.org?format=json", { timeout: 20000 });
    const text = await page.evaluate(() => document.body.innerText);
    res.json({ result: text });
  } catch (error) {
    res.json({ error: error.message });
  } finally {
    await browser.close();
  }
});

app.post("/scrape", async (req, res) => {
  const { searchQuery, location } = req.body;
  const maxRetries = 2;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const browser = await puppeteer.launch({
      headless: "new",
      args: [
        `--proxy-server=http://${process.env.DATAIMPULSE_HOST}:${process.env.DATAIMPULSE_PORT}`,
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    try {
      const page = await browser.newPage();
      await page.authenticate({
        username: process.env.DATAIMPULSE_USER,
        password: process.env.DATAIMPULSE_PASS,
      });
      await page.setUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      );
      await page.setViewport({ width: 1280, height: 800 });
      await page.setExtraHTTPHeaders({
        "Accept-Language": "en-US,en;q=0.9",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      });

      console.log(`Attempt ${attempt}: visiting homepage...`);
      await page.goto("https://www.indeed.com", {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
      await new Promise((r) => setTimeout(r, 1500));

      const url = `https://www.indeed.com/jobs?q=${encodeURIComponent(searchQuery.trim())}&l=${encodeURIComponent((location || "Remote").trim())}`;
      console.log(`Attempt ${attempt}: fetching`, url);

      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
      await new Promise((r) => setTimeout(r, 2500));

      const jobs = await page.evaluate(() => {
        const cards = document.querySelectorAll(".job_seen_beacon");
        return Array.from(cards)
          .slice(0, 15)
          .map((card) => ({
            title:
              card.querySelector('[class*="jobTitle"]')?.innerText?.trim() ||
              "",
            company:
              card
                .querySelector('[data-testid="company-name"]')
                ?.innerText?.trim() || "",
            location:
              card
                .querySelector('[data-testid="text-location"]')
                ?.innerText?.trim() || "Remote",
            salary:
              card
                .querySelector('[class*="salary-snippet"]')
                ?.innerText?.trim() || "Not specified",
            summary:
              card.querySelector('[class*="job-snippet"]')?.innerText?.trim() ||
              "",
            link:
              "https://indeed.com" +
              (card.querySelector("a[id^='job_']")?.getAttribute("href") || ""),
          }));
      });

      const filtered = jobs.filter((j) => j.title && j.company);
      await browser.close();

      if (filtered.length > 0) {
        console.log("Jobs found:", filtered.length);
        return res.json({ jobs: filtered, success: true });
      }
      console.log(`Attempt ${attempt}: 0 jobs, retrying...`);
    } catch (error) {
      console.error(`Attempt ${attempt} failed:`, error.message);
      await browser.close();
      if (attempt === maxRetries) {
        return res.json({ error: error.message, success: false });
      }
    }
  }

  res.json({ error: "No jobs found after retries", success: false });
});

app.listen(4000, () => {
  console.log("Scraper server running on port 4000");
});
