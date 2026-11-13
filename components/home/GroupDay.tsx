"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

const beats = [
  { n: "01", title: "We gather", text: "Meet your group at the pickup point. Everyone is introduced, permits and IDs are checked, and your trip lead walks you through the day." },
  { n: "02", title: "We travel together", text: "One vehicle plan, planned stops and no rushing. Roads in the Northeast are slow, so we build the time in." },
  { n: "03", title: "We explore", text: "Local guides take you into villages, forests and monasteries. Free time is real free time." },
  { n: "04", title: "We come home", text: "Back at the drop point with photos, stories and a WhatsApp group that stays alive long after the trip." },
];

function Beat({ i, progress, reduce }: { i: number; progress: MotionValue<number>; reduce: boolean | null }) {
  const a = i / beats.length;
  const b = (i + 1) / beats.length;
  const opacity = useTransform(progress, [a, a + 0.04, b - 0.04, b], [i === 0 ? 1 : 0, 1, 1, i === beats.length - 1 ? 1 : 0]);
  const y = useTransform(progress, [a, a + 0.06, b - 0.04, b], [reduce ? 0 : 24, 0, 0, reduce ? 0 : -16]);
  const b0 = beats[i];
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-0 flex flex-col justify-center">
      <p className="font-serif text-6xl text-ochre md:text-8xl">{b0.n}</p>
      <h3 className="mt-4 font-serif text-4xl md:text-6xl">{b0.title}</h3>
      <p className="mt-5 max-w-md leading-relaxed text-paper/80">{b0.text}</p>
    </motion.div>
  );
}

export function GroupDay() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section ref={ref} className="relative h-[400vh] bg-forest text-paper" aria-labelledby="group-title">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 md:grid-cols-[1fr_1.2fr] md:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-ochre">A day with the group</p>
            <h2 id="group-title" className="mt-4 font-serif text-3xl leading-tight md:text-4xl">
              How a Ghumo trip really goes.
            </h2>
            <div className="mt-8 h-px w-full bg-paper/20">
              <motion.div style={{ scaleX: bar }} className="h-px origin-left bg-ochre" />
            </div>
          </div>
          <div className="relative h-72 md:h-96">
            {beats.map((_, i) => (
              <Beat key={i} i={i} progress={scrollYProgress} reduce={reduce} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
