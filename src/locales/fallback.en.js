// English text for the rule-based fallback plan. Keys must match fallback.hi.js (checked by test/locales.test.js).
// An `action` may be a function of the profile flags when the wording depends on them.

export default {
  titles: {
    routine: "Today’s routine",
    indoor: "Indoor air hacks",
    swaps: "Greener swaps",
    community: "Community actions",
    watch: "Watch for",
  },
  summary: {
    withAir: (air) =>
      `Air in ${air.place} is ${air.category.toLowerCase()} right now (US AQI ${air.usAqi}). This is a general plan, because the AI service isn’t available.`,
    noAir: "This is a general plan, because the AI service isn’t available.",
  },
  items: {
    timingWindow: {
      action: (f) => `Plan outdoor errands and exercise for ${f.win.start}–${f.win.end}, the cleanest stretch in the coming hours.`,
      why: "On cold, still mornings smog is trapped near the ground. It usually thins as the day warms and the air mixes.",
      impact: "Lowers the dose of fine particles you breathe in.",
    },
    timingGeneral: {
      action: "Do errands and exercise after the sun is well up, and keep them short.",
      why: "On cold, still mornings smog is trapped near the ground. It usually thins as the day warms and the air mixes.",
      impact: "Lowers the dose of fine particles you breathe in.",
    },
    activitySensitive: {
      action: "Skip outdoor play and sports on bad days and move activity indoors.",
      why: "Breathing hard pulls more PM2.5 deep into the lungs, and children and older adults are more sensitive to it.",
      impact: "Large protection for sensitive family members.",
    },
    activityGeneral: {
      action: "Move hard workouts indoors on bad days.",
      why: "Breathing hard pulls more PM2.5 deep into the lungs, and children and older adults are more sensitive to it.",
      impact: "Large protection for sensitive family members.",
    },
    mask: {
      action: "If you must go out, wear a snug N95 or FFP2 mask rather than a cloth or loose surgical one.",
      why: "Cloth and loose masks leave gaps. A sealed N95 filters about 95% of fine particles.",
      impact: "Large when it fits well.",
    },
    ventilate: {
      action: "Keep windows shut in peak smog hours and air rooms briefly when outdoor levels dip.",
      why: "Indoor air follows outdoor air when windows are open.",
      impact: "Keeps indoor levels well below outdoors.",
    },
    purifier: {
      action: "Run a HEPA purifier in the bedroom, or tape a MERV 13 filter to a box fan, with the door closed.",
      why: "The filter traps particles each time the room’s air passes through it.",
      impact: "Large in a small closed room.",
    },
    mop: {
      action: "Wet-mop and damp-dust instead of sweeping.",
      why: "Dry sweeping throws settled dust back into the air.",
      impact: "Small but free.",
    },
    cookSolid: {
      action: "Cook with the chimney or a window open, and move to LPG or induction when you can.",
      why: "Cooking is a major source of indoor particles, especially with solid fuel.",
      impact: "Large for the cook and family.",
    },
    cookGas: {
      action: "Switch on the kitchen exhaust fan whenever you cook.",
      why: "Cooking is a major source of indoor particles, especially with solid fuel.",
      impact: "Moderate.",
    },
    commuteCar: {
      action: "Replace one or two trips a week with metro, bus or a shared ride.",
      why: "Fewer vehicles means less tailpipe soot and nitrogen oxides, key ingredients of winter smog.",
      impact: "Small per person, large when a street or office does it together.",
    },
    commuteGreen: {
      action: "Keep walking, cycling or taking public transport. It is your biggest win.",
      why: "Fewer vehicles means less tailpipe soot and nitrogen oxides, key ingredients of winter smog.",
      impact: "Small per person, large when a street or office does it together.",
    },
    burning: {
      action: "Never burn leaves, trash or wood for warmth. Use layers, blankets and hot water bottles.",
      why: "Open burning releases large amounts of fine particles right where people live.",
      impact: "Large for your lane or colony.",
    },
    noIdlingPledge: {
      action: "Start a no-idling pledge outside your school or at your society gate.",
      why: "Idling engines add pollution exactly where children gather.",
      impact: "Moderate locally.",
    },
    aqiRule: {
      action: "Adopt an AQI rule for outdoor activity: move assemblies, sports and play indoors above a set AQI.",
      why: "A written rule protects children and staff without anyone having to argue the case each smoggy day.",
      impact: "Large for the most exposed people.",
    },
    gateNoIdling: {
      action: "Make the gate and drop-off zone a no-idling zone with a visible sign.",
      why: "Idling engines add soot exactly where children and parents gather.",
      impact: "Moderate locally.",
    },
    cleanRoom: {
      action: "Set up one clean-air room with a HEPA purifier for people with breathing problems.",
      why: "A single filtered room gives sensitive people a safe place to recover.",
      impact: "Large for those who use it.",
    },
    reportBurning: {
      action: "Agree who reports open burning of waste or leaves, and to which local body.",
      why: "Burning in one lane can raise particle levels for the whole neighbourhood.",
      impact: "Moderate to large locally.",
    },
    warning: {
      action: "Coughing, wheezing, chest tightness, burning eyes or unusual breathlessness.",
      why: "These can mean smog is affecting your lungs or heart.",
      impact: "See a doctor promptly if they are severe or don’t ease indoors.",
    },
  },
};
