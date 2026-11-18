type Option = { value: string; label: string };

/** Selector segmentado accesible (grupo de radios con apariencia de botones). */
export function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex overflow-hidden rounded-md border-[1.5px] border-ink"
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`px-3 py-1 text-sm font-medium ${on ? "bg-ink text-white" : "bg-white text-ink hover:bg-line"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
