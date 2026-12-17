export function Title({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl">{children}</h1>
      {action}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {title && <h2 className="mb-3 text-xl">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "col-span-full" : ""}`}>
      <span className="label text-[.95rem]">{label}</span>
      {children}
    </label>
  );
}

export function Checks({ name, options, selected }: { name: string; options: readonly (string | { id: string; label: string })[]; selected: readonly string[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {options.map((o) => {
        const value = typeof o === "string" ? o : o.id;
        return (
          <label key={value} className="flex items-center gap-2">
            <input type="checkbox" name={name} value={value} defaultChecked={selected.includes(value)} className="h-4 w-4 accent-clay" />
            {typeof o === "string" ? o : o.label}
          </label>
        );
      })}
    </div>
  );
}

export function Badge({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "good" | "warn" | "bad" }) {
  const tones = { plain: "bg-ivory", good: "bg-[#e4eee0] text-[#24491e]", warn: "bg-[#fbecc8] text-[#6b4a05]", bad: "bg-[#f8dfdc] text-[#8c1d16]" };
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${tones[tone]}`}>{children}</span>;
}

/** One measure per chart, one colour, every bar labelled with its value. */
export function Bars({ rows, empty = "Nothing to show yet." }: { rows: { label: string; value: number }[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-muted">{empty}</p>;
  return (
    <table className="w-full text-[.95rem]">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} title={`${r.label}: ${r.value}`} className="hover:bg-ivory">
            <th scope="row" className="w-2/5 py-1 pr-3 text-left font-medium">{r.label}</th>
            <td className="py-1">
              <div className="flex items-center gap-2">
                <div className="h-3 rounded-r bg-clay" style={{ width: `${(r.value / max) * 85}%`, minWidth: r.value ? 3 : 0 }} />
                <span className="tabular-nums">{r.value}</span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: React.ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-[.95rem] text-muted">{label}</p>
      <p className="text-3xl font-semibold">{value}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </>
  );
  return href ? <a href={href} className="card block p-4 hover:border-clay">{body}</a> : <div className="card p-4">{body}</div>;
}
