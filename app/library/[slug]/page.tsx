import Link from "next/link";
import { notFound } from "next/navigation";
import { loadDevice, loadDevices } from "@/lib/content";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const devices = await loadDevices();
  return devices.map((d) => ({ slug: d.slug }));
}

function formatRange(range: NonNullable<DeviceRange>): string {
  if (Array.isArray(range)) return `${range[0]} – ${range[1]}`;
  return String(range);
}

type DeviceRange =
  | [number | string, number | string]
  | string
  | undefined;

export default async function DevicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const device = await loadDevice(slug);
  if (!device) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <Link
        href="/library"
        className="text-sm text-[var(--muted)] hover:text-[var(--text)]"
      >
        ← Device Library
      </Link>

      <div className="flex items-center gap-3 mt-3 mb-1">
        <h1 className="text-2xl font-semibold">{device.name}</h1>
        <span className="text-xs rounded bg-[var(--panel-2)] text-[var(--muted)] px-2 py-0.5">
          {device.category}
        </span>
        <span className="text-xs rounded bg-[var(--panel-2)] text-[var(--accent-2)] px-2 py-0.5">
          {device.edition}
        </span>
      </div>
      <p className="text-[var(--muted)] mb-6">{device.summary}</p>

      {device.parameters.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-medium mb-3">Parameters</h2>
          <div className="rounded-xl border border-[var(--border)] overflow-hidden">
            {device.parameters.map((p, i) => (
              <div
                key={p.name}
                className={`p-4 ${
                  i % 2 ? "bg-[var(--panel)]" : "bg-[var(--panel-2)]"
                }`}
              >
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-medium">{p.name}</span>
                  {p.range && (
                    <span className="text-xs text-[var(--muted)]">
                      {formatRange(p.range)}
                      {p.unit ? ` ${p.unit}` : ""}
                    </span>
                  )}
                  {p.default !== undefined && (
                    <span className="text-xs text-[var(--muted)]">
                      · default {p.default}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--muted)] mt-1">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {device.use_cases && device.use_cases.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-medium mb-2">Use cases</h2>
          <ul className="list-disc pl-5 text-[var(--muted)] space-y-1">
            {device.use_cases.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </section>
      )}

      {device.tips && device.tips.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-medium mb-2">Tips</h2>
          <ul className="list-disc pl-5 text-[var(--muted)] space-y-1">
            {device.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <Link
        href="/"
        className="inline-block text-sm rounded-lg bg-[var(--accent)] text-black px-4 py-2 font-medium"
      >
        Ask the assistant about {device.name}
      </Link>
    </div>
  );
}
