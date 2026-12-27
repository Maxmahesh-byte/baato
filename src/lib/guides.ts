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
      "Send the vehicle, the year, and a photo of the old part, chassis plate, or Bluebook. Cover personal details first.",
    sections: [
      {
        heading: "What to send",
        headingNe: "के पठाउने",
        body: "Write the make, model, and year. Add the workshop name if you have it, such as shocker or clutch plate. A clear photo of the old part, the chassis or VIN plate, or the vehicle page of the Bluebook helps us match the listing.",
        bodyNe:
          "मेक, मोडेल र वर्ष लेख्नुहोस्। वर्कसपको नाम थाहा भए लेख्नुहोस्, जस्तै शकर वा क्लच प्लेट। पुरानो पार्ट, च्यासिस प्लेट वा ब्लूबुकको गाडी विवरण पृष्ठको स्पष्ट फोटोले सूची मिलाउन सजिलो हुन्छ।",
      },
      {
        heading: "Cover personal details",
        headingNe: "व्यक्तिगत विवरण छोप्नुहोस्",
        body: "Before you photograph a Bluebook or citizenship-related page, cover the owner name, address, citizenship number, and phone number. We only need the vehicle make, model, year, and chassis or engine number if it is printed.",
        bodyNe:
          "ब्लूबुकको फोटो खिच्नुअघि मालिकको नाम, ठेगाना, नागरिकता नम्बर र फोन नम्बर छोप्नुहोस्। हामीलाई गाडीको मेक, मोडेल, वर्ष र छापिएको भए च्यासिस वा इन्जिन नम्बर मात्र चाहिन्छ।",
      },
      {
        heading: "WhatsApp cannot attach the photo for you",
        headingNe: "व्हाट्सएपले फोटो आफैं जोड्दैन",
        body: "The quote form opens WhatsApp or email with the vehicle details already typed. You still need to attach the photo yourself in that chat or email. We do not store Bluebook images on this website.",
        bodyNe:
          "कोट फारमले गाडीको विवरण पहिले नै लेखेर व्हाट्सएप वा इमेल खोल्छ। फोटो भने तपाईंले नै त्यो च्याट वा इमेलमा जोड्नुपर्छ। यो वेबसाइटमा ब्लूबुकका तस्बिर राखिँदैन।",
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
      "Oil filter, air filter, cabin filter, and brake pads are the usual service items. Match the engine, not only the badge.",
    sections: [
      {
        heading: "Filters and oil",
        headingNe: "फिल्टर र आयल",
        body: "A petrol Alto K10 and an older Alto 800 do not share an oil filter. Write the engine name from the Bluebook or the airbox sticker. Change the oil filter with the engine oil. This shop lists a filter only after the size is known.",
        bodyNe:
          "पेट्रोल Alto K10 र पुरानो Alto 800 को आयल फिल्टर एउटै हुँदैन। ब्लूबुक वा एयरबक्सको स्टिकरबाट इन्जिनको नाम लेख्नुहोस्। इन्जिन आयलसँगै आयल फिल्टर फेर्नुहोस्। साइज थाहा भएपछि मात्र यो पसलले फिल्टर सूचीमा राख्छ।",
      },
      {
        heading: "Brakes",
        headingNe: "ब्रेक",
        body: "Car front pads are sold as an axle set. Rear shoes or pads are a separate part. If the pedal feels soft or the pad is close to the metal, ask a workshop to inspect the disc as well.",
        bodyNe:
          "कारको अगाडिको प्याड एक्सल सेटमा आउँछ। पछाडिको सु वा प्याड छुट्टै पार्ट हो। पेडल नरम लागेमा वा प्याड धातु नजिक पुगेमा वर्कसपमा डिस्क पनि जाँच गराउनुहोस्।",
      },
      {
        heading: "Where to look on this site",
        headingNe: "यो साइटमा कहाँ हेर्ने",
        body: "Open your vehicle page, then the catalog. If the listing is not there yet, send a quote request with the model and a photo of the old filter or pad.",
        bodyNe:
          "आफ्नो गाडीको पृष्ठ खोल्नुहोस्, त्यसपछि क्याटलग। सूची अझै नभए मोडेल र पुरानो फिल्टर वा प्याडको फोटोसहित कोट माग्नुहोस्।",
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
      "Pulsar, Shine, Apache, and similar bikes wear chains, pads, and clutch plates. Pitch and model year matter.",
    sections: [
      {
        heading: "Chain kit",
        headingNe: "चेन किट",
        body: "A Pulsar 150 chain is not an NS200 chain. Check the pitch and the sprocket tooth count on the old parts. Replace the chain and both sprockets together when the teeth look hooked.",
        bodyNe:
          "Pulsar 150 को चेन NS200 को चेन होइन। पुरानो पार्टमा पिच र स्प्रोकेटको दाँत संख्या हेर्नुहोस्। दाँत बाङ्गिएपछि चेन र दुवै स्प्रोकेट सँगै फेर्नुहोस्।",
      },
      {
        heading: "Brakes and clutch",
        headingNe: "ब्रेक र क्लच",
        body: "Front disc pads and rear drum shoes are different parts. Clutch plates are counted as a set. If the engine revs rise on a hill without the bike pulling, ask a workshop to measure the plates.",
        bodyNe:
          "अगाडिको डिस्क प्याड र पछाडिको ड्रम सु फरक पार्ट हुन्। क्लच प्लेट सेटमा गनिन्छ। उकालोमा इन्जिन घुमे पनि बाइक नताने वर्कसपमा प्लेट नाप्न लगाउनुहोस्।",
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
      "Battery EVs have no engine oil or clutch. Cabin filters, wipers, 12 V batteries, tyres, and brakes still wear.",
    sections: [
      {
        heading: "What an EV still needs",
        headingNe: "ईभीलाई अझै के चाहिन्छ",
        body: "An Atto 3, Nexon EV, or similar car still uses a cabin filter, wiper blades, tyres, brake pads, and a 12 V auxiliary battery. Regenerative braking can leave discs unused for weeks, so a workshop should still inspect them.",
        bodyNe:
          "Atto 3, Nexon EV जस्ता गाडीमा पनि क्याबिन फिल्टर, वाइपर, टायर, ब्रेक प्याड र १२ भोल्ट सहायक ब्याट्री हुन्छ। पुनर्उत्पादक ब्रेकिङले डिस्क धेरै दिन नचल्न सक्छ, त्यसैले वर्कसपमा जाँच गराउनुहोस्।",
      },
      {
        heading: "What we do not sell",
        headingNe: "हामी के बेच्दैनौं",
        body: "High-voltage traction batteries and drive units stay with the authorised dealer. Send the model and a photo if you need a cabin filter, pad, or 12 V battery quote.",
        bodyNe:
          "हाई-भोल्टेज ट्र्याक्सन ब्याट्री र ड्राइभ युनिट आधिकारिक डिलरकहाँ रहन्छ। क्याबिन फिल्टर, प्याड वा १२ भोल्ट ब्याट्रीको कोट चाहिए मोडेल र फोटो पठाउनुहोस्।",
      },
    ],
    related: [
      { label: "EV parts hub", to: "/ev-parts" },
      { label: "BYD Atto 3", to: "/vehicles/byd-atto-3" },
      { label: "Tata Nexon EV", to: "/vehicles/tata-nexon-ev" },
    ],
  },
];

export function guideBySlug(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}
