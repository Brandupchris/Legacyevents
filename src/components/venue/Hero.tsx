import { Link } from "react-router-dom";
import heroVenue from "@/assets/hero-venue.jpg";

export const Hero = () => {
  return (
    <section id="top" className="relative min-h-screen w-full overflow-hidden bg-ink">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroVenue})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/55 to-ink/85" />
      <div className="absolute inset-0 noise opacity-30" />

      <div className="relative z-10 container min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center text-center py-20">
        <div className="max-w-4xl animate-fade-up flex flex-col items-center">
          <div className="flex items-center gap-3 mb-8">
            <span className="h-px w-10 bg-canvas" />
            <p className="eyebrow text-canvas">Est. 2024</p>
            <span className="h-px w-10 bg-canvas" />
          </div>

          <h1 className="font-display text-canvas text-[2.75rem] sm:text-6xl md:text-8xl leading-[0.95] text-balance">
            Spaces for the moments
            <br />
            you'll <em className="font-light not-italic">never forget.</em>
          </h1>

          <div className="mt-12 flex flex-col sm:flex-row gap-3 items-center">
            <Link
              to="/start"
              className="inline-flex items-center bg-canvas text-ink hover:bg-ink hover:text-canvas border border-canvas transition-colors px-7 py-4 text-xs tracking-[0.25em] uppercase"
            >
              Explore Our Venue
            </Link>
            <Link
              to="/book-tour"
              className="inline-flex items-center bg-transparent text-canvas hover:bg-canvas hover:text-ink border border-canvas transition-colors px-7 py-4 text-xs tracking-[0.25em] uppercase"
            >
              Book a Tour
            </Link>
          </div>
        </div>
      </div>

    </section>
  );
};
