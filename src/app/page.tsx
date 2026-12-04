import { Hero } from "@/components/sections/Hero";
import { Ticker } from "@/components/sections/Ticker";
import { Manifesto } from "@/components/sections/Manifesto";
import { LabStack } from "@/components/sections/LabStack";
import { Principles } from "@/components/sections/Principles";
import { FinalCta } from "@/components/sections/FinalCta";

export default function Home() {
  return (
    <>
      <Hero />
      <Ticker />
      <Manifesto />
      <LabStack />
      <Principles />
      <FinalCta />
    </>
  );
}
