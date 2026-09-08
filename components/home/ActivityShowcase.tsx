"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PlatformBreadcrumb } from "@/components/PlatformBreadcrumb";
import { formatDateLongId } from "@/lib/daily-report-view";
import type {
  HomeMomentPhoto,
  HomepagePayload,
} from "@/lib/homepage-data";
import { useWibCalendarDay } from "@/lib/use-wib-calendar-day";

type Props = {
  initial: HomepagePayload;
};

const SIZE_CLASS: Record<HomeMomentPhoto["size"], string> = {
  "lg-portrait": "h-[260px] w-[180px] sm:h-[300px] sm:w-[200px]",
  "md-landscape": "h-[190px] w-[250px] sm:h-[210px] sm:w-[280px]",
  "md-portrait": "h-[230px] w-[170px] sm:h-[250px] sm:w-[180px]",
  "sm-landscape": "h-[150px] w-[210px] sm:h-[160px] sm:w-[230px]",
};

function DummyPhotoSurface({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#5BA3FF] via-[#007dff] to-[#003d79]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,184,28,0.35),transparent_45%)]" />
      <div className="absolute bottom-4 left-4 right-4">
        <p className="text-[10px] font-semibold tracking-wide text-white/70 uppercase">
          Sample
        </p>
        <p className="mt-1 text-sm font-semibold text-white">{label}</p>
      </div>
    </div>
  );
}

function AnimatedStat({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 700;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) * (1 - t);
      setDisplay(Math.round(value * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span>{display}</span>;
}

function MomentCard({
  photo,
  usingDummy,
}: {
  photo: HomeMomentPhoto;
  usingDummy: boolean;
}) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[22px] shadow-[0_12px_32px_rgba(0,61,121,0.14)] ${SIZE_CLASS[photo.size]}`}
      aria-hidden
    >
      {photo.url && !usingDummy ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.url}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <DummyPhotoSurface label={photo.branchName} />
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-3.5 pb-3.5 pt-12">
        <p className="truncate text-sm font-semibold text-white">
          {photo.branchName}
        </p>
        <p className="mt-0.5 text-[11px] text-white/80">{photo.dateLabel}</p>
      </div>
    </div>
  );
}

function MomentsMarquee({
  photos,
  usingDummy,
}: {
  photos: HomeMomentPhoto[];
  usingDummy: boolean;
}) {
  const reducedMotion = useRef(false);
  const [animate, setAnimate] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = mq.matches;
    setAnimate(!mq.matches);
    const onChange = () => setAnimate(!mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const loop = photos.length > 0 ? [...photos, ...photos] : [];

  return (
    <div className="relative mt-5 overflow-hidden">
      <div
        className={`flex w-max gap-4 pb-2 ${
          animate && photos.length > 2 ? "activity-marquee-track" : ""
        }`}
      >
        {(animate && photos.length > 2 ? loop : photos).map((photo, index) => (
          <MomentCard
            key={`${photo.id}-${index}`}
            photo={photo}
            usingDummy={usingDummy}
          />
        ))}
      </div>
    </div>
  );
}

export function ActivityShowcase({ initial }: Props) {
  const [data, setData] = useState(initial);
  const wibDay = useWibCalendarDay();
  const lastFetchedDay = useRef(initial.today);

  useEffect(() => {
    setData(initial);
    lastFetchedDay.current = initial.today;
  }, [initial]);

  useEffect(() => {
    if (wibDay === lastFetchedDay.current) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/home");
        if (!res.ok) return;
        const json = (await res.json()) as HomepagePayload;
        if (cancelled) return;
        setData(json);
        lastFetchedDay.current = json.today;
      } catch {
        // keep current snapshot
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wibDay]);

  const hero = data.heroPhotos;
  const glanceItems = [
    { label: "Reports Today", value: data.glance.reportsToday },
    { label: "Active Branches", value: data.glance.activeBranches },
    { label: "Merchant Activities", value: data.glance.merchantActivities },
    { label: "Photos Submitted", value: data.glance.photosSubmitted },
  ];

  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#d7ebfb_0%,transparent_45%),radial-gradient(ellipse_at_top_right,rgba(255,184,28,0.12)_0%,transparent_40%)]"
      />

      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-6 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-[#e4e9ef]"
        >
          <Image
            src="/livin-logo-clean.png"
            alt="livin' by mandiri"
            width={160}
            height={56}
            className="h-8 w-auto object-contain"
            priority
          />
        </Link>
        <Link
          href="/"
          className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
        >
          ← Tools
        </Link>
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <PlatformBreadcrumb
          items={[
            { label: "Transaction & Funding Tools", href: "/", shortLabel: "Tools" },
            { label: "Branch Activity Hub" },
          ]}
        />
      </div>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl gap-8 px-5 pt-8 pb-4 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:pt-10">
        <div className="home-reveal">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
            Branch Activity Hub
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-[#5f6f7f]">
            Pantau aktivitas reporting cabang dalam satu tampilan.
          </p>
          <Link
            href="/activity/tools"
            className="group mt-6 inline-flex items-center gap-2 rounded-full bg-[#007dff] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(0,125,255,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#006ae0]"
          >
            Open Activity Tools
            <span
              aria-hidden
              className="transition duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        </div>

        <div
          className="relative mx-auto h-[280px] w-full max-w-md home-reveal sm:h-[320px] lg:mx-0 lg:max-w-none"
          aria-hidden
        >
          <div className="absolute -top-6 -right-4 h-40 w-40 rounded-full bg-[#ffb81c]/20 blur-3xl" />
          <div className="absolute bottom-4 -left-6 h-36 w-36 rounded-full bg-[#007dff]/15 blur-3xl" />

          <div className="absolute top-2 left-2 h-[70%] w-[58%] overflow-hidden rounded-[28px] shadow-[0_18px_40px_rgba(0,61,121,0.2)] ring-4 ring-white">
            {hero[0]?.url && !data.usingDummy ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hero[0].url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <DummyPhotoSurface
                label={hero[0]?.branchName || "Aktivitas Cabang"}
              />
            )}
          </div>

          <div className="absolute top-10 right-0 h-[42%] w-[48%] overflow-hidden rounded-[22px] shadow-[0_14px_32px_rgba(0,61,121,0.18)] ring-4 ring-white">
            {hero[1]?.url && !data.usingDummy ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hero[1].url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <DummyPhotoSurface
                label={hero[1]?.branchName || "Merchant Visit"}
              />
            )}
          </div>

          <div className="absolute right-4 bottom-6 w-[58%] rounded-2xl bg-white p-3.5 shadow-[0_14px_34px_rgba(0,61,121,0.16)] ring-1 ring-[#e4e9ef]">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#e8eef5]">
                {hero[2]?.url && !data.usingDummy ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={hero[2].url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#ffb81c] to-[#007dff]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wide text-[#4eb0e5] uppercase">
                  Live activity
                </p>
                <p className="truncate text-sm font-semibold text-[#1c2b3a]">
                  {hero[2]?.branchName ||
                    data.recent[0]?.branchName ||
                    "Cabang aktif hari ini"}
                </p>
                <p className="text-xs text-[#7a8a99]">
                  {data.glance.reportsToday > 0
                    ? `${data.glance.reportsToday} laporan hari ini`
                    : "Menunggu laporan hari ini"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Today at a Glance */}
      <section className="relative mx-auto max-w-6xl px-5 pt-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#003d79]">
              Today at a Glance
            </h2>
            <p className="mt-1 text-sm text-[#5f6f7f]">
              Ringkasan aktivitas cabang hari ini.
            </p>
          </div>
          {data.usingDummy ? (
            <span className="rounded-full bg-[#fff8e8] px-3 py-1 text-[10px] font-semibold tracking-wide text-[#92400e] uppercase">
              Development sample
            </span>
          ) : null}
        </div>

        {data.glance.reportsToday === 0 && !data.usingDummy ? (
          <p className="mt-5 text-sm text-[#7a8a99]">
            Belum ada laporan masuk hari ini.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {glanceItems.map((item) => (
              <div key={item.label} className="py-1">
                <p className="font-display text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
                  <AnimatedStat value={item.value} />
                </p>
                <p className="mt-1 text-xs font-medium text-[#7a8a99]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Activity Moments */}
      <section className="relative mx-auto max-w-6xl px-5 pt-12 sm:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-2xl font-semibold text-[#003d79]">
            Activity Moments
          </h2>
          <span className="rounded-full bg-[#eef7ff] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#007dff] uppercase">
            Merchant Activity
          </span>
        </div>
        {data.moments.length > 0 || data.usingDummy ? (
          <p className="mt-2 text-sm font-semibold text-[#1c2b3a]">
            {formatDateLongId(data.selectedDate)}
          </p>
        ) : null}
        <p className="mt-1 max-w-xl text-sm text-[#5f6f7f]">
          Dokumentasi terbaru dari aktivitas Merchant cabang.
        </p>

        {data.moments.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-dashed border-[#b8c9dc] bg-white/50 px-6 py-10 text-center">
            <p className="text-sm text-[#7a8a99]">
              Belum ada dokumentasi aktivitas Merchant.
            </p>
          </div>
        ) : (
          <MomentsMarquee
            photos={data.moments.slice(0, 8)}
            usingDummy={data.usingDummy}
          />
        )}
      </section>

      {/* Recent Activity */}
      {(data.recent.length > 0 || data.usingDummy) && (
        <section className="relative mx-auto max-w-6xl px-5 pt-12 pb-16 sm:px-8">
          <h2 className="font-display text-2xl font-semibold text-[#003d79]">
            Recent Activity
          </h2>
          <p className="mt-1 text-sm text-[#5f6f7f]">
            Pengiriman laporan terbaru dari cabang.
          </p>

          <ul className="mt-5 divide-y divide-[#e4e9ef]">
            {data.recent.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    aria-hidden
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#007dff]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold tracking-wide text-[#1c2b3a] uppercase">
                      {item.branchName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#7a8a99]">
                      mengirim laporan {item.jenisProduk}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-xs font-medium text-[#9aa8b6]">
                  {item.timeLabel}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
