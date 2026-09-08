import Link from "next/link";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function PlatformBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mt-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#9aa8b6]">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 ? <span aria-hidden>→</span> : null}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="transition hover:text-[#007dff]"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? "text-[#5f6f7f]" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
