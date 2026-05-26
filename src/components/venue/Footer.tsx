export const Footer = () => (
  <footer className="bg-ink text-canvas/60 py-14 border-t border-canvas/10">
    <div className="container grid md:grid-cols-3 gap-10 items-start">
      <div>
        <div className="flex items-baseline gap-2 text-canvas">
          <span className="font-display text-xl tracking-tight">Legacy</span>
          <span className="eyebrow text-canvas/50">Events</span>
        </div>
        <p className="text-sm mt-4 max-w-xs leading-relaxed">
          A 4,000 sq ft event hall for life's most important nights.
        </p>
      </div>
      <div className="text-sm space-y-2">
        <div className="eyebrow text-clay-soft mb-3">Hours</div>
        <p>Tours by appointment</p>
        <p>Mon – Sun · 10am – 8pm</p>
      </div>
      <div className="text-sm space-y-2">
        <div className="eyebrow text-clay-soft mb-3">Contact</div>
        <p>(555) 248-7890</p>
        <p>events@legacyevents.com</p>
      </div>
    </div>
    <div className="container mt-12 pt-6 border-t border-canvas/10 text-xs text-canvas/40 flex flex-col md:flex-row justify-between gap-2">
      <p>© {new Date().getFullYear()} Legacy Events. All rights reserved.</p>
      <p>Crafted for unforgettable evenings.</p>
    </div>
  </footer>
);
