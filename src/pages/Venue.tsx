import { About } from "@/components/venue/About";
import { Footer } from "@/components/venue/Footer";
import { BackLink } from "@/components/venue/BackLink";

const Venue = () => (
  <main className="bg-background">
    <div className="container pt-10 md:pt-14">
      <BackLink />
    </div>
    <About />
    <Footer />
  </main>
);

export default Venue;
