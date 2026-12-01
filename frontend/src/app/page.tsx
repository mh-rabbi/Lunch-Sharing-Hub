import type { Metadata } from "next";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { LandingNav } from "@/components/landing/LandingNav";
import { ProblemStory } from "@/components/landing/ProblemStory";
import {
  ActivityCalendar,
  FinalCta,
  Footer,
  Hero,
  HowItWorks,
  ProductPreview,
  Solution,
} from "@/components/landing/Sections";

export const metadata: Metadata = {
  title: { absolute: "Neoscoder LunchShare — share your unused office meal" },
};

/** Public landing (design §8). Static HTML; motion is progressive enhancement. */
export default function LandingPage() {
  return (
    <>
      <LandingNav />
      <main>
        <Hero />
        <ProblemStory />
        <Solution />
        <HowItWorks />
        <ProductPreview />
        <ActivityCalendar />
        <FinalCta />
      </main>
      <Footer />
      <LandingMotion />
    </>
  );
}
