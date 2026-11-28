// Rule-based plan used when no LLM key is configured, the model fails or the daily budget is spent.
// Available in English and Hindi so the page never switches language on the person.
const HI_CATEGORY = {
  Good: "अच्छी",
  Moderate: "मध्यम",
  "Unhealthy for sensitive groups": "संवेदनशील लोगों के लिए अस्वस्थ",
  Unhealthy: "अस्वस्थ",
  "Very unhealthy": "बहुत अस्वस्थ",
  Hazardous: "खतरनाक",
};

function flags(p, air) {
  return {
    sensitive: p.household.some((w) => /children|Older|Pregnan|Asthma/.test(w)),
    solid: /Wood|chulha|biomass|coal/i.test(p.cooking),
    car: /Car|Two-wheeler/.test(p.commute),
    win: air?.cleanestWindow,
    community: p.mode === "community",
  };
}

const item = (action, why, impact, impactLevel) => ({ action, why, impact, impactLevel });

function english(f, air) {
  const sections = [
    {
      title: "Today’s routine",
      icon: "🗓️",
      items: [
        item(
          f.win
            ? `Plan outdoor errands and exercise for ${f.win.start}–${f.win.end}, the cleanest stretch in the coming hours.`
            : "Do errands and exercise after the sun is well up, and keep them short.",
          "On cold, still mornings smog is trapped near the ground. It usually thins as the day warms and the air mixes.",
          "Lowers the dose of fine particles you breathe in.",
          "moderate",
        ),
        item(
          f.sensitive ? "Skip outdoor play and sports on bad days and move activity indoors." : "Move hard workouts indoors on bad days.",
          "Breathing hard pulls more PM2.5 deep into the lungs, and children and older adults are more sensitive to it.",
          "Large protection for sensitive family members.",
          "large",
        ),
        item(
          "If you must go out, wear a snug N95 or FFP2 mask rather than a cloth or loose surgical one.",
          "Cloth and loose masks leave gaps. A sealed N95 filters about 95% of fine particles.",
          "Large when it fits well.",
          "large",
        ),
      ],
    },
    {
      title: "Indoor air hacks",
      icon: "🏠",
      items: [
        item(
          "Keep windows shut in peak smog hours and air rooms briefly when outdoor levels dip.",
          "Indoor air follows outdoor air when windows are open.",
          "Keeps indoor levels well below outdoors.",
          "moderate",
        ),
        item(
          "Run a HEPA purifier in the bedroom, or tape a MERV 13 filter to a box fan, with the door closed.",
          "The filter traps particles each time the room’s air passes through it.",
          "Large in a small closed room.",
          "large",
        ),
        item(
          "Wet-mop and damp-dust instead of sweeping.",
          "Dry sweeping throws settled dust back into the air.",
          "Small but free.",
          "small",
        ),
        item(
          f.solid
            ? "Cook with the chimney or a window open, and move to LPG or induction when you can."
            : "Switch on the kitchen exhaust fan whenever you cook.",
          "Cooking is a major source of indoor particles, especially with solid fuel.",
          f.solid ? "Large for the cook and family." : "Moderate.",
          f.solid ? "large" : "moderate",
        ),
      ],
    },
    {
      title: "Greener swaps",
      icon: "🌱",
      items: [
        item(
          f.car
            ? "Replace one or two trips a week with metro, bus or a shared ride."
            : "Keep walking, cycling or taking public transport. It is your biggest win.",
          "Fewer vehicles means less tailpipe soot and nitrogen oxides, key ingredients of winter smog.",
          "Small per person, large when a street or office does it together.",
          "moderate",
        ),
        item(
          "Never burn leaves, trash or wood for warmth. Use layers, blankets and hot water bottles.",
          "Open burning releases large amounts of fine particles right where people live.",
          "Large for your lane or colony.",
          "large",
        ),
      ],
    },
  ];
  if (f.community) {
    sections.push({
      title: "Community actions",
      icon: "🤝",
      items: [
        item(
          "Adopt an AQI rule for outdoor activity: move assemblies, sports and play indoors above a set AQI.",
          "A written rule protects children and staff without anyone having to argue the case each smoggy day.",
          "Large for the most exposed people.",
          "large",
        ),
        item(
          "Make the gate and drop-off zone a no-idling zone with a visible sign.",
          "Idling engines add soot exactly where children and parents gather.",
          "Moderate locally.",
          "moderate",
        ),
        item(
          "Set up one clean-air room with a HEPA purifier for people with breathing problems.",
          "A single filtered room gives sensitive people a safe place to recover.",
          "Large for those who use it.",
          "large",
        ),
        item(
          "Agree who reports open burning of waste or leaves, and to which local body.",
          "Burning in one lane can raise particle levels for the whole neighbourhood.",
          "Moderate to large locally.",
          "moderate",
        ),
      ],
    });
  } else {
    sections[2].items.push(
      item(
        "Start a no-idling pledge outside your school or at your society gate.",
        "Idling engines add pollution exactly where children gather.",
        "Moderate locally.",
        "moderate",
      ),
    );
  }
  sections.push({
    title: "Watch for",
    icon: "⚠️",
    items: [
      item(
        "Coughing, wheezing, chest tightness, burning eyes or unusual breathlessness.",
        "These can mean smog is affecting your lungs or heart.",
        "See a doctor promptly if they are severe or don’t ease indoors.",
        "large",
      ),
    ],
  });
  const summary =
    air?.usAqi != null
      ? `Air in ${air.place} is ${air.category.toLowerCase()} right now (US AQI ${air.usAqi}). This is a general plan, because the AI service isn’t available.`
      : "This is a general plan, because the AI service isn’t available.";
  return { summary, sections };
}

function hindi(f, air) {
  const sections = [
    {
      title: "आज की दिनचर्या",
      icon: "🗓️",
      items: [
        item(
          f.win
            ? `बाहर के काम और व्यायाम के लिए ${f.win.start}–${f.win.end} चुनें, जो आने वाले घंटों का सबसे साफ़ समय है।`
            : "काम और व्यायाम सूरज अच्छी तरह निकलने के बाद करें और उन्हें छोटा रखें।",
          "सर्दियों की ठंडी, ठहरी सुबह में स्मॉग ज़मीन के पास फँसा रहता है। दिन में हवा गर्म होकर घुलती है तो यह आमतौर पर कुछ कम होता है।",
          "साँस के साथ अंदर जाने वाले बारीक कणों की मात्रा घटती है।",
          "moderate",
        ),
        item(
          f.sensitive ? "खराब दिनों में बच्चों का बाहर खेलना और खेल-कूद बंद रखें और गतिविधि घर के अंदर करें।" : "खराब दिनों में भारी कसरत घर के अंदर करें।",
          "तेज़ साँस लेने पर PM2.5 फेफड़ों में गहराई तक जाता है, और बच्चे व बुज़ुर्ग इसके प्रति ज़्यादा संवेदनशील होते हैं।",
          "संवेदनशील सदस्यों के लिए बड़ी सुरक्षा।",
          "large",
        ),
        item(
          "बाहर जाना ज़रूरी हो तो कपड़े या ढीले सर्जिकल मास्क की जगह कसकर बैठने वाला N95 या FFP2 मास्क पहनें।",
          "कपड़े और ढीले मास्क में खाली जगह रहती है। ठीक से बैठा N95 लगभग 95% बारीक कणों को रोकता है।",
          "ठीक से बैठने पर बड़ा असर।",
          "large",
        ),
      ],
    },
    {
      title: "घर के अंदर की हवा के उपाय",
      icon: "🏠",
      items: [
        item(
          "स्मॉग के सबसे ख़राब घंटों में खिड़कियाँ बंद रखें और बाहर का स्तर कम होने पर कमरों को थोड़ी देर हवादार करें।",
          "खिड़कियाँ खुली हों तो घर के अंदर की हवा बाहर जैसी ही हो जाती है।",
          "घर के अंदर का स्तर बाहर से काफ़ी कम रहता है।",
          "moderate",
        ),
        item(
          "सोने के कमरे में HEPA प्यूरीफ़ायर चलाएँ, या बॉक्स फ़ैन पर MERV 13 फ़िल्टर टेप करके दरवाज़ा बंद रखें।",
          "कमरे की हवा जितनी बार फ़िल्टर से गुज़रती है, कण उतने ही फँसते हैं।",
          "छोटे बंद कमरे में बड़ा असर।",
          "large",
        ),
        item("झाड़ू की जगह गीले पोंछे और गीले कपड़े से सफ़ाई करें।", "सूखी झाड़ू जमी हुई धूल को फिर हवा में उड़ा देती है।", "छोटा, पर मुफ़्त।", "small"),
        item(
          f.solid ? "चिमनी या खिड़की खोलकर खाना बनाएँ, और जब हो सके एलपीजी या इंडक्शन अपनाएँ।" : "खाना बनाते समय रसोई का एग्ज़ॉस्ट फ़ैन चलाएँ।",
          "खाना पकाना घर के अंदर बारीक कणों का बड़ा स्रोत है, ख़ासकर ठोस ईंधन से।",
          f.solid ? "रसोई सँभालने वाले और पूरे परिवार के लिए बड़ा असर।" : "मध्यम।",
          f.solid ? "large" : "moderate",
        ),
      ],
    },
    {
      title: "हरित विकल्प",
      icon: "🌱",
      items: [
        item(
          f.car
            ? "हफ़्ते में एक-दो यात्राएँ मेट्रो, बस या साझा सवारी से करें।"
            : "पैदल, साइकिल या सार्वजनिक परिवहन का उपयोग जारी रखें। यह आपकी सबसे बड़ी जीत है।",
          "कम वाहन यानी कम धुआँ और नाइट्रोजन ऑक्साइड, जो सर्दियों के स्मॉग के मुख्य तत्व हैं।",
          "हर व्यक्ति के स्तर पर छोटा, पर पूरी गली या दफ़्तर करे तो बड़ा।",
          "moderate",
        ),
        item(
          "पत्ते, कचरा या लकड़ी गर्मी के लिए कभी न जलाएँ। परतों में कपड़े, कंबल और गर्म पानी की बोतल इस्तेमाल करें।",
          "खुले में जलाने से वहीं रहने वाले लोगों के बीच भारी मात्रा में बारीक कण निकलते हैं।",
          "आपकी गली या कॉलोनी के लिए बड़ा।",
          "large",
        ),
      ],
    },
  ];
  if (f.community) {
    sections.push({
      title: "सामुदायिक कदम",
      icon: "🤝",
      items: [
        item(
          "बाहरी गतिविधि के लिए AQI नियम अपनाएँ: तय AQI से ऊपर सभा, खेल और खेलकूद घर के अंदर करें।",
          "लिखित नियम बच्चों और कर्मचारियों की रक्षा करता है, और हर स्मॉग वाले दिन बहस नहीं करनी पड़ती।",
          "सबसे ज़्यादा प्रभावित लोगों के लिए बड़ा।",
          "large",
        ),
        item(
          "गेट और छोड़ने-लेने के स्थान को बोर्ड लगाकर नो-आइडलिंग (इंजन बंद) ज़ोन बनाएँ।",
          "खड़े इंजन ठीक उन जगहों पर धुआँ बढ़ाते हैं जहाँ बच्चे और अभिभावक इकट्ठा होते हैं।",
          "स्थानीय स्तर पर मध्यम।",
          "moderate",
        ),
        item(
          "साँस की समस्या वाले लोगों के लिए HEPA प्यूरीफ़ायर वाला एक स्वच्छ-हवा कक्ष बनाएँ।",
          "एक फ़िल्टर वाला कमरा संवेदनशील लोगों को राहत पाने की सुरक्षित जगह देता है।",
          "इसका उपयोग करने वालों के लिए बड़ा।",
          "large",
        ),
        item(
          "तय करें कि कचरा या पत्ते जलाने की शिकायत कौन और किस स्थानीय निकाय को करेगा।",
          "एक गली में जलाने से पूरे मोहल्ले में कणों का स्तर बढ़ सकता है।",
          "स्थानीय स्तर पर मध्यम से बड़ा।",
          "moderate",
        ),
      ],
    });
  } else {
    sections[2].items.push(
      item(
        "अपने स्कूल या सोसाइटी के गेट के बाहर इंजन बंद रखने (नो-आइडलिंग) की पहल शुरू करें।",
        "खड़े इंजन ठीक उन जगहों पर प्रदूषण बढ़ाते हैं जहाँ बच्चे इकट्ठा होते हैं।",
        "स्थानीय स्तर पर मध्यम।",
        "moderate",
      ),
    );
  }
  sections.push({
    title: "इन पर ध्यान दें",
    icon: "⚠️",
    items: [
      item(
        "खाँसी, घरघराहट, सीने में जकड़न, आँखों में जलन या असामान्य साँस फूलना।",
        "ये संकेत हो सकते हैं कि स्मॉग आपके फेफड़ों या हृदय पर असर डाल रहा है।",
        "अगर ये गंभीर हों या घर के अंदर कम न हों तो तुरंत डॉक्टर को दिखाएँ।",
        "large",
      ),
    ],
  });
  const summary =
    air?.usAqi != null
      ? `${air.place} में हवा अभी ${HI_CATEGORY[air.category] || air.category} है (US AQI ${air.usAqi})। यह एक सामान्य योजना है, क्योंकि AI सेवा उपलब्ध नहीं थी।`
      : "यह एक सामान्य योजना है, क्योंकि AI सेवा उपलब्ध नहीं थी।";
  return { summary, sections };
}

export function buildFallback(p, air) {
  const f = flags(p, air);
  const { summary, sections } = p.lang === "hi" ? hindi(f, air) : english(f, air);
  return { summary, level: air?.category || "Unhealthy", sections };
}
