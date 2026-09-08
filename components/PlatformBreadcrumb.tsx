import Link from "next/link";

export type BreadcrumbItem = {
  label: string;
  href?: string;
  /** Shorter label for narrow screens */
  shortLabel?: string;
};

export function PlatformBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mt-4 min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] font-medium text-[#9aa8b6]">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const full = item.label;
          const short = item.shortLabel || item.label;
          return (
            <li
              key={`${item.label}-${index}`}
              className="flex min-w-0 max-w-full items-center gap-1.5"
            >
              {index > 0 ? (
                <span aria-hidden className="shrink-0">
                  →
                </span>
              ) : null}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="min-w-0 truncate transition hover:text-[#007dff]"
                  title={full}
                >
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{full}</span>
                </Link>
              ) : (
                <span
                  className={`min-w-0 truncate ${isLast ? "text-[#5f6f7f]" : ""}`}
                  title={full}
                >
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{full}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
