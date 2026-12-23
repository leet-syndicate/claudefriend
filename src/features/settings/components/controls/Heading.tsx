export function Heading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="pt-5 pb-1">
      <h3 className="text-xs font-semibold tracking-wide text-white/70 uppercase">
        {title}
      </h3>
      <p className="mt-1 text-xs text-white/35">{hint}</p>
    </div>
  );
}
