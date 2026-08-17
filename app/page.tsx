"use client";

import { useState, useEffect, useRef } from "react";

interface Job {
  title: string;
  company: string;
  location: string;
  salary: string;
  summary: string;
  link: string;
  rank?: number;
  matchScore?: number;
  matchReason?: string;
}

const PROXY_LOCATIONS = [
  "US · Ashburn, VA",
  "US · Dallas, TX",
  "DE · Frankfurt",
  "UK · London",
  "SG · Singapore",
  "CA · Toronto",
  "NL · Amsterdam",
  "US · San Jose, CA",
];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [location, setLocation] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [skills, setSkills] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState("");
  const [activeIp, setActiveIp] = useState(0);
  const ipInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (loading) {
      ipInterval.current = setInterval(() => {
        setActiveIp((i) => (i + 1) % PROXY_LOCATIONS.length);
      }, 550);
    } else if (ipInterval.current) {
      clearInterval(ipInterval.current);
    }
    return () => {
      if (ipInterval.current) clearInterval(ipInterval.current);
    };
  }, [loading]);

  const handleSearch = async () => {
    if (!searchQuery || !targetRole || !skills) {
      setError("Please fill in all fields");
      return;
    }

    const cleanQuery = searchQuery.trim();
    const cleanLocation = location.trim();

    setLoading(true);
    setError("");
    setJobs([]);

    try {
      setStep("Routing through DataImpulse residential proxy...");
      const scrapeRes = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ searchQuery: cleanQuery, location: cleanLocation }),
      });
      const scrapeData = await scrapeRes.json();
      if (!scrapeData.success) throw new Error(scrapeData.error);
      if (scrapeData.jobs.length === 0)
        throw new Error("No jobs found. Try a different search term.");

      setStep(`Ranking ${scrapeData.jobs.length} listings with Claude...`);
      const rankRes = await fetch("/api/rank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobs: scrapeData.jobs,
          targetRole,
          skills,
        }),
      });
      const rankData = await rankRes.json();
      if (!rankData.success) throw new Error(rankData.error);

      setJobs(rankData.rankedJobs);
      setStep("");
    } catch (err: any) {
      setError(err.message);
      setStep("");
    } finally {
      setLoading(false);
    }
  };

  const getScoreStyles = (score: number) => {
    if (score >= 8)
      return { text: "text-[#2DD4BF]", ring: "ring-[#2DD4BF]/30", bg: "bg-[#2DD4BF]/10" };
    if (score >= 5)
      return { text: "text-[#F5B942]", ring: "ring-[#F5B942]/30", bg: "bg-[#F5B942]/10" };
    return { text: "text-[#F5716B]", ring: "ring-[#F5716B]/30", bg: "bg-[#F5716B]/10" };
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";

  return (
    <main className="min-h-screen bg-[#0A0E14] text-[#E5E7EB] font-[var(--font-body)] selection:bg-[#2DD4BF]/30">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-[#2DD4BF]/[0.06] blur-[120px]" />
      </div>

      <div className="relative max-w-3xl mx-auto px-4 py-12">

        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-5 px-3 py-1 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.06]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#2DD4BF]" />
            </span>
            <span className="text-[11px] font-[var(--font-mono)] tracking-wider text-[#2DD4BF] uppercase">
              Live proxy network
            </span>
          </div>

          <h1 className="font-[var(--font-display)] text-[2.75rem] leading-[1.05] font-bold tracking-tight text-white mb-3">
            AI Job Scraper<span className="text-[#2DD4BF]">.</span>
          </h1>
          <p className="text-[#8B95A7] text-[15px] max-w-md mx-auto leading-relaxed">
            Fetches live listings through{" "}
            <a
              href="https://dataimpulse.com/?utm_source=youtube&utm_medium=video&utm_campaign=sujananand6155"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2DD4BF] font-medium hover:text-[#5EEAD4] transition-colors border-b border-[#2DD4BF]/30 hover:border-[#2DD4BF]"
            >
              DataImpulse
            </a>{" "}
            residential proxies, ranked by Claude AI
          </p>
        </div>

        {/* Search Console */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#12161F] shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_20px_60px_-15px_rgba(0,0,0,0.6)] overflow-hidden mb-6">

          {/* Console title bar */}
          <div className="flex items-center gap-2 px-5 py-3 border-b border-white/[0.06] bg-white/[0.015]">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5716B]/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5B942]/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#2DD4BF]/70" />
            </div>
            <span className="ml-2 text-[11px] font-[var(--font-mono)] text-[#5A6478] tracking-wide">
              search.query
            </span>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Job Title / Keywords"
                placeholder="React Developer"
                value={searchQuery}
                onChange={setSearchQuery}
              />
              <Field
                label="Location"
                placeholder="Remote"
                value={location}
                onChange={setLocation}
              />
            </div>
            <Field
              label="Your Target Role"
              placeholder="Full Stack AI Engineer"
              value={targetRole}
              onChange={setTargetRole}
            />
            <Field
              label="Your Skills"
              placeholder="React Native, Next.js, FastAPI, Claude API"
              value={skills}
              onChange={setSkills}
            />

            <button
              onClick={handleSearch}
              disabled={loading}
              className="group relative w-full overflow-hidden rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] disabled:bg-[#1E2530] disabled:cursor-not-allowed text-[#0A0E14] disabled:text-[#5A6478] font-semibold py-3 text-sm transition-colors"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <Spinner />
                    Searching
                  </>
                ) : (
                  <>
                    Find &amp; Rank Jobs
                    <ArrowIcon />
                  </>
                )}
              </span>
            </button>
          </div>
        </div>

        {/* Live proxy route strip */}
        {loading && (
          <div className="rounded-xl border border-white/[0.06] bg-[#12161F] px-5 py-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-[var(--font-mono)] text-[#5A6478] uppercase tracking-wider">
                {step}
              </span>
              <span className="text-[11px] font-[var(--font-mono)] text-[#2DD4BF]">
                {PROXY_LOCATIONS[activeIp]}
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/[0.05] overflow-hidden">
              <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#2DD4BF] to-transparent animate-[slide_1.1s_ease-in-out_infinite]" />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-[#F5716B]/20 bg-[#F5716B]/[0.06] px-5 py-3.5 mb-4 text-[#F5716B] text-sm font-[var(--font-mono)]">
            ⚠ {error}
          </div>
        )}

        {/* Results */}
        {jobs.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-5 px-1">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                {jobs.length} matches found
              </h2>
              <span className="text-[11px] font-[var(--font-mono)] text-[#5A6478] uppercase tracking-wider">
                sorted by fit
              </span>
            </div>

            <div className="space-y-3">
              {jobs.map((job, index) => {
                const s = getScoreStyles(job.matchScore || 0);
                return (
                  <div
                    key={index}
                    className="group rounded-2xl border border-white/[0.07] bg-[#12161F] hover:border-white/[0.14] hover:bg-[#151A24] transition-all p-5"
                  >
                    <div className="flex items-start gap-4">
                      {/* Company avatar */}
                      <div className="shrink-0 w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center font-[var(--font-mono)] text-xs font-bold text-[#8B95A7]">
                        {initials(job.company)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-[10px] font-[var(--font-mono)] text-[#5A6478]">
                                #{String(job.rank).padStart(2, "0")}
                              </span>
                            </div>
                            <h3 className="text-[15px] font-semibold text-white truncate">
                              {job.title}
                            </h3>
                            <p className="text-[13px] text-[#8B95A7] mt-0.5">
                              {job.company} <span className="text-[#3D4557]">·</span> {job.location}
                            </p>
                          </div>

                          {job.matchScore !== undefined && (
                            <div
                              className={`shrink-0 flex flex-col items-center justify-center w-14 h-14 rounded-xl ring-1 ${s.ring} ${s.bg}`}
                            >
                              <span className={`text-lg font-bold font-[var(--font-mono)] ${s.text}`}>
                                {job.matchScore}
                              </span>
                              <span className="text-[9px] text-[#5A6478] -mt-0.5">/10</span>
                            </div>
                          )}
                        </div>

                        {job.matchReason && (
                          <p className="text-[13px] text-[#A8B0C0] bg-white/[0.03] border border-white/[0.05] rounded-lg px-3 py-2 mt-3">
                            {job.matchReason}
                          </p>
                        )}

                        {job.salary && job.salary !== "Not specified" && (
                          <p className="text-[12px] font-[var(--font-mono)] text-[#2DD4BF] mt-2">
                            {job.salary}
                          </p>
                        )}

                        {job.link && (
                          <a
                            href={job.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#5A6478] hover:text-[#2DD4BF] transition-colors mt-3"
                          >
                            View listing
                            <ArrowIcon small />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loading && jobs.length === 0 && !error && (
          <div className="text-center py-10">
            <p className="text-[13px] font-[var(--font-mono)] text-[#3D4557]">
              awaiting query...
            </p>
          </div>
        )}
      </div>

      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap");
        :root {
          --font-display: "Space Grotesk", sans-serif;
          --font-body: "Inter", sans-serif;
          --font-mono: "IBM Plex Mono", monospace;
        }
        @keyframes slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </main>
  );
}

function Field({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-[11px] font-[var(--font-mono)] text-[#5A6478] uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/[0.03] border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-[14px] text-white placeholder:text-[#3D4557] focus:outline-none focus:border-[#2DD4BF]/50 focus:bg-white/[0.05] transition-colors"
      />
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

function ArrowIcon({ small }: { small?: boolean }) {
  return (
    <svg
      className={small ? "w-3 h-3" : "w-4 h-4 transition-transform group-hover:translate-x-0.5"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}