import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";

export async function POST(req: NextRequest) {
  try {
    const { html } = await req.json();

    const $ = cheerio.load(html);
    const jobs: any[] = [];

    $(".job_seen_beacon").each((_, element) => {
      const title = $(element).find('[class*="jobTitle"]').text().trim();
      const company = $(element)
        .find('[data-testid="company-name"]')
        .text()
        .trim();
      const location = $(element)
        .find('[data-testid="text-location"]')
        .text()
        .trim();
      const salary =
        $(element).find('[class*="salary-snippet"]').text().trim() ||
        "Not specified";
      const summary = $(element).find('[class*="job-snippet"]').text().trim();
      const linkPath = $(element).find("a[id^='job_']").attr("href");
      const link = linkPath ? `https://www.indeed.com${linkPath}` : "";

      if (title && company) {
        jobs.push({ title, company, location, salary, summary, link });
      }
    });

    return NextResponse.json({ jobs, success: true });
  } catch (error: any) {
    console.error("Parse error:", error);
    return NextResponse.json(
      { error: error.message, success: false },
      { status: 500 },
    );
  }
}
