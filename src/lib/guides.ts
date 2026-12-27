export type Guide = {
  slug: string;
  title: string;
  titleNe: string;
  description: string;
  sections: { heading: string; headingNe: string; body: string; bodyNe: string }[];
  related: { label: string; to: string }[];
};

export const guides: Guide[] = [
  {
    slug: "ask-with-a-photo",
    title: "How to ask for a part with a photo",
    titleNe: "फोटोसहित पार्ट कसरी सोध्ने",
    description:
      "Share the vehicle, the year, and a photo of the old part, chassis plate, or Bluebook.",
    sections: [
      {
        heading: "What to send",
        headingNe: "के पठाउने",
        body: "Write the make, model, and year. If you know the workshop name, such as shocker or clutch plate, add that too. A clear photo of the old part, the chassis plate, or the vehicle page of the Bluebook helps us match the part.",
        bodyNe:
          "मेक, मोडेल र वर्ष लेख्नुहोस्। शकर वा क्लच प्लेट जस्तो वर्कसपको नाम थाहा भए त्यो पनि लेख्नुहोस्। पुरानो पार्ट, च्यासिस प्लेट वा ब्लूबुकको गाडी विवरण पृष्ठको स्पष्ट फोटोले पार्ट मिलाउन सजिलो हुन्छ।",
      },
      {
        heading: "Cover personal details",
        headingNe: "व्यक्तिगत विवरण छोप्नुहोस्",
        body: "Before you photograph a Bluebook, cover the owner name, address, citizenship number, and phone number. We only need the vehicle make, model, year, and the chassis or engine number if it is printed.",
        bodyNe:
          "ब्लूबुकको फोटो खिच्नुअघि मालिकको नाम, ठेगाना, नागरिकता नम्बर र फोन नम्बर छोप्नुहोस्। हामीलाई गाडीको मेक, मोडेल, वर्ष र छापिएको भए च्यासिस वा इन्जिन नम्बर मात्र चाहिन्छ।",
      },
      {
        heading: "Attach the photo yourself",
        headingNe: "फोटो आफैं जोड्नुहोस्",
        body: "The quote form opens WhatsApp or email with the vehicle details already filled in. Attach the photo in that chat or email. This website does not keep Bluebook images.",
        bodyNe:
          "कोट फारमले गाडीको विवरण भरिएको व्हाट्सएप वा इमेल खोल्छ। फोटो त्यो च्याट वा इमेलमा जोड्नुहोस्। यो वेबसाइटमा ब्लूबुकका तस्बिर राखिँदैन।",
      },
    ],
    related: [
      { label: "Request a quote", to: "/quote" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    slug: "car-service-kit",
    title: "What a routine car service usually needs",
    titleNe: "कारको नियमित सर्भिसमा के चाहिन्छ",
    description:
      "Oil filter, air filter, cabin filter, and brake pads are common service items. Match the engine, not only the model name.",
    sections: [
      {
        heading: "Filters and oil",
        headingNe: "फिल्टर र आयल",
        body: "A petrol Alto K10 and an older Alto 800 do not use the same oil filter. Write the engine name from the Bluebook or the airbox sticker. Change the oil filter when you change the engine oil.",
        bodyNe:
          "पेट्रोल Alto K10 र पुरानो Alto 800 को आयल फिल्टर एउटै हुँदैन। ब्लूबुक वा एयरबक्सको स्टिकरबाट इन्जिनको नाम लेख्नुहोस्। इन्जिन आयल फेर्दा आयल फिल्टर पनि फेर्नुहोस्।",
      },
      {
        heading: "Brakes",
        headingNe: "ब्रेक",
        body: "Front pads for a car are sold as a pair for both wheels on that axle. Rear shoes or pads are a separate part. If the pedal feels soft, ask a workshop to check the discs as well.",
        bodyNe:
          "कारको अगाडिको प्याड त्यो एक्सलका दुवै पाङ्ग्राका लागि जोडीमा आउँछ। पछाडिको सु वा प्याड छुट्टै पार्ट हो। पेडल नरम लागेमा वर्कसपमा डिस्क पनि जाँच गराउनुहोस्।",
      },
      {
        heading: "Where to look on this site",
        headingNe: "यो साइटमा कहाँ हेर्ने",
        body: "Open your vehicle page, then the catalog. If the part is not listed, send the model and a photo of the old filter or pad.",
        bodyNe:
          "आफ्नो गाडीको पृष्ठ खोल्नुहोस्, त्यसपछि क्याटलग। पार्ट सूचीमा नभए मोडेल र पुरानो फिल्टर वा प्याडको फोटो पठाउनुहोस्।",
      },
    ],
    related: [
      { label: "Suzuki Alto parts", to: "/vehicles/suzuki-alto" },
      { label: "Oil filters", to: "/parts/oil-filter-price-in-nepal" },
      { label: "Brake pads", to: "/parts/brake-pads-price-in-nepal" },
    ],
  },
  {
    slug: "bike-chain-and-brakes",
    title: "Chain, pads, and clutch plates on a commuter bike",
    titleNe: "कम्युटर बाइकको चेन, प्याड र क्लच प्लेट",
    description:
      "Pulsar, Shine, Apache, and similar bikes use chains, pads, and clutch plates. Pitch and model year matter.",
    sections: [
      {
        heading: "Chain kit",
        headingNe: "चेन किट",
        body: "A Pulsar 150 chain is not an NS200 chain. Check the pitch and the sprocket tooth count on the old parts. Change the chain and both sprockets together when the teeth look hooked.",
        bodyNe:
          "Pulsar 150 को चेन NS200 को चेन होइन। पुरानो पार्टमा पिच र स्प्रोकेटको दाँत संख्या हेर्नुहोस्। दाँत बाङ्गिएपछि चेन र दुवै स्प्रोकेट सँगै फेर्नुहोस्।",
      },
      {
        heading: "Brakes and clutch",
        headingNe: "ब्रेक र क्लच",
        body: "Front disc pads and rear drum shoes are different parts. Clutch plates are sold as a set. If the engine revs rise on a hill without the bike pulling, ask a workshop to measure the plates.",
        bodyNe:
          "अगाडिको डिस्क प्याड र पछाडिको ड्रम सु फरक पार्ट हुन्। क्लच प्लेट सेटमा आउँछ। उकालोमा इन्जिन घुमे पनि बाइक नताने वर्कसपमा प्लेट नाप्न लगाउनुहोस्।",
      },
    ],
    related: [
      { label: "Bajaj Pulsar 150", to: "/vehicles/bajaj-pulsar-150" },
      { label: "Chain kits", to: "/parts/chain-sprocket-kit-price-in-nepal" },
      { label: "Clutch plates", to: "/parts/clutch-plates-price-in-nepal" },
    ],
  },
  {
    slug: "ev-routine-parts",
    title: "Routine parts on a common EV in Nepal",
    titleNe: "नेपालका सामान्य ईभीका नियमित पार्ट",
    description:
      "Battery EVs do not use engine oil or a clutch. Cabin filters, wipers, 12 V batteries, tyres, and brakes still need attention.",
    sections: [
      {
        heading: "What an EV still needs",
        headingNe: "ईभीलाई अझै के चाहिन्छ",
        body: "An Atto 3, Nexon EV, or similar car still uses a cabin filter, wiper blades, tyres, brake pads, and a 12 V battery. Ask a workshop to check the brakes at service, even if the pads still look thick.",
        bodyNe:
          "Atto 3, Nexon EV जस्ता गाडीमा पनि क्याबिन फिल्टर, वाइपर, टायर, ब्रेक प्याड र १२ भोल्ट ब्याट्री हुन्छ। प्याड बाक्लो देखिए पनि सर्भिसमा वर्कसपलाई ब्रेक जाँच गर्न लगाउनुहोस्।",
      },
      {
        heading: "Parts we can help with",
        headingNe: "हामीले सहयोग गर्न सक्ने पार्ट",
        body: "We can help with cabin filters, brake pads, wipers, tyres, and 12 V batteries. Traction batteries and drive units are handled by the vehicle dealer. Send the model and a photo if you want a quote.",
        bodyNe:
          "क्याबिन फिल्टर, ब्रेक प्याड, वाइपर, टायर र १२ भोल्ट ब्याट्रीमा हामी सहयोग गर्न सक्छौं। ट्र्याक्सन ब्याट्री र ड्राइभ युनिट गाडीको डिलरले हेर्छ। कोट चाहिए मोडेल र फोटो पठाउनुहोस्।",
      },
    ],
    related: [
      { label: "EV parts", to: "/ev-parts" },
      { label: "BYD Atto 3", to: "/vehicles/byd-atto-3" },
      { label: "Tata Nexon EV", to: "/vehicles/tata-nexon-ev" },
    ],
  },
];

export function guideBySlug(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}
