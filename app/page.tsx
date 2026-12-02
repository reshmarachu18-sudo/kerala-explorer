
import { preload } from "react-dom";
import Hero from "@/component/hero";
import HeroThree from "@/component/herothree";
import HeroFour from "@/component/herofour";
import HeroTwo from "@/component/herotwo";
import FloatingAIChat from "@/component/ai/FloatingAIChat";

export default function Home() {
  preload("/hero-poster.webp", { as: "image", fetchPriority: "high" });

  return (
    <main>
      <Hero />
      <HeroTwo />
      <HeroThree />
      <HeroFour />
      <FloatingAIChat />
    </main>

  );
}
