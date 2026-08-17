import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { searchQuery, location } = await req.json();

    const response = await fetch("http://localhost:4000/scrape", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ searchQuery, location }),
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || "Scrape failed");
    }

    if (data.jobs.length === 0) {
      throw new Error("No jobs found. Try a different search term.");
    }

    return NextResponse.json({ jobs: data.jobs, success: true });
  } catch (error: any) {
    console.error("Scrape error:", error);
    return NextResponse.json(
      { error: error.message, success: false },
      { status: 500 },
    );
  }
}
