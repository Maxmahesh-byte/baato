import { MessageCircle } from "lucide-react";
import { whatsappHref } from "@/lib/checkout";
import { formatWhatsappDisplay, generalWhatsappMessage } from "@/lib/whatsapp";
import { trackDemand } from "@/lib/demand";

export function WhatsappFloat({ whatsappE164 }: { whatsappE164: string }) {
  return (
    <a
      href={whatsappHref(whatsappE164, generalWhatsappMessage())}
      className="fixed bottom-20 right-4 z-40 inline-flex h-14 items-center gap-2 rounded-full bg-[#128C7E] px-4 text-sm font-semibold text-white shadow-lg lg:bottom-6"
      aria-label={`WhatsApp ${formatWhatsappDisplay(whatsappE164)}`}
      onClick={() => trackDemand("wa_click", "general", "whatsapp")}
    >
      <MessageCircle className="size-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
