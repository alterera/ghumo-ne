import { whatsappLink } from "@/lib/whatsapp";

export function WhatsAppFab() {
  return (
    <a
      href={whatsappLink("Hi Ghumo Northeast! I'd like to know more about your upcoming trips.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="press fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-lg hover:bg-[#186a40]"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.500l1.700-5.200A8.500 8.500 0 1 1 21 11.500Z" />
        <path d="M9 8.500c0 3.500 2.500 6 6 6l1.200-1.500-2-1-1 .8c-.9-.4-1.700-1.200-2.100-2.100l.8-1-1-2L9 8.500Z" fill="currentColor" stroke="none" />
      </svg>
    </a>
  );
}
