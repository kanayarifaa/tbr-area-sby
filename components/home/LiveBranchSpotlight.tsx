"use client";

import type { HomeBestBranch } from "@/lib/homepage-data";

type Props = {
  bestBranch: HomeBestBranch | null;
  usingDummy: boolean;
};

function BestBranchVisual({
  bestBranch,
  usingDummy,
  className,
}: {
  bestBranch: HomeBestBranch | null;
  usingDummy: boolean;
  className: string;
}) {
  const photoUrl =
    !usingDummy && bestBranch?.photos[0]?.url
      ? bestBranch.photos[0].url
      : undefined;

  const showBreakdown =
    Boolean(bestBranch) &&
    bestBranch!.breakdown.length >= 2 &&
    bestBranch!.breakdown.length <= 4;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#5BA3FF] via-[#007dff] to-[#003d79]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#003d79]/92 via-[#003d79]/55 to-[#007dff]/25" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(255,184,28,0.28),transparent_42%)]" />
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
          backgroundSize: "14px 14px",
        }}
      />

      <div className="relative flex h-full flex-col justify-end px-4 pb-4 pt-10 sm:px-5 sm:pb-5">
        <div className="flex items-center gap-2">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9fd0ff] uppercase sm:text-[11px]">
            Best Branch
          </p>
          {bestBranch ? (
            <span className="inline-flex items-center rounded-full bg-[#ffb81c]/95 px-2 py-0.5 text-[9px] font-bold tracking-wide text-[#003d79] uppercase shadow-[0_2px_8px_rgba(255,184,28,0.35)]">
              #1
            </span>
          ) : null}
        </div>

        {bestBranch ? (
          <>
            <p className="mt-2 max-w-[18rem] font-display text-[1.35rem] leading-[1.15] font-semibold tracking-tight text-white break-words sm:text-2xl">
              {bestBranch.branchName}
            </p>
            <p className="mt-2.5 text-sm font-semibold tracking-wide text-[#ffb81c] uppercase sm:text-[15px]">
              {bestBranch.totalAkuisisi} Akuisisi
            </p>
            <p className="mt-1 text-[11px] leading-snug text-white/80 sm:text-xs">
              Perolehan tertinggi hari ini
            </p>
            {showBreakdown ? (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                {bestBranch.breakdown.map((item) => (
                  <p
                    key={item.key}
                    className="text-[10px] font-medium tracking-wide text-white/70 uppercase"
                  >
                    <span className="text-white/90">{item.label}</span>{" "}
                    {item.count}
                  </p>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <>
            <p className="mt-2 max-w-[18rem] font-display text-[1.25rem] leading-snug font-semibold tracking-tight text-white sm:text-xl">
              Belum ada perolehan hari ini
            </p>
            <p className="mt-2 text-[11px] leading-snug text-white/75 sm:text-xs">
              Menunggu laporan akuisisi cabang
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function LiveRankingCard({
  bestBranch,
  className,
}: {
  bestBranch: HomeBestBranch | null;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-white/95 p-3.5 shadow-[0_14px_34px_rgba(0,61,121,0.16)] ring-1 ring-[#e4e9ef] backdrop-blur-[2px] ${className ?? ""}`}
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
            bestBranch
              ? "bg-[#ffb81c] shadow-[0_0_0_3px_rgba(255,184,28,0.28)]"
              : "bg-[#c5d0dc]"
          }`}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#4eb0e5] uppercase">
            Live Ranking
          </p>
          {bestBranch ? (
            <>
              <p className="mt-1 text-[11px] font-semibold tracking-wide text-[#007dff] uppercase">
                #1 · Best Branch
              </p>
              <p className="mt-1 text-[13px] leading-snug font-semibold tracking-wide text-[#1c2b3a] uppercase break-words whitespace-normal sm:text-sm">
                {bestBranch.branchName}
              </p>
              <p className="mt-1 text-xs leading-snug font-medium text-[#007dff]">
                {bestBranch.totalAkuisisi} akuisisi hari ini
              </p>
              {bestBranch.updatedLabel ? (
                <p className="mt-1 text-[11px] text-[#7a8a99]">
                  {bestBranch.updatedLabel}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="mt-1 text-[13px] leading-snug font-semibold text-[#1c2b3a] sm:text-sm">
                Belum ada peringkat
              </p>
              <p className="mt-1 text-xs leading-snug text-[#7a8a99]">
                Menunggu laporan cabang hari ini
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function LiveBranchSpotlight({ bestBranch, usingDummy }: Props) {
  return (
    <div
      className="relative mx-auto w-full max-w-md lg:mx-0 lg:h-[320px] lg:max-w-none"
      role="region"
      aria-label="Best Branch"
      aria-live="polite"
    >
      <div className="pointer-events-none absolute -top-6 -right-4 hidden h-40 w-40 rounded-full bg-[#ffb81c]/20 blur-3xl lg:block" />
      <div className="pointer-events-none absolute bottom-4 -left-6 hidden h-36 w-36 rounded-full bg-[#007dff]/15 blur-3xl lg:block" />

      {/* Mobile / tablet: visual then ranking card */}
      <div className="flex flex-col gap-4 lg:hidden">
        <BestBranchVisual
          bestBranch={bestBranch}
          usingDummy={usingDummy}
          className="relative h-[220px] w-full rounded-[24px] shadow-[0_18px_40px_rgba(0,61,121,0.2)] ring-4 ring-white sm:h-[260px]"
        />
        <LiveRankingCard bestBranch={bestBranch} className="relative w-full" />
      </div>

      {/* Desktop layered composition */}
      <div className="absolute inset-0 hidden lg:block">
        <BestBranchVisual
          bestBranch={bestBranch}
          usingDummy={usingDummy}
          className="absolute top-2 left-2 h-[78%] w-[72%] rounded-[28px] shadow-[0_18px_40px_rgba(0,61,121,0.2)] ring-4 ring-white"
        />
        <LiveRankingCard
          bestBranch={bestBranch}
          className="absolute right-4 bottom-6 w-[58%] max-w-[17.5rem]"
        />
      </div>
    </div>
  );
}
