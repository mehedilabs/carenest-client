import { FeaturedSpecialistsSection } from "@/components/home/featured-specialists-section";
import { FindSpecialistsSection } from "@/components/home/find-specialists-section";
import { HeroSection } from "@/components/home/hero-section";

export default function Home() {
  return (
    <>
      <HeroSection />
      <FeaturedSpecialistsSection />
      <FindSpecialistsSection />
    </>
  );
}
