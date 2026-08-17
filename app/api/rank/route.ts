import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const { jobs, targetRole, skills } = await req.json();

    if (!jobs || jobs.length === 0) {
      return NextResponse.json(
        { error: "No jobs to rank", success: false },
        { status: 400 },
      );
    }

    // Only send minimal data to Claude — no summaries, no special chars
    const stripped = jobs.map((job: any, i: number) => ({
      i,
      t: job.title.slice(0, 60),
      c: job.company.slice(0, 40),
      l: job.location.slice(0, 30),
    }));

    const prompt = `Rank these jobs for: "${targetRole}" with skills: ${skills}

${stripped.map((j: any) => `${j.i}. ${j.t} at ${j.c} (${j.l})`).join("\n")}

Reply with a JSON array only. No markdown. No explanation. Example:
[{"i":0,"rank":1,"score":9,"reason":"Good React match"},{"i":1,"rank":2,"score":7,"reason":"TypeScript role fits"}]

Rules:
- "i" is the job index from above
- "rank" starts at 1
- "score" is 1-10
- "reason" is under 10 words, no special characters, no quotes inside the string`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }],
    });

    const content = message.content[0];
    if (content.type !== "text") throw new Error("Unexpected response type");

    const cleaned = content.text
      .trim()
      .replace(/^```json\n?/, "")
      .replace(/^```\n?/, "")
      .replace(/\n?```$/, "")
      .trim();

    console.log("Claude response:", cleaned);

    const rankings = JSON.parse(cleaned);

    const rankedJobs = rankings
      .map((r: any) => ({
        ...jobs[r.i],
        rank: r.rank,
        matchScore: r.score,
        matchReason: r.reason,
      }))
      .sort((a: any, b: any) => a.rank - b.rank);

    return NextResponse.json({ rankedJobs, success: true });
  } catch (error: any) {
    console.error("Rank error:", error);
    return NextResponse.json(
      { error: error.message, success: false },
      { status: 500 },
    );
  }
}
