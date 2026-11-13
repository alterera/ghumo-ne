import type { Destination } from "../types";

export const destinations: Destination[] = [
  {
    slug: "meghalaya",
    name: "Meghalaya",
    region: "India",
    blurb: "Living root bridges, caves and the cleanest village in Asia.",
    description:
      "The abode of clouds. Meghalaya pairs sacred forests and living root bridges with limestone caves, waterfalls and the crystal rivers of Dawki. Our trips are paced for walking, swimming and sitting with local families.",
    image: "tone:meghalaya",
    map: { x: 38, y: 62 },
  },
  {
    slug: "bhutan",
    name: "Bhutan",
    region: "Kingdom of Bhutan",
    blurb: "Monasteries on cliff edges, a day away from Siliguri.",
    description:
      "A country that measures progress in happiness. We run quick one-day crossings from Phuentsholing and longer journeys to Thimphu, Paro and Punakha, with all permits handled for Indian citizens.",
    image: "tone:bhutan",
    map: { x: 20, y: 40 },
  },
  {
    slug: "kaziranga",
    name: "Kaziranga",
    region: "Assam",
    blurb: "One-horned rhinos at first light.",
    description:
      "A UNESCO World Heritage grassland on the Brahmaputra. Early jeep safaris and elephant-grass sunrises, with naturalists who know every track.",
    image: "tone:kaziranga",
    map: { x: 55, y: 52 },
  },
  {
    slug: "sikkim",
    name: "Sikkim",
    region: "India",
    blurb: "Kanchenjunga mornings and high-altitude lakes.",
    description:
      "From Gangtok's monasteries to Tsomgo Lake and the Yumthang valley. Sikkim is where Himalayan ridgelines feel close enough to touch.",
    image: "tone:sikkim",
    map: { x: 12, y: 28 },
  },
  {
    slug: "arunachal",
    name: "Arunachal Pradesh",
    region: "India",
    blurb: "Tawang, snow passes and the land of dawn-lit mountains.",
    description:
      "Remote and rewarding. Sela Pass, Tawang Monastery and Bumla border roads, on trips built around acclimatisation and safety.",
    image: "tone:arunachal",
    map: { x: 78, y: 28 },
  },
  {
    slug: "nagaland",
    name: "Nagaland",
    region: "India",
    blurb: "Hornbill festival, Naga villages and hill-top dawns.",
    description:
      "Warrior heritage, living traditions and the finest hospitality in the hills. We time departures to the Hornbill Festival and village homestays.",
    image: "tone:nagaland",
    map: { x: 74, y: 62 },
  },
];

export function getDestination(slug: string) {
  return destinations.find((d) => d.slug === slug);
}
