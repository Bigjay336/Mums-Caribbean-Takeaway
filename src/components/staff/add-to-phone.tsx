// Collapsible guide for putting the staff screen on a phone's home screen.
// Pure markup (no client state) so it works in server and client components.
export function AddToPhone({ tone = "light" }: { tone?: "light" | "dark" }) {
  const box =
    tone === "dark"
      ? "border-cream/20 bg-ink-soft text-cream"
      : "border-ink/10 bg-white text-ink";
  const muted = tone === "dark" ? "text-cream/70" : "text-ink/70";
  return (
    <details className={`group rounded-xl border px-4 py-3 text-sm ${box}`}>
      <summary className="cursor-pointer list-none font-semibold">
        Put this on your phone like an app
        <span className="ml-1 text-xs opacity-60 group-open:hidden">(tap to open)</span>
      </summary>
      <div className={`mt-3 space-y-3 ${muted}`}>
        <div>
          <p className="font-semibold">iPhone (use Safari)</p>
          <ol className="ml-5 list-decimal space-y-0.5">
            <li>Open this page in Safari.</li>
            <li>Tap the Share button (the square with an arrow).</li>
            <li>Scroll down and tap Add to Home Screen.</li>
            <li>Tap Add. Open it from the new Mum&rsquo;s Stock icon.</li>
          </ol>
        </div>
        <div>
          <p className="font-semibold">Android (use Chrome)</p>
          <ol className="ml-5 list-decimal space-y-0.5">
            <li>Open this page in Chrome.</li>
            <li>Tap the three dots at the top right.</li>
            <li>Tap Install app, or Add to Home screen.</li>
            <li>Open it from the new Mum&rsquo;s Stock icon.</li>
          </ol>
        </div>
        <p className="text-xs">You stay signed in, so you only need your PIN again if you sign out.</p>
      </div>
    </details>
  );
}
