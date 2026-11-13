export const inputClass =
  "w-full rounded-sm border border-line bg-white/60 px-4 py-3 text-base text-ink placeholder:text-stone/60 transition-colors duration-150 focus:border-forest focus:outline-none focus:ring-2 focus:ring-ochre/40 aria-[invalid=true]:border-red-700";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-stone">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
