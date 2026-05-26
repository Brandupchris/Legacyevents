import { Amenities } from "@/components/venue/Amenities";
import { Footer } from "@/components/venue/Footer";
import { BackLink } from "@/components/venue/BackLink";

const AmenitiesPage = () => (
  <main className="bg-background">
    <div className="container pt-10 md:pt-14">
      <BackLink />
    </div>
    <Amenities />
    <Footer />
  </main>
);

export default AmenitiesPage;
