const items = [
  { span: "md:col-span-2 md:row-span-2", h: "h-[560px]" },
  { span: "", h: "h-[270px]" },
  { span: "", h: "h-[270px]" },
  { span: "md:col-span-2", h: "h-[280px]" },
  { span: "", h: "h-[280px]" },
  { span: "", h: "h-[280px]" },
];

export const Gallery = () => (
  <section id="gallery" className="py-28 md:py-36 bg-espresso">
    <div className="container">
      <div className="max-w-2xl mb-16">
        <p className="eyebrow text-gold mb-5">Gallery</p>
        <h2 className="text-4xl md:text-6xl text-ivory leading-[1.05] text-balance font-sans">
          A room that knows how to dress for the occasion.
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 md:auto-rows-[270px] gap-3">
        {items.map((it, i) => (
          <div
            key={i}
            className={`overflow-hidden bg-ivory/5 border border-ivory/10 ${it.span} ${it.h} flex items-center justify-center`}
          >
            <span className="eyebrow text-ivory/30">Photo {i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  </section>
);
