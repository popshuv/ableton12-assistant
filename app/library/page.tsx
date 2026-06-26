import Link from "next/link";
import { loadDevices } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const devices = await loadDevices();
  const byCategory = new Map<string, typeof devices>();
  for (const d of devices) {
    const list = byCategory.get(d.category) ?? [];
    list.push(d);
    byCategory.set(d.category, list);
  }
  const categories = [...byCategory.keys()].sort();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-semibold mb-1 tracking-tight">
        Device Library
      </h1>
      <p className="text-[var(--muted)] mb-8">
        Curated reference for Ableton Live 12 Standard devices and their
        parameters.
      </p>

      {devices.length === 0 && (
        <p className="text-[var(--muted)]">
          No devices found. Add YAML specs under{" "}
          <code>content/devices/</code>.
        </p>
      )}

      {categories.map((cat) => (
        <section key={cat} className="mb-10">
          <h2 className="text-sm uppercase tracking-wide text-[var(--muted)] mb-3">
            {cat}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {byCategory.get(cat)!.map((d) => (
              <Link
                key={d.slug}
                href={`/library/${d.slug}`}
                className="group block rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 hover:border-[color-mix(in_srgb,var(--accent)_50%,var(--border))] hover:bg-[var(--panel-2)] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium group-hover:text-white transition-colors">
                    {d.name}
                  </h3>
                  {d.edition !== "standard" && (
                    <span className="text-[10px] uppercase rounded bg-[var(--panel-3)] text-[var(--accent-2)] px-1.5 py-0.5">
                      {d.edition}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--muted)] line-clamp-3">
                  {d.summary}
                </p>
                <p className="text-xs text-[var(--muted-2)] mt-3">
                  {d.parameters.length} parameters
                </p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
