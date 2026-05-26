import { Gallery } from "@/components/venue/Gallery";
import { Footer } from "@/components/venue/Footer";
import { BackLink } from "@/components/venue/BackLink";

const GalleryPage = () => (
  <main className="bg-background">
    <div className="container pt-10 md:pt-14">
      <BackLink />
    </div>
    <Gallery />
    <Footer />
  </main>
);

export default GalleryPage;
