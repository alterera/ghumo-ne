import { Suspense } from "react";
import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { Manifesto } from "@/components/home/Manifesto";
import { JourneysRail } from "@/components/home/JourneysRail";
import { NortheastMap } from "@/components/home/NortheastMap";
import { GroupDay } from "@/components/home/GroupDay";
import { Departures } from "@/components/home/Departures";
import { WhyUs } from "@/components/home/WhyUs";
import { Voices } from "@/components/home/Voices";
import { HowItWorks } from "@/components/home/HowItWorks";
import { FinalCta } from "@/components/home/FinalCta";
import { JsonLd } from "@/components/seo/JsonLd";
import { siteConfig } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Ghumo Northeast | Group Trips in Northeast India & Bhutan" },
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: siteConfig.name,
          url: siteConfig.url,
        }}
      />
      <Hero />
      <Manifesto />
      <Suspense fallback={<div className="h-[600px] bg-paper-2" />}>
        <JourneysRail />
      </Suspense>
      <NortheastMap />
      <GroupDay />
      <Suspense fallback={<div className="h-[500px]" />}>
        <Departures />
      </Suspense>
      <WhyUs />
      <Suspense fallback={<div className="h-[300px]" />}>
        <Voices />
      </Suspense>
      <HowItWorks />
      <FinalCta />
    </>
  );
}
