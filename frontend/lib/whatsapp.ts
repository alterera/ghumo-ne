import { siteConfig } from "./seo";

export function whatsappLink(message: string) {
  return `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function bookingMessage(p: {
  trip: string;
  date: string;
  travellers: number;
  name: string;
  phone: string;
}) {
  return `Hi Ghumo Northeast! I'd like to book "${p.trip}" departing ${p.date} for ${p.travellers} traveller${p.travellers > 1 ? "s" : ""}. Name: ${p.name}, phone: ${p.phone}.`;
}
