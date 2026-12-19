import { BrowseDepartmentsSection } from "@/components/home/browse-departments-section";
import { FeaturedSpecialistsSection } from "@/components/home/featured-specialists-section";
import { FindSpecialistsSection } from "@/components/home/find-specialists-section";
import { HeroSection } from "@/components/home/hero-section";
import { HowCareNestWorksSection } from "@/components/home/how-carenest-works-section";

export default function Home() {
  return (
    <>
      <HeroSection />
      <FeaturedSpecialistsSection />
      <BrowseDepartmentsSection />
      <HowCareNestWorksSection />
      <FindSpecialistsSection />
    </>
  );
}
