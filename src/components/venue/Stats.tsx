const stats = [
  { value: "10,000", label: "Square Feet of Open Space" },
  { value: "450", label: "Seated Guests" },
  { value: "01", label: "Built-In Catering Bar" },
  { value: "∞", label: "Possibilities" },
];

export const Stats = () => (
  <section className="bg-espresso text-ivory py-20">
    <div className="container grid grid-cols-2 md:grid-cols-4 gap-12">
      {stats.map((s) => (
        <div key={s.label} className="text-center border-l border-gold/30 first:border-l-0 md:first:border-l-0 px-4">
          <div className="font-display text-5xl md:text-6xl text-gold">{s.value}</div>
          <div className="eyebrow text-ivory/60 mt-3">{s.label}</div>
        </div>
      ))}
    </div>
  </section>
);
