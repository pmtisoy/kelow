/* ==========================================================================
   KELO AI — "What's holding your business back?" quiz
   Scored result · progressive lead capture · full event tracking ·
   exit-intent save
   ========================================================================== */
(() => {
  "use strict";

  const root = document.getElementById("quiz");
  if (!root) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const buzz = (ms = 10) => {
    try {
      if (!navigator.vibrate || reduced.matches) return;
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      navigator.vibrate(ms);
    } catch (e) {}
  };
  let stageLocked = false;

  const ENDPOINT = root.dataset.endpoint || "";
  const KEY = "kelo_quiz_v2_" + (root.dataset.quiz === "defence" ? "defence" : "business");
  const LEADS = "kelo_quiz_leads";

  /* ---------------- industry tailoring ----------------
     The setup asks for name, business and industry. The industry picks a
     vocabulary set used to word the scorecard, so a plumber reads "jobs and
     crews" and a clinic reads "appointments and clinicians". Anything not
     matched falls back to neutral wording, and the typed industry is kept. */
  const INDUSTRY_LIST = [
    "Accounting & bookkeeping", "Advertising & marketing", "Aerospace", "Agriculture & farming",
    "Apparel & fashion", "Architecture", "Arts & crafts", "Automotive repair", "Automotive sales",
    "Aviation", "Bakery", "Banking", "Bar & nightclub", "Beauty & personal care", "Bookkeeping",
    "Brewery & distillery", "Broadcasting", "Building materials", "Cannabis", "Carpentry",
    "Catering", "Childcare", "Chiropractic", "Civil engineering", "Cleaning services",
    "Commercial fishing", "Concrete & masonry", "Construction", "Consulting", "Consumer goods",
    "Courier & delivery", "Cybersecurity", "Dance & theatre", "Data & analytics", "Dental",
    "Electrical contracting", "Electronics", "Employment & staffing", "Energy & utilities",
    "Engineering", "Entertainment", "Environmental services", "Equipment rental", "Event planning",
    "Excavation", "Facilities management", "Film & video", "Financial services", "Fire & restoration",
    "Fitness & gym", "Flooring", "Florist", "Food & beverage", "Forestry & logging",
    "Funeral services", "Furniture", "Gaming", "Garden & landscaping", "General contracting",
    "Government & public sector", "Graphic design", "Grocery", "Healthcare & clinics",
    "Heating & cooling (HVAC)", "Home inspection", "Hospitality", "Hotels & resorts",
    "Immigration services", "Import & export", "Insurance", "Interior design", "IT services & MSP",
    "Janitorial", "Jewellery", "Landscaping", "Law & legal services", "Leasing",
    "Logistics & warehousing", "Locksmith", "Machining & fabrication", "Manufacturing", "Marine",
    "Marketing agency", "Massage therapy", "Media & publishing", "Medical practice",
    "Mental health services", "Mining", "Mortgage & lending", "Moving & storage", "Municipal services",
    "Museums & galleries", "Nonprofit & charity", "Nursing & home care", "Office administration",
    "Optometry", "Painting & drywall", "Pest control", "Pet care & veterinary", "Pharmacy",
    "Photography", "Physical therapy", "Plumbing", "Podiatry", "Pool & spa services", "Printing",
    "Professional services", "Property management", "Public relations", "Real estate",
    "Recreation & sports", "Recruitment", "Religious organization", "Renewable energy",
    "Restaurant & cafe", "Retail", "Roofing", "Security services", "Shipping & freight", "Solar",
    "Staffing", "Tattoo & piercing", "Taxi & rideshare", "Telecommunications", "Textiles",
    "Tourism & travel", "Transportation & trucking", "Tutoring & education", "Utilities",
    "Waste management", "Web design & development", "Wedding services", "Welding",
    "Wholesale & distribution", "Window & door", "Wine & spirits"
  ];

  const INDUSTRY_PRESETS = [
    { key: "security", label: "Security services", match: ["security services", "security guard", "alarm", "surveillance", "locksmith"],
      vocab: { work: "job", works: "jobs", worker: "guard", workers: "guards", customer: "client", quote: "quote", site: "site", schedule: "post schedule" } },
    { key: "health", label: "Healthcare", match: ["dental", "dentistry", "medical", "healthcare", "clinic", "chiropractic", "physio", "physiotherapy", "physical therapy", "optometry", "podiatry", "pharmacy", "mental health", "psychology", "counselling", "counseling", "social work", "nursing", "home care", "veterinary", "massage"],
      vocab: { work: "appointment", works: "appointments", worker: "clinician", workers: "clinicians", customer: "patient", quote: "treatment plan", site: "clinic", schedule: "appointment book" } },
    { key: "trades", label: "Trades & construction", match: ["construction", "contractor", "plumbing", "hvac", "heating", "cooling", "electrical", "roofing", "carpentry", "concrete", "masonry", "painting", "drywall", "flooring", "excavation", "welding", "general contracting", "home inspection", "fire & restoration", "window", "building materials", "insulation", "siding", "demolition", "garage door", "surveying"],
      vocab: { work: "job", works: "jobs", worker: "crew", workers: "crews", customer: "customer", quote: "quote", site: "job site", schedule: "schedule" } },
    { key: "home", label: "Home & field services", match: ["cleaning", "landscaping", "garden", "pest", "moving", "storage", "pool", "spa services", "junk", "janitorial", "facilities", "equipment rental", "snow removal", "appliance repair", "window cleaning", "gutter"],
      vocab: { work: "job", works: "jobs", worker: "crew", workers: "crews", customer: "customer", quote: "quote", site: "property", schedule: "schedule" } },
    { key: "realestate", label: "Real estate & property", match: ["real estate", "property management", "leasing", "appraisal", "mortgage", "lending", "brokerage"],
      vocab: { work: "listing", works: "listings", worker: "agent", workers: "agents", customer: "client", quote: "listing presentation", site: "property", schedule: "showing calendar" } },
    { key: "automotive", label: "Automotive", match: ["automotive", "auto repair", "auto sales", "car dealership", "car wash", "mechanic", "body shop", "tyre", "tire", "dealership"],
      vocab: { work: "repair order", works: "repair orders", worker: "technician", workers: "technicians", customer: "customer", quote: "estimate", site: "shop", schedule: "shop schedule" } },
    { key: "logistics", label: "Logistics & transport", match: ["logistics", "trucking", "transport", "courier", "delivery", "freight", "warehousing", "shipping", "import", "export", "taxi", "rideshare", "marine", "aviation"],
      vocab: { work: "delivery", works: "deliveries", worker: "driver", workers: "drivers", customer: "customer", quote: "rate quote", site: "depot", schedule: "dispatch board" } },
    { key: "manufacturing", label: "Manufacturing", match: ["manufacturing", "factory", "industrial", "fabrication", "machining", "textiles", "aerospace", "electronics"],
      vocab: { work: "production order", works: "production orders", worker: "team", workers: "team", customer: "customer", quote: "quote", site: "plant", schedule: "production schedule" } },
    { key: "tech", label: "Technology", match: ["software", "saas", "technology", "tech", "it services", "msp", "cybersecurity", "data", "analytics", "web design", "web development", "app development", "mobile app", "telecommunications"],
      vocab: { work: "project", works: "projects", worker: "team", workers: "team", customer: "client", quote: "proposal", site: "office", schedule: "sprint board" } },
    { key: "creative", label: "Media & creative", match: ["media", "publishing", "film", "video", "photography", "graphic design", "arts", "crafts", "printing", "broadcasting", "music", "dance", "theatre", "tattoo", "interior design", "museum", "museums", "gallery", "galleries", "signage"],
      vocab: { work: "project", works: "projects", worker: "team", workers: "team", customer: "client", quote: "proposal", site: "studio", schedule: "production calendar" } },
    { key: "finance", label: "Finance & insurance", match: ["finance", "financial", "banking", "insurance", "investment", "fintech", "accounting", "bookkeeping", "tax preparation", "tax services"],
      vocab: { work: "application", works: "applications", worker: "team", workers: "team", customer: "client", quote: "quote", site: "office", schedule: "calendar" } },
    { key: "professional", label: "Professional services", match: ["consulting", "law & legal", "lawyer", "law firm", "legal", "architecture", "engineering", "marketing", "advertising", "design agency", "staffing", "recruitment", "public relations", "immigration", "office administration", "professional services", "accounting", "bookkeeping", "payroll", "translation", "notary"],
      vocab: { work: "engagement", works: "engagements", worker: "team", workers: "team", customer: "client", quote: "proposal", site: "office", schedule: "calendar" } },
    { key: "retail", label: "Retail & e-commerce", match: ["retail", "shop", "store", "e-commerce", "ecommerce", "boutique", "grocery", "furniture", "apparel", "fashion", "jewellery", "florist", "cannabis", "consumer goods"],
      vocab: { work: "order", works: "orders", worker: "team", workers: "team", customer: "customer", quote: "quote", site: "store", schedule: "staff roster" } },
    { key: "hospitality", label: "Hospitality & events", match: ["restaurant", "cafe", "bar & nightclub", "nightclub", "hotel", "hotels", "resort", "resorts", "hospitality", "catering", "bakery", "brewery", "distillery", "winery", "food", "tourism", "travel", "wedding", "event", "entertainment", "recreation", "sports", "museum", "gaming"],
      vocab: { work: "booking", works: "bookings", worker: "team", workers: "team", customer: "guest", quote: "quote", site: "venue", schedule: "roster" } },
    { key: "education", label: "Education & training", match: ["education", "school", "tutoring", "training", "academy", "college", "university", "childcare", "daycare"],
      vocab: { work: "enrolment", works: "enrolments", worker: "team", workers: "team", customer: "family", quote: "quote", site: "campus", schedule: "timetable" } },
    { key: "personal", label: "Personal services", match: ["salon", "spa", "barber", "beauty", "nail", "fitness", "gym", "yoga", "wellness", "pet grooming", "funeral"],
      vocab: { work: "appointment", works: "appointments", worker: "team", workers: "team", customer: "client", quote: "quote", site: "studio", schedule: "booking calendar" } },
    { key: "nonprofit", label: "Nonprofit & association", match: ["nonprofit", "charity", "association", "foundation", "church", "religious", "ngo"],
      vocab: { work: "program", works: "programs", worker: "team", workers: "team", customer: "member", quote: "proposal", site: "office", schedule: "program calendar" } },
    { key: "government", label: "Public sector", match: ["government", "municipal", "city government", "public sector", "crown", "public administration"],
      vocab: { work: "file", works: "files", worker: "team", workers: "team", customer: "resident", quote: "proposal", site: "office", schedule: "calendar" } },
    { key: "agriculture", label: "Agriculture & resources", match: ["agriculture", "farming", "farm", "ranch", "orchard", "greenhouse", "forestry", "logging", "fishing", "wine", "spirits"],
      vocab: { work: "job", works: "jobs", worker: "crew", workers: "crews", customer: "buyer", quote: "quote", site: "farm", schedule: "harvest schedule" } },
    { key: "energy", label: "Energy & utilities", match: ["energy", "utilities", "utility", "solar", "oil", "gas", "mining", "water", "waste", "waste management", "recycling", "environmental", "renewable"],
      vocab: { work: "project", works: "projects", worker: "crew", workers: "crews", customer: "customer", quote: "quote", site: "site", schedule: "project schedule" } },
    { key: "wholesale", label: "Wholesale & distribution", match: ["wholesale", "distribution", "supplier"],
      vocab: { work: "order", works: "orders", worker: "team", workers: "team", customer: "buyer", quote: "quote", site: "warehouse", schedule: "dispatch schedule" } },
    { key: "generic", label: "Business", match: [],
      vocab: { work: "job", works: "jobs", worker: "team", workers: "team", customer: "customer", quote: "quote", site: "site", schedule: "schedule" } }
  ];

  const normalizeIndustry = (raw) => String(raw || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  const matchIndustry = (raw) => {
    const s = normalizeIndustry(raw);
    if (!s) return INDUSTRY_PRESETS[INDUSTRY_PRESETS.length - 1];
    let best = null;
    let bestScore = 0;
    INDUSTRY_PRESETS.forEach((p) => {
      if (p.key === "generic") return;
      p.match.forEach((rawKey) => {
        const key = normalizeIndustry(rawKey);
        if (!key || !(" " + s + " ").includes(" " + key + " ")) return;
        // Multi-word matches beat single words; longer matches beat shorter ones.
        const score = key.split(" ").length * 100 + key.length;
        if (score > bestScore) { bestScore = score; best = p; }
      });
    });
    return best || INDUSTRY_PRESETS[INDUSTRY_PRESETS.length - 1];
  };

  /* ---------------- questions ---------------- */
  const BUS_Q = [
    { q: "What's the #1 thing holding your {biz} back?",
      a: window.KELO_BUSINESS_PAINS.map(pain => [pain.label, pain.key === 'unsure' ? null : pain.key]) },
    { q: "How fast do you answer a new enquiry?",
      a: [["Within five minutes", null], ["Same day", "response"], ["One to two days", "response"], ["Sometimes it slips entirely", "response"]] },
    { q: "When a lead goes quiet, what happens?",
      a: [["Automated follow-up runs", null], ["I call when I remember", "followup"], ["Nothing happens", "followup"], ["I don't track who went quiet", "systems"]] },
    { q: "How long does a {quote} take to get out?",
      a: [["Same day", null], ["Two to three days", "quoting"], ["About a week", "quoting"], ["It varies wildly", "quoting"]] },
    { q: "How do you schedule {works} and {workers}?",
      a: [["Calendar and {worker} app", null], ["A spreadsheet", "scheduling"], ["Texts and memory", "scheduling"], ["Paper or whiteboard", "scheduling"]] },
    { q: "How many hours a week go to admin?",
      a: [["Under 5", null], ["5 to 10", "admin"], ["10 to 20", "admin"], ["More than 20", "admin"]] },
    { q: "Do you know this month's numbers right now?",
      a: [["Revenue, margin and pipeline", null], ["Revenue only", "systems"], ["A rough idea", "systems"], ["No", "systems"]] },
    { q: "What happens after a {work} is finished?",
      a: [["Review request and follow-up", null], ["Invoice only", "retention"], ["Nothing", "retention"], ["Depends on who's around", "retention"]] },
    { q: "How do you know which leads are worth chasing?",
      a: [["Source and score on every lead", null], ["I check the source sometimes", "leads"], ["I don't track where they came from", "leads"], ["No idea", "leads"]] },
    { q: "How do you invoice and collect payment?",
      a: [["On completion, online payment", null], ["Monthly invoice", "cash"], ["When I remember", "cash"], ["Chasing balances by phone", "cash"]] },
    { q: "Do you know which {works} actually make money?",
      a: [["Margin by {work} type", null], ["Revenue only", "systems"], ["A rough sense", "systems"], ["No idea", "systems"]] },
    { q: "If your main computer died tomorrow, what would you lose?",
      a: [["Nothing, it's all backed up", null], ["Some files", "cyber"], ["The {schedule}", "cyber"], ["Everything", "cyber"]] },
    { q: "How do you find and vet new hires?",
      a: [["A repeatable process", null], ["Word of mouth", "hiring"], ["Job ads and hope", "hiring"], ["We don't hire", "hiring"]] },
    { q: "How much of your paperwork is still manual?",
      a: [["Almost none", null], ["Some forms", "admin"], ["Most of it", "admin"], ["All of it", "admin"]] },
    { q: "If a key person left tomorrow, what breaks?",
      a: [["Nothing, it's documented", null], ["Some knowledge", "systems"], ["A lot of knowledge", "systems"], ["The business stops", "systems"]] }
  ];

  const BUS_RESULTS = {
    leads: {
      title: "Lead flow is the bottleneck",
      why: "You're not short on demand — you're short on captured demand. Every enquiry that goes unanswered compounds into work you never see.",
      fixes: [
        ["Answer every call, 24/7", "An AI front desk picks up in seconds, nights and weekends included."],
        ["Tag the source on every lead", "If you can't see which channel produced the job, you're buying blind."],
        ["Own the map result", "Profile, reviews and photos decide who gets the call."]
      ],
      product: "AI Front Desk"
    },
    response: {
      title: "Response speed is costing you jobs",
      why: "The first business to reply usually wins. If a reply takes hours, the job is often already gone.",
      fixes: [
        ["Answer in under two seconds", "Instant pickup beats voicemail every time."],
        ["Text back missed calls automatically", "A missed call should still start a conversation."],
        ["Route urgent enquiries to a person", "Escalation needs a name, not a queue."]
      ],
      product: "AI Front Desk"
    },
    followup: {
      title: "Follow-up is where the money leaks",
      why: "Most quotes don't get a decision on the first touch. Without a sequence, silence looks like a no.",
      fixes: [
        ["Build a three-touch sequence", "Day 0, day 2, day 5 — then stop."],
        ["Stop on booking or opt-out", "Sequences should end the moment they work."],
        ["Assign a human to stalled deals", "Automation should escalate, not disappear."]
      ],
      product: "Kelo CRM"
    },
    quoting: {
      title: "Quoting is slowing your cash cycle",
      why: "Every day between the visit and the quote is a day the customer shops around.",
      fixes: [
        ["Quote before you leave site", "Photo, measurement and price book on one screen."],
        ["Use a review queue", "Fast drafts, human approval, no rework."],
        ["Track quote-to-win by type", "Find the jobs you should stop quoting."]
      ],
      product: "AI Estimating"
    },
    scheduling: {
      title: "Scheduling is breaking delivery",
      why: "When the board lives in someone's head, crews get double-booked and customers get rebooked.",
      fixes: [
        ["One live dispatch board", "Every job, crew and status in one place."],
        ["Push job details to the crew", "Call notes travel with the job, not by text."],
        ["Show exceptions, not just jobs", "Permits and connector failures need a queue."]
      ],
      product: "Kelo OS"
    },
    admin: {
      title: "Admin is eating your week",
      why: "Every manual touch is a place to lose a job. Ten hours a week is a part-time hire you're not paying.",
      fixes: [
        ["Automate intake and handoffs", "Calls, forms and quotes write themselves into the CRM."],
        ["Kill duplicate entry", "One record, connected to your calendar and invoicing."],
        ["Measure manual touches per job", "Track it until it drops."]
      ],
      product: "AI Integration"
    },
    systems: {
      title: "You're flying without instruments",
      why: "You can't fix what you can't see. Without one live view, every decision is a guess.",
      fixes: [
        ["One dashboard for the week", "Revenue, booked jobs, quotes out, what needs you."],
        ["Define your five numbers", "Pick them once and track them weekly."],
        ["Review before you add", "Prove the fix, then build the next."]
      ],
      product: "Kelo OS"
    },
    retention: {
      title: "You're leaving repeat revenue behind",
      why: "Acquiring a new customer costs far more than bringing one back. Silence after the job is wasted money.",
      fixes: [
        ["Ask for the review automatically", "Right after completion, every time."],
        ["Schedule seasonal reminders", "The next job is usually six months away."],
        ["Reactivate old customers", "A 30-day cycle on quiet accounts."]
      ],
      product: "Kelo CRM"
    },
    visibility: {
      title: "You're invisible where buyers look",
      why: "Search and AI answers decide shortlists before anyone calls. If you're not in them, you're not in the conversation.",
      fixes: [
        ["Fix the local listing", "Categories, hours, photos, service areas."],
        ["Publish service + city pages", "One page per thing you actually sell."],
        ["Get cited by AI engines", "Structured data, clear answers, real proof."]
      ],
      product: "Marketing"
    },
    cyber: {
      title: "One bad day could take the business down",
      why: "If the schedule, the files and the customer list live on one machine with no tested backup, you don't have a business continuity plan — you have luck.",
      fixes: [
        ["Test a restore, not a backup", "A backup you've never restored isn't a backup."],
        ["Least-privilege access", "People should only reach what their job needs."],
        ["MFA everywhere, starting with email", "Most breaches begin with a password."]
      ],
      product: "Cybersecurity"
    },
    hiring: {
      title: "Hiring is the constraint",
      why: "Growth stalls when you can't find or keep the people who deliver the work. Hiring by word of mouth doesn't scale.",
      fixes: [
        ["Write the role once", "Same scorecard, same questions, every candidate."],
        ["Run a repeatable screen", "Two steps, fixed criteria, no improvising."],
        ["Track time-to-hire", "Measure it before you try to fix it."]
      ],
      product: "Kelo CRM"
    },
    cash: {
      title: "Cash timing is the constraint",
      why: "Work is done but money arrives late. Invoice timing and unpaid follow-up decide your month.",
      fixes: [
        ["Invoice the moment the job closes", "Not at the end of the month."],
        ["Automate unpaid reminders", "Polite, persistent, no awkward calls."],
        ["Track deposit-to-balance", "Know which jobs are actually paid."]
      ],
      product: "Kelo OS"
    }
  };

  /* Profile questions: asked after the scorecard, never scored.
     They travel with the lead so the follow-up call is informed. */
  const BUS_PROFILE = [
    { k: "goal", q: "Where do you want the business in 12 months?",
      hint: "Pick the closest — it shapes what we'd fix first.",
      a: [["Same size, far less chaos", "stabilise"], ["One more crew or location", "grow"],
          ["Double the revenue", "scale"], ["Step back from day-to-day", "stepback"],
          ["Sell or hand it on", "exit"]] },
    { k: "size", q: "How many people work in the business?",
      hint: "Employees and regular contractors, at busy season.",
      a: [["Just me", "solo"], ["2 to 5", "2-5"], ["6 to 20", "6-20"], ["21 to 50", "21-50"], ["More than 50", "50+"]] },
    { k: "stack", q: "What's running the business today?",
      hint: "Pick the closest — we'll dig into the rest on the call.",
      a: [["Mostly paper and memory", "manual"], ["Spreadsheets", "spreadsheets"],
          ["One industry app", "single-app"], ["Several connected tools", "stack"]] },
    { k: "timeline", q: "If we found the fix, when would you want it live?",
      hint: "No wrong answer — it tells us how to scope the first step.",
      a: [["This month", "now"], ["This quarter", "quarter"], ["This year", "year"], ["Just exploring", "exploring"]] }
  ];

  const BUS_AREAS = [
    { key: "leads", label: "Lead generation", qs: [8] },
    { key: "followup", label: "Follow-up & CRM", qs: [2] },
    { key: "quoting", label: "Estimates & quotes", qs: [3] },
    { key: "scheduling", label: "Scheduling & dispatch", qs: [4] },
    { key: "retention", label: "Revenue & repeat", qs: [7] },
    { key: "cash", label: "Invoicing & payments", qs: [9] },
    { key: "systems", label: "Numbers & operations", qs: [5, 6, 10, 13, 14] },
    { key: "cyber", label: "Cybersecurity & data", qs: [11] },
    { key: "hiring", label: "Hiring & recruiting", qs: [12] },
    { key: "response", label: "Response speed", qs: [1] }
  ];

  const DEF_AREAS = [
    { key: "autonomy",   label: "Autonomy",            qs: [1, 2] },
    { key: "sensing",    label: "Sensing & detection", qs: [3, 4] },
    { key: "airgap",     label: "Air-gapped AI",       qs: [5, 6] },
    { key: "comms",      label: "Comms & networks",    qs: [7, 8] },
    { key: "reporting",  label: "Field reporting",     qs: [9] },
    { key: "integration",label: "Systems integration", qs: [10] },
    { key: "security",   label: "Security & evidence", qs: [11, 12] },
    { key: "sustainment",label: "Sustainment",         qs: [13] },
    { key: "feasibility",label: "Feasibility",         qs: [14] }
  ];

  const DEF_PROFILE = [
    { k: "org", q: "What best describes your organisation?",
      hint: "Helps us route the brief to the right team.",
      a: [["Prime contractor", "prime"], ["Subcontractor or SME", "sme"],
          ["Government or DND", "government"], ["Research or academia", "research"]] },
    { k: "stage", q: "Where is the program today?",
      hint: "Concept, prototype, fielding — each has a different next gate.",
      a: [["Concept or white paper", "concept"], ["Prototype or trial", "prototype"],
          ["Fielding or scale", "fielding"], ["Sustainment", "sustainment"]] },
    { k: "timeline", q: "When does it need to be fielded?",
      hint: "No wrong answer — it sets the pace of the first gate.",
      a: [["Next 90 days", "90d"], ["This fiscal year", "fiscal"], ["Next 12 to 24 months", "12-24"], ["Exploring", "exploring"]] }
  ];

  const DEF_Q = [
    { q: "What's the #1 thing holding your defence project back?",
      a: [["No situational awareness in the field", "sensing"],
          ["Platforms aren't autonomous enough", "autonomy"],
          ["Data can't leave our network", "airgap"],
          ["Comms fail when the link drops", "comms"],
          ["Reporting is manual and slow", "reporting"],
          ["Our systems don't talk to each other", "integration"],
          ["Stuck at security or accreditation review", "security"],
          ["We don't know what's feasible or what it costs", "feasibility"]] },

    { q: "How much of the mission can the platform do without an operator?",
      a: [["Fully autonomous, with human oversight", null],
          ["Waypoint following only", "autonomy"],
          ["Teleoperated — a person flies it", "autonomy"],
          ["Fully manual", "autonomy"]] },

    { q: "How many people does it take to run one platform?",
      a: [["One operator, several platforms", null],
          ["One operator per platform", "autonomy"],
          ["Two or more per platform", "autonomy"],
          ["A full crew", "autonomy"]] },

    { q: "Can you detect and classify what matters in real time?",
      a: [["Yes, on the platform", null],
          ["Recorded and reviewed later", "sensing"],
          ["Partially — some sensors", "sensing"],
          ["No", "sensing"]] },

    { q: "How often do your sensors produce false alarms?",
      a: [["Rarely — they're tuned", null],
          ["Sometimes", "sensing"],
          ["Often enough that operators ignore them", "sensing"],
          ["We don't measure it", "sensing"]] },

    { q: "Where does the AI inference actually run today?",
      a: [["On the platform or on-premise", null],
          ["On a laptop in the field", "airgap"],
          ["In a public cloud", "airgap"],
          ["It isn't running yet", "airgap"]] },

    { q: "Can the system operate with no internet connection at all?",
      a: [["Yes, and it's been tested", null],
          ["Mostly, with caveats", "airgap"],
          ["No — it needs connectivity", "airgap"],
          ["Never tested", "airgap"]] },

    { q: "What happens to the platform when the link drops?",
      a: [["It completes the mission autonomously", null],
          ["It holds position and waits", "comms"],
          ["The mission fails", "comms"],
          ["Never tested", "comms"]] },

    { q: "How do your sites or platforms share a picture?",
      a: [["One shared operating picture", null],
          ["Radio calls", "comms"],
          ["Text messages and phone calls", "comms"],
          ["They operate independently", "comms"]] },

    { q: "How long from an event to a filed report?",
      a: [["Minutes, in the field", null],
          ["Same day, back at a desk", "reporting"],
          ["Days", "reporting"],
          ["Weeks, or never", "reporting"]] },

    { q: "How many systems do your people re-type the same data into?",
      a: [["None — it's integrated", null],
          ["One", "integration"],
          ["Two or three", "integration"],
          ["Four or more", "integration"]] },

    { q: "Can you show who accessed what, and when?",
      a: [["Yes, it's logged and reviewable", null],
          ["Partially", "security"],
          ["No", "security"],
          ["Don't know", "security"]] },

    { q: "Do you have the evidence pack for a security assessment?",
      a: [["Yes, maintained continuously", null],
          ["Some of it, assembled per review", "security"],
          ["No", "security"],
          ["Never assessed", "security"]] },

    { q: "Who maintains the system after delivery?",
      a: [["A named team, with documentation", null],
          ["Us, informally", "sustainment"],
          ["The vendor only", "sustainment"],
          ["Nobody", "sustainment"]] },

    { q: "Is the requirement written and costed?",
      a: [["Yes, signed off", null],
          ["A draft exists", "feasibility"],
          ["It's an idea", "feasibility"],
          ["No", "feasibility"]] }
  ];

  const DEF_RESULTS = {
    sensing: {
      title: "You can't see what's happening in the field",
      why: "Operators are making decisions from radio calls and hindsight. The gap is sensors plus the software that turns them into one picture.",
      fixes: [
        ["Fuse the sensors you have", "EO/IR, lidar and RF into a single track."],
        ["Onboard detection", "Classify on the platform, not after the fact."],
        ["One operating picture", "Shared across sites and operators."]
      ],
      product: "Sensor fusion & onboard vision"
    },
    autonomy: {
      title: "The platform still needs a person for everything",
      why: "Every operator tied to one platform is a scaling limit. Autonomy is how one person covers a site instead of a crew.",
      fixes: [
        ["Waypoint autonomy with safe fallback", "It finishes the route when the link drops."],
        ["One operator, several platforms", "Supervisory control, not stick-and-rudder."],
        ["Log every autonomous decision", "So reviewers can see what it did and why."]
      ],
      product: "Drone & ground robotics autonomy"
    },
    airgap: {
      title: "Your data can't leave the building — and the AI assumes it can",
      why: "Cloud inference is a non-starter in a secure enclave. The fix is models that run on hardware you control.",
      fixes: [
        ["On-premise inference", "Models on your hardware, no external calls."],
        ["Offline model updates", "Signed packages, applied deliberately."],
        ["Proof of isolation", "Tested with the network physically removed."]
      ],
      product: "Air-gapped AI"
    },
    comms: {
      title: "Comms fail exactly when you need them",
      why: "A link that drops and stops the mission isn't a comms problem — it's an architecture problem.",
      fixes: [
        ["Degraded-mode behaviour", "Define what works with no link at all."],
        ["Mesh or multi-path", "More than one route for the same message."],
        ["Shared picture across sites", "One view, not four phone calls."]
      ],
      product: "Kelo X Talk secure networks"
    },
    reporting: {
      title: "Reporting is eating operational hours",
      why: "Every hour spent re-typing a report is an hour not spent on the mission, and every manual step is a place for error.",
      fixes: [
        ["Field-first reporting", "Structured forms on the device, offline capable."],
        ["Automatic records sync", "One entry, every system updated."],
        ["Audit-friendly exports", "What was filed, when, by whom."]
      ],
      product: "Public-safety reporting software"
    },
    integration: {
      title: "Your systems don't talk to each other",
      why: "The same data re-typed into four systems is four chances to get it wrong, and no single source of truth.",
      fixes: [
        ["Map the handoffs", "Which system owns which field."],
        ["Connect, don't replace", "Keep the tools that work."],
        ["Surface failures", "A visible queue, not silent drops."]
      ],
      product: "Systems integration"
    },
    security: {
      title: "The security case is the schedule risk",
      why: "Projects rarely fail on capability. They fail on evidence — access logs, controls, and a documented assessment path.",
      fixes: [
        ["Log every access", "Auditable by design, not by request."],
        ["One evidence document per claim", "Controls mapped to proof."],
        ["Test the failure path", "What happens when a control fails."]
      ],
      product: "Cybersecurity & accreditation evidence"
    },
    sustainment: {
      title: "Nobody owns it after delivery",
      why: "A system only one vendor can maintain isn't an asset you own — it's a dependency you rent.",
      fixes: [
        ["Name the maintaining team", "Before delivery, not after."],
        ["Hand over source and runbooks", "As a delivery condition."],
        ["Rehearse the handover", "While the build team is still there."]
      ],
      product: "Documented handover & sustainment"
    },
    feasibility: {
      title: "You don't yet know what's feasible or what it costs",
      why: "The most expensive mistake in defence technology is building the wrong thing well. A short feasibility gate prevents it.",
      fixes: [
        ["Write the requirement first", "Environment, users, constraints, success."],
        ["Cost the proof, not the product", "Fund the next gate."],
        ["Test the riskiest assumption", "Before the schedule hardens."]
      ],
      product: "Capability brief & feasibility study"
    }
  };

  /* ---------------- dataset selection ---------------- */
  const MODE = root.dataset.quiz === "defence" ? "defence" : "business";
  const IS_DEF = MODE === "defence";
  let Q = IS_DEF ? DEF_Q : BUS_Q;
  const PROFILE = IS_DEF ? DEF_PROFILE : BUS_PROFILE;
  const TOTAL_Q = Q.length + PROFILE.length;
  const RESULTS = IS_DEF ? DEF_RESULTS : BUS_RESULTS;
  let AREAS = IS_DEF ? DEF_AREAS : BUS_AREAS;

  const pad2 = (n) => String(n).padStart(2, "0");
  const DEF_PHASES = IS_DEF ? [
    { label: "Intake",        range: [0, 0] },
    { label: "Field systems", range: [1, 4] },
    { label: "AI & comms",    range: [5, 8] },
    { label: "Operations",    range: [9, 10] },
    { label: "Assurance",     range: [11, 14] }
  ] : [];
  const AREA_KEYS = AREAS.map((a) => a.key);
  const AREA_LABEL = AREAS.reduce((m, a) => (m[a.key] = a.label, m), {});
  const QUESTION_AREA = {};
  AREAS.forEach((a) => a.qs.forEach((i) => { QUESTION_AREA[i] = a.key; }));
  const phaseForStep = (step) => DEF_PHASES.findIndex((p) => step >= p.range[0] && step <= p.range[1]);
  const STAGES = IS_DEF
    ? DEF_PHASES.map((p) => ({ label: p.label, range: p.range }))
    : [
        { label: "Starting point", range: [1, 4] },
        { label: "Wider checks", range: [5, 9] },
        { label: "Final checks", range: [10, 14] }
      ];
  const stageForStep = (step) => STAGES.findIndex((st) => step >= st.range[0] && step <= st.range[1]);

  /* ---------------- state ---------------- */
  const fresh = () => ({
    id: "q_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    startedAt: Date.now(),
    updatedAt: Date.now(),
    stage: "intro",
    step: 0,
    answers: {},
    profile: {},
    profileStep: 0,
    person: { name: "", business: "", industry: "", industryKey: "generic" },
    email: "",
    contact: {},
    completed: false,
    exitShown: false,
    streak: 0,
    maxStreak: 0,
    xpTotal: 0,
    xpRecent: 0
  });

  let S = (() => {
    try {
      let saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!IS_DEF && saved) saved = window.keloReorderBusinessState(saved, BUS_Q.map((_, index) => 'q' + (index + 1)));
      return window.keloRestoreScorecard(saved, fresh, Q, PROFILE);
    } catch (e) {}
    return fresh();
  })();

  let businessRoute = null;
  const applyBusinessRoute = () => {
    if (IS_DEF) return;
    const declared = BUS_Q[0].a[S.answers[0]]?.[1] || 'unsure';
    businessRoute = window.keloBuildBusinessRoute(BUS_Q, BUS_AREAS, declared);
    S = window.keloReorderBusinessState(S, businessRoute.questionOrder);
    Q = businessRoute.questions; AREAS = businessRoute.areas;
    S.routeKey = businessRoute.key; S.routeVersion = 1;
    Object.keys(QUESTION_AREA).forEach(key => delete QUESTION_AREA[key]);
    AREAS.forEach(area => area.qs.forEach(index => { QUESTION_AREA[index] = area.key; }));
  };
  applyBusinessRoute();

  const incoming = new URLSearchParams(location.search);
  if (incoming.get("industry") && S.stage === "intro") {
    S.person.industry = incoming.get("industry").slice(0, 160);
    S.person.industryKey = matchIndustry(S.person.industry).key;
  }

  const industryPreset = () => INDUSTRY_PRESETS.find((p) => p.key === (S.person && S.person.industryKey))
    || INDUSTRY_PRESETS[INDUSTRY_PRESETS.length - 1];
  const BIZ_LABELS = {
    security: "security company", health: "practice", trades: "contracting business",
    home: "service business", realestate: "property business", automotive: "shop",
    logistics: "operation", manufacturing: "operation", tech: "business",
    creative: "studio", finance: "firm", professional: "firm", retail: "store",
    hospitality: "venue", education: "program", personal: "business",
    nonprofit: "organisation", government: "team", agriculture: "operation",
    energy: "operation", wholesale: "operation", generic: "business"
  };
  const vocab = () => Object.assign({ biz: BIZ_LABELS[industryPreset().key] || "business" }, industryPreset().vocab);
  const fill = (str) => String(str).replace(/\{(\w+)\}/g, (m, k) => vocab()[k] || m);
  const industryLabel = () => ((S.person && S.person.industry) || industryPreset().label || "Business").trim();

  /* ---------------- tracking ---------------- */
  const track = (name, props) => {
    const payload = Object.assign({ event: name, quizId: S.id, ts: Date.now() }, props || {});
    (window.dataLayer = window.dataLayer || []).push(payload);
    if (typeof window.gtag === "function") window.gtag("event", name, props || {});
    try {
      const log = JSON.parse(localStorage.getItem("kelo_quiz_events") || "[]");
      log.push(payload);
      localStorage.setItem("kelo_quiz_events", JSON.stringify(log.slice(-200)));
    } catch (e) {}
    if (ENDPOINT) {
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "event", ...payload }),
        keepalive: true
      }).catch(() => {});
    }
  };

  /* ---------------- persistence ---------------- */
  const persist = (isLead) => {
    S.updatedAt = Date.now();
    if (!IS_DEF) S.questionOrder = Q.map(item => item.id);
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (S.email) {
      try {
        const leads = JSON.parse(localStorage.getItem(LEADS) || "[]");
        const i = leads.findIndex((l) => l.id === S.id);
        const row = { id: S.id, email: S.email, contact: S.contact, step: S.step, completed: S.completed, updatedAt: S.updatedAt, answers: S.answers, profile: S.profile };
        if (i >= 0) leads[i] = row; else leads.push(row);
        localStorage.setItem(LEADS, JSON.stringify(leads.slice(-50)));
      } catch (e) {}
    }
    if (ENDPOINT && (isLead || S.email)) {
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "lead", ...S }),
        keepalive: true
      }).catch(() => {});
    }
  };

  const flushAbandon = () => {
    if (S.stage !== "intro" && !S.completed) {
      track("quiz_abandon", { step: S.step, hadEmail: !!S.email });
    }
  };
  window.addEventListener("pagehide", flushAbandon);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flushAbandon();
  });

  /* ---------------- answer rewards ---------------- */
  const stepsWrap = document.createElement("div");
  stepsWrap.className = "q-steps";
  stepsWrap.setAttribute("aria-hidden", "true");

  const deck = document.createElement("div");
  deck.className = "q-progress-deck";
  deck.setAttribute("data-q-progress-deck", "");
  deck.setAttribute("aria-hidden", "true");
  const deckTop = document.createElement("div");
  deckTop.className = "q-progress-top";
  deckTop.innerHTML = '<span class="q-progress-k">Progress</span><span class="q-progress-count" data-q-progress-count>00 / ' + pad2(TOTAL_Q) + '</span>';
  const railWrap = document.createElement("div");
  railWrap.className = "q-steps-rail";
  railWrap.appendChild(stepsWrap);
  const head = document.createElement("span");
  head.className = "q-steps-head";
  head.setAttribute("aria-hidden", "true");
  railWrap.appendChild(head);
  deck.append(deckTop, railWrap);
  const progressAnchor = document.querySelector(".q-progress");
  if (progressAnchor) progressAnchor.after(deck);
  else document.querySelector(".q-meta")?.before(deck);
  let lastProgressCount = -1;

  const buildSteps = () => {
    stepsWrap.innerHTML = "";
    for (let i = 0; i < Q.length; i++) {
      const el = document.createElement("i");
      el.style.setProperty("--i", i);
      stepsWrap.appendChild(el);
    }
  };
  buildSteps();

  const paintSteps = () => {
    const coreDone = S.stage === "profile" || S.stage === "email" || S.stage === "result";
    [...stepsWrap.children].forEach((el, i) => {
      const answered = S.answers[i] !== undefined;
      el.classList.toggle("done", answered || coreDone);
      el.classList.toggle("now", !answered && !coreDone && i === S.step && S.stage === "question");
    });
  };

  /* ---------------- defence scan rail ---------------- */
  const rail = document.querySelector(".q-rail");
  let railEls = null;

  const initRail = () => {
    if (!rail) return;
    const blips = rail.querySelector(".q-blips");
    if (blips) {
      blips.innerHTML = AREA_KEYS.map((key, i) => {
        const a = (i / AREA_KEYS.length) * Math.PI * 2 - Math.PI / 2;
        const x = (100 + Math.cos(a) * 58).toFixed(1);
        const y = (100 + Math.sin(a) * 58).toFixed(1);
        return `<circle class="q-blip" data-blip="${key}" cx="${x}" cy="${y}" r="3"></circle>`;
      }).join("");
    }
    const phases = rail.querySelector("[data-q-phases]");
    if (phases) {
      phases.innerHTML = DEF_PHASES.map((p, i) => `
        <div class="q-phase" data-phase="${i}">
          <span class="n">${pad2(i + 1)}</span>
          <span class="t">${p.label}</span>
          <span class="b"><i></i></span>
        </div>`).join("");
    }
    railEls = {
      count: rail.querySelector("[data-q-rail-count]"),
      label: rail.querySelector("[data-q-rail-label]"),
      state: rail.querySelector("[data-q-rail-state]"),
      phase: rail.querySelector("[data-q-rail-phase]"),
      total: rail.querySelector("[data-q-rail-total]"),
      phases: [...rail.querySelectorAll("[data-phase]")],
      blips: [...rail.querySelectorAll("[data-blip]")]
    };
  };
  initRail();

  const paintRail = () => {
    if (!railEls) return;
    const answered = Object.keys(S.answers).length;
    const result = S.stage === "result";
    const areas = result ? compute().areas : null;

    if (railEls.count) railEls.count.textContent = result ? String(compute().score) : pad2(answered);
    if (railEls.label) railEls.label.textContent = result ? "index" : "signals";
    if (railEls.state) railEls.state.textContent =
      S.stage === "intro" ? "Standby" : result ? "Complete" : S.stage === "email" ? "Debrief" : S.stage === "profile" ? "Profile" : "Scanning";
    if (railEls.total) railEls.total.textContent = answered + " / " + Q.length;

    if (railEls.phase) {
      const ph = S.stage === "question" ? phaseForStep(S.step) : -1;
      railEls.phase.textContent = result
        ? "Scan complete"
        : S.stage === "email" ? "Debrief"
        : S.stage === "profile" ? "Project profile"
        : ph >= 0 ? DEF_PHASES[ph].label : "Standby";
    }

    railEls.phases.forEach((el, i) => {
      const [a, b] = DEF_PHASES[i].range;
      const total = b - a + 1;
      const done = Object.keys(S.answers).filter((k) => Number(k) >= a && Number(k) <= b).length;
      el.classList.toggle("done", done === total || S.stage === "profile" || S.stage === "email" || result);
      el.classList.toggle("now", !result && S.stage === "question" && S.step >= a && S.step <= b);
      const fill = el.querySelector(".b i");
      if (fill) fill.style.width = Math.round((done / total) * 100) + "%";
    });

    railEls.blips.forEach((el) => {
      el.classList.remove("part", "done", "ok", "warn", "low");
      const key = el.dataset.blip;
      if (result) {
        const a = areas.find((x) => x.key === key);
        if (a) el.classList.add(a.pct >= 70 ? "ok" : a.pct >= 40 ? "warn" : "low");
        return;
      }
      const area = AREAS.find((x) => x.key === key);
      if (!area) return;
      const done = area.qs.filter((i) => S.answers[i] !== undefined).length;
      if (done === area.qs.length) el.classList.add("done");
      else if (done > 0) el.classList.add("part");
    });
  };

  const pingArea = (key) => {
    if (!railEls || !key) return;
    const el = railEls.blips.find((b) => b.dataset.blip === key);
    if (!el) return;
    el.classList.add("ping");
    setTimeout(() => el.classList.remove("ping"), 700);
  };

  let navDir = 1;
  let lastKeyboard = false;

  const burst = (x, y, text) => {
    if (reduced.matches) return;
    const el = document.createElement("span");
    el.className = "q-burst";
    for (let i = 0; i < 6; i++) {
      const d = document.createElement("i");
      d.className = "q-dot";
      const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 26 + Math.random() * 26;
      d.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      d.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      el.appendChild(d);
    }
    el.appendChild(document.createTextNode(text));
    el.style.left = x + "px";
    el.style.top = y + "px";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  };

  const spawnRipple = (btn, x, y) => {
    if (reduced.matches || !x) return;
    const r = btn.getBoundingClientRect();
    const rip = document.createElement("span");
    rip.className = "q-ripple";
    const d = Math.max(r.width, r.height) * 1.7;
    rip.style.width = rip.style.height = d + "px";
    rip.style.left = x - r.left - d / 2 + "px";
    rip.style.top = y - r.top - d / 2 + "px";
    btn.appendChild(rip);
    setTimeout(() => rip.remove(), 620);
  };

  let toastTimer = null;
  const toast = (text, type) => {
    if (reduced.matches) return;
    let el = document.querySelector(".q-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "q-toast";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.className = "q-toast" + (type ? " q-toast-" + type : "");
    requestAnimationFrame(() => el.classList.add("on"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), type === "combo" ? 2600 : 2200);
  };

  /* ---------------- gamification: streak + xp ---------------- */
  const isHealthyAnswer = (i) => {
    const pick = S.answers[i];
    if (pick === undefined) return true;
    if (i === 0) return true; // q1 is diagnostic, not scored
    return !Q[i].a[pick][1];
  };

  const updateStreak = () => {
    const recent = [];
    for (let i = S.step; i >= 0 && recent.length < 10; i--) {
      if (S.answers[i] !== undefined) recent.push(isHealthyAnswer(i));
    }
    let s = 0;
    for (const g of recent) { if (g) s++; else break; }
    S.streak = s;
    if (s > S.maxStreak) S.maxStreak = s;
    const xp = recent[0] ? 10 + Math.min(s * 2, 16) : 0; // healthy = base xp, more for streaks
    S.xpRecent = xp;
    S.xpTotal += xp;
    return { streak: s, xp };
  };

  const comboToast = (streak, xp) => {
    if (streak >= 10) toast("🔥 Perfect run! x10 streak", "combo");
    else if (streak >= 8) toast("⚡ On fire — x" + streak + " streak", "combo");
    else if (streak === 5) toast("✨ Five in a row — sharp", "combo");
    else if (streak === 3) toast("🎯 Three straight", "combo");
    if (xp > 0) {
      const xpEl = document.createElement("span");
      xpEl.className = "q-xp-pop";
      xpEl.textContent = "+" + xp + "XP";
      const card = document.querySelector(".quiz-card");
      if (card) card.appendChild(xpEl);
      setTimeout(() => xpEl.remove(), 1500);
    }
  };

  const stageVeil = (html, cb, ms) => {
    if (reduced.matches) { cb(); return; }
    const el = document.createElement("div");
    el.className = "q-stagecue" + (root.classList.contains("quiz-light") ? " light" : "");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="q-stagecue-in">' + html + '</div>';
    body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => { el.remove(); cb(); }, 260);
    }, ms || 850);
  };

  const showStageFx = (idx, cb) => {
    const st = STAGES[idx] || STAGES[0];
    const n = Object.keys(S.answers).length;
    const pct = Math.round((n / Q.length) * 100);
    if (metaStep) metaStep.textContent = IS_DEF ? st.label + " · " + n + " of " + Q.length : n + " of " + Q.length + " answered";
    if (stagebarEl) [...stagebarEl.children].forEach((el, i) => { el.classList.toggle("on", i === idx); el.classList.toggle("done", i < idx); });
    buzz(16);
    track("quiz_stage", { stage: st.label, index: idx + 1 });
    stageVeil(
      '<span class="q-stagefx-k">' + (IS_DEF ? "Phase " : "Stage ") + pad2(idx + 1) + " / " + pad2(STAGES.length) + '</span>' +
      '<b>' + st.label + '</b>' +
      '<p>' + Object.keys(S.answers).length + " of " + Q.length + " checks captured</p>" +
      '<div class="q-stagefx-bar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="q-stagefx-next">Next: ' + (STAGES[idx + 1] ? STAGES[idx + 1].label : "Debrief") + '</span>',
      cb
    );
  };

  const showCompleteFx = (cb) => {
    buzz(24);
    stageVeil(
      '<span class="q-stagefx-k">' + (IS_DEF ? "Scan complete" : "Score complete") + '</span>' +
      '<b>All ' + Q.length + ' checks captured</b>' +
      '<p>Building your ' + (IS_DEF ? "readiness index" : "score") + '…</p>' +
      '<div class="q-stagefx-bar"><i style="width:100%"></i></div>',
      cb,
      1050
    );
  };

  const showProfileFx = (cb) => {
    buzz(18);
    stageVeil(
      '<span class="q-stagefx-k">' + (IS_DEF ? "Scan complete" : "Scorecard complete") + '</span>' +
      '<b>' + PROFILE.length + ' quick ' + (IS_DEF ? "project details" : "details") + '</b>' +
      '<p>' + (IS_DEF ? "So the index and the call fit the program." : "So your score and the call fit your business.") + '</p>' +
      '<div class="q-stagefx-bar"><i style="width:100%"></i></div>' +
      '<span class="q-stagefx-next">Next: ' + (IS_DEF ? "project profile" : "business profile") + '</span>',
      cb,
      900
    );
  };

  const pulseConstraint = () => {
    if (reduced.matches) return;
    const el = document.createElement("div");
    el.className = "q-lockfx";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  };

  const flourish = () => {
    if (reduced.matches) return;
    const flash = document.createElement("div");
    flash.className = "q-flash";
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 1200);

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.42;
    const colors = ["#ff5e6c", "#ffb3ba", "#ffffff", "#e10600"];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement("i");
      s.className = "q-spark";
      const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 90 + Math.random() * 150;
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      s.style.width = s.style.height = (4 + Math.random() * 4).toFixed(0) + "px";
      s.style.background = colors[i % colors.length];
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      s.style.setProperty("--rot", (Math.random() * 540 - 270).toFixed(0) + "deg");
      s.style.animationDelay = (Math.random() * 0.1) + "s";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  };

  const confettiColors = () => root.classList.contains("quiz-light")
    ? ["#e10600", "#ff5e6c", "#ffb3ba", "#ffd166", "#1a0b0b", "#ffffff"]
    : ["#ff5e6c", "#ffb3ba", "#ffffff", "#e10600", "#ffd166"];

  const clickConfetti = (x, y) => {
    if (reduced.matches) return;
    const colors = confettiColors();
    const compact = window.matchMedia("(max-width: 620px)").matches;
    const count = compact ? 27 : 42;

    const ring = document.createElement("span");
    ring.className = "q-click-ring";
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 820);

    const glow = document.createElement("span");
    glow.className = "q-click-glow";
    glow.style.left = x + "px";
    glow.style.top = y + "px";
    document.body.appendChild(glow);
    setTimeout(() => glow.remove(), 720);

    for (let i = 0; i < count; i++) {
      const p = document.createElement("i");
      const roll = Math.random();
      const shape = roll < 0.14 ? "spark" : roll < 0.36 ? "strip" : roll < 0.56 ? "round" : "";
      p.className = "q-piece" + (shape ? " " + shape : "");
      const ang = Math.random() * Math.PI * 2;
      const dist = 52 + Math.random() * 156;
      const lift = 18 + Math.random() * 42;
      p.style.left = x + "px";
      p.style.top = y + "px";
      p.style.background = colors[i % colors.length];
      if (shape === "strip") {
        p.style.width = (3 + Math.random() * 3).toFixed(0) + "px";
        p.style.height = (10 + Math.random() * 11).toFixed(0) + "px";
      } else if (shape === "round" || shape === "spark") {
        const size = (4 + Math.random() * 5).toFixed(0) + "px";
        p.style.width = size;
        p.style.height = size;
      } else {
        p.style.width = (5 + Math.random() * 5).toFixed(0) + "px";
        p.style.height = (4 + Math.random() * 7).toFixed(0) + "px";
      }
      p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(0) + "px");
      p.style.setProperty("--dy", (Math.sin(ang) * dist - lift).toFixed(0) + "px");
      p.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
      p.style.setProperty("--dur", (0.9 + Math.random() * 0.75).toFixed(2) + "s");
      p.style.animationDelay = (Math.random() * 0.075) + "s";
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 2200);
    }
  };

  const confettiRain = (count) => {
    if (reduced.matches || !count) return;
    const colors = confettiColors();
    for (let i = 0; i < count; i++) {
      const p = document.createElement("i");
      p.className = "q-rain";
      p.style.left = (Math.random() * 100).toFixed(2) + "vw";
      p.style.background = colors[i % colors.length];
      p.style.width = (5 + Math.random() * 6).toFixed(0) + "px";
      p.style.height = (8 + Math.random() * 8).toFixed(0) + "px";
      p.style.animationDelay = (Math.random() * 0.45).toFixed(2) + "s";
      p.style.animationDuration = (1.6 + Math.random() * 1.1).toFixed(2) + "s";
      p.style.setProperty("--drift", (Math.random() * 180 - 90).toFixed(0) + "px");
      p.style.setProperty("--rot", (Math.random() * 900 - 450).toFixed(0) + "deg");
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 3200);
    }
  };

  const showResultFx = (score, band) => {
    if (reduced.matches) return;
    const light = root.classList.contains("quiz-light");
    const title = score >= 75 ? "Congratulations" : score >= 50 ? "Score complete" : "Constraint found";
    const sub = score >= 50
      ? "You scored " + score + " — " + band + "."
      : band + " — here's the fix that matters.";
    const el = document.createElement("div");
    el.className = "q-resultfx" + (light ? " light" : "");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<div class="q-resultfx-in">' +
        '<span class="q-resultfx-k">' + (IS_DEF ? "Readiness index" : "Business score") + '</span>' +
        '<b>' + title + '</b>' +
        '<span class="q-resultfx-score">' + score + '</span>' +
        '<p>' + sub + '</p>' +
      '</div>';
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    if (score >= 50) confettiRain(100);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 380);
    }, 1800);
  };

  /* ---------------- render ---------------- */
  const body = document.getElementById("q-body");

  /* ---------- immersive mode ---------- */
  let fsHome = null;
  let fsPlaceholder = null;
  let fsVeil = null;
  let fsClose = null;
  let isFs = false;

  const ensureFsVeil = () => {
    if (fsVeil) return;
    fsVeil = document.createElement("div");
    fsVeil.className = "q-fs-veil";
    fsVeil.setAttribute("aria-hidden", "true");
    document.body.appendChild(fsVeil);
  };

  const addFsClose = (light) => {
    fsClose = document.createElement("button");
    fsClose.type = "button";
    fsClose.className = "q-fs-close" + (light ? " light" : "");
    fsClose.setAttribute("aria-label", "Exit full screen and return to the page");
    fsClose.innerHTML = '<span aria-hidden="true">×</span>';
    fsClose.addEventListener("click", () => exitFullscreen());
    document.body.appendChild(fsClose);
  };

  const enterFullscreen = (instant = false) => {
    if (isFs || !body) return;
    isFs = true;
    const light = root.classList.contains("quiz-light");
    const apply = () => {
      fsHome = root.parentNode;
      fsPlaceholder = document.createComment("quiz-home");
      fsHome.insertBefore(fsPlaceholder, root);
      ensureFsVeil();
      document.body.classList.add("q-fs");
      document.body.classList.toggle("q-fs-light", light);
      document.body.appendChild(root);
      addFsClose(light);
    };
    if (!instant && !reduced.matches && document.startViewTransition) {
      try { document.startViewTransition(apply); } catch (e) { apply(); }
    } else apply();
  };

  const exitFullscreen = () => {
    if (!isFs) return;
    isFs = false;
    const apply = () => {
      document.body.classList.remove("q-fs", "q-fs-light");
      if (fsPlaceholder && fsPlaceholder.parentNode) fsPlaceholder.parentNode.insertBefore(root, fsPlaceholder);
      if (fsPlaceholder) fsPlaceholder.remove();
      fsPlaceholder = null;
      fsHome = null;
      if (fsVeil) { fsVeil.remove(); fsVeil = null; }
      if (fsClose) { fsClose.remove(); fsClose = null; }
    };
    if (!reduced.matches && document.startViewTransition) {
      try { document.startViewTransition(apply); } catch (e) { apply(); }
    } else apply();
  };

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isFs) exitFullscreen();
  });
  const bar = document.querySelector(".q-progress i");
  const metaStep = document.querySelector("[data-q-step]");
  const backBtn = document.querySelector("[data-q-back]");
  const saveBtn = document.querySelector("[data-q-save]");
  let stagebarEl = null;
  let etaEl = null;

  const buildStagebar = () => {
    if (IS_DEF) return;
    const meta = document.querySelector(".q-meta");
    if (!meta || document.querySelector(".q-stagebar")) return;
    stagebarEl = document.createElement("div");
    stagebarEl.className = "q-stagebar";
    stagebarEl.setAttribute("aria-hidden", "true");
    STAGES.forEach((st, i) => {
      const el = document.createElement("span");
      el.className = "q-stage";
      el.dataset.stage = i;
      el.innerHTML = "<em>0" + (i + 1) + "</em>" + st.label;
      stagebarEl.appendChild(el);
    });
    meta.before(stagebarEl);
  };
  buildStagebar();
  if (metaStep && !document.querySelector(".q-eta")) {
    etaEl = document.createElement("span");
    etaEl.className = "q-eta";
    etaEl.setAttribute("data-q-eta", "");
    metaStep.after(etaEl);
  }

  const paintStagebar = () => {
    if (!stagebarEl) return;
    const cur = S.stage === "question" ? stageForStep(S.step) : -1;
    const coreDone = S.stage === "profile" || S.stage === "email" || S.stage === "result";
    [...stagebarEl.children].forEach((el, i) => {
      el.classList.toggle("on", i === cur);
      el.classList.toggle("done", coreDone || i < cur);
    });
  };

  const totalSteps = TOTAL_Q + 1; // questions + profile + email
  const setProgress = () => {
    let done = 0;
    if (S.stage === "question") done = S.step + 1;
    else if (S.stage === "profile") done = Q.length + Object.keys(S.profile).length;
    else if (S.stage === "email") done = totalSteps;
    else if (S.stage === "result") done = totalSteps;
    bar.style.transform = "scaleX(" + Math.min(1, done / totalSteps) + ")";
    const answeredCount = Object.keys(S.answers).length;
    const profileCount = Object.keys(S.profile).length;
    const shownCount = (S.stage === "result" || S.stage === "email")
      ? TOTAL_Q
      : answeredCount + (S.stage === "profile" ? profileCount : 0);
    const pct = Math.min(1, shownCount / TOTAL_Q);
    deck.style.setProperty("--qp", pct.toFixed(4));
    const countEl = deck.querySelector("[data-q-progress-count]");
    if (countEl) countEl.textContent = pad2(shownCount) + " / " + pad2(TOTAL_Q);
    if (shownCount !== lastProgressCount) {
      lastProgressCount = shownCount;
      head.classList.remove("bump");
      void head.offsetWidth;
      head.classList.add("bump");
    }
    if (S.stage === "result") {
      metaStep.textContent = IS_DEF ? "Scan complete" : "Complete";
    } else if (IS_DEF) {
      if (S.stage === "profile") metaStep.textContent = "Project profile · " + profileCount + " of " + PROFILE.length;
      else {
        const ph = S.stage === "question" ? phaseForStep(S.step) : -1;
        const pre = ph >= 0 ? DEF_PHASES[ph].label : S.stage === "email" ? "Debrief" : "Standby";
        metaStep.textContent = pre + " · " + (S.stage === "email" ? "profile complete" : answeredCount + " of " + Q.length);
      }
    } else if (S.stage === "profile") {
      metaStep.textContent = "Quick details · " + profileCount + " of " + PROFILE.length;
    } else if (S.stage === "email") {
      metaStep.textContent = "Quick details complete";
    } else if (S.stage === "intro") {
      metaStep.textContent = "Pain point · 1 of " + Q.length;
    } else if (S.stage === "who") {
      metaStep.textContent = "Setup · " + Q.length + " questions total";
    } else {
      metaStep.textContent = answeredCount + " of " + Q.length + " answered";
    }
    if (etaEl) {
      if (S.stage === "question" || S.stage === "profile") {
        const left = Math.max(0, TOTAL_Q - shownCount);
        const mins = Math.max(1, Math.round((left * 8) / 60));
        etaEl.textContent = "· " + Math.round((shownCount / TOTAL_Q) * 100) + "% · ~" + mins + " min left";
      } else etaEl.textContent = "";
    }
    paintSteps();
    paintRail();
    paintStagebar();
    backBtn.style.visibility = (S.stage === "question" && S.step > 0) || S.stage === "who" || S.stage === "profile" || S.stage === "email" ? "visible" : "hidden";
    saveBtn.style.display = S.stage === "who" || S.stage === "question" || S.stage === "profile" || S.stage === "email" ? "inline" : "none";
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const renderIntro = () => {
    if (isFs) exitFullscreen();
    S.stage = "intro";
    if (IS_DEF) {
      body.innerHTML = `
        <div class="q-step q-intro-def">
          <span class="q-label">Readiness scan · standby</span>
          <h2 class="q-title q-intro-title">${Q.length} checks.<br><em>One constraint.</em></h2>
          <p class="q-hint">Answer as it actually is, not as the deck says. There are no trick questions — just the gap that's hardest to see from inside the project. Three quick project details follow the scan.</p>
          <div class="q-intro-stats">
            <div><b>${Q.length}</b><span>checks</span></div>
            <div><b>${AREAS.length}</b><span>areas</span></div>
            <div><b>~3</b><span>minutes</span></div>
          </div>
          <button class="btn btn-primary q-start" data-start>Initiate the scan <span aria-hidden="true">→</span></button>
          <p class="q-note">No uploads · no account needed · answers save as you go</p>
        </div>`;
      body.querySelector("[data-start]").addEventListener("click", () => {
        S.stage = "question"; S.step = 0;
        track("quiz_start");
        persist();
        renderQuestion();
      });
    } else {
      // business: show Q1 pain points first, THEN ask who you are
      const item = Q[0];
      body.innerHTML = `
        <div class="q-step">
          <span class="q-label">Pick your biggest headache — we'll ask who's asking next</span>
          <h2 class="q-title" tabindex="-1">${esc(fill(item.q))}</h2>
          <div class="q-options">
            ${item.a.map((opt, i) => `
              <button class="q-option" type="button" data-intro="${i}" aria-pressed="false" style="--i:${i}">
                <span class="k">${String.fromCharCode(65 + i)}</span> ${esc(opt[0])}
              </button>`).join("")}
          </div>
          <p class="q-note" style="margin-top:14px">${Q.length - 1} quick questions follow · ~3 minutes</p>
        </div>`;

      body.querySelectorAll("[data-intro]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          if (e && e.clientX) spawnRipple(btn, e.clientX, e.clientY);
          const i = Number(btn.dataset.intro);
          S.answers[0] = i;
          applyBusinessRoute();
          track("quiz_step", { step: 1, question: fill(item.q), answer: fill(item.a[i][0]), category: item.a[i][1] || "declared" });
          track("quiz_start");
          persist();
          body.querySelectorAll("[data-intro]").forEach((b) => {
            const selected = b === btn;
            b.classList.toggle("selected", selected);
            b.setAttribute("aria-pressed", String(selected));
          });
          clickConfetti(e ? e.clientX : btn.getBoundingClientRect().left + btn.getBoundingClientRect().width / 2, e ? e.clientY : btn.getBoundingClientRect().top + btn.getBoundingClientRect().height / 2);
          buzz(8);
          if (!isFs) enterFullscreen();
          setTimeout(() => { stageLocked = true; showStageFx(0, () => { stageLocked = false; renderWho(); }); }, 380);
        });
      });
    }
    setProgress();
  };

  const renderWho = () => {
    S.stage = "who";
    body.innerHTML = `
      <div class="q-step q-from-r">
        <span class="q-label">And who are we scoring?</span>
        <h2 class="q-title" tabindex="-1">What can we call you — and what's your industry?</h2>
        <p class="q-hint">This is where the questions start using the right words. Pick an industry and the quiz adapts — jobs and crews for trades, appointments and clinicians for health, orders and drivers for logistics.</p>
        <form class="q-setup" id="q-setup" novalidate>
          <div class="q-setup-grid">
            <label class="qf">
              <span>First name <em>*</em></span>
              <input name="name" type="text" autocomplete="given-name" placeholder="Jordan" value="${esc((S.person && S.person.name) || "")}">
            </label>
            <label class="qf">
              <span>Business name</span>
              <input name="business" type="text" autocomplete="organization" placeholder="Jordan's Plumbing" value="${esc((S.person && S.person.business) || "")}">
            </label>
          </div>
          <label class="qf qf-industry">
            <span>Industry <em>*</em></span>
            <input name="industry" type="text" autocomplete="off" list="q-industries" placeholder="Start typing — 130+ industries, or type your own…" value="${esc((S.person && S.person.industry) || "")}">
            <datalist id="q-industries">${INDUSTRY_LIST.map((x) => `<option value="${esc(x)}"></option>`).join("")}</datalist>
          </label>
          <p class="q-tailor" data-tailor hidden></p>
          <button class="btn btn-primary q-start" type="submit">Start the scorecard <span aria-hidden="true">→</span></button>
          <p class="q-note">No obligation · ${Q.length - 1} questions follow + ${PROFILE.length} quick details · ~3 minutes</p>
        </form>
      </div>`;

    const setup = body.querySelector("#q-setup");
    const indInput = setup.querySelector('[name="industry"]');
    const tailor = setup.querySelector("[data-tailor]");
    const paintTailor = () => {
      const v = indInput.value.trim();
      if (!v) { tailor.hidden = true; return; }
      const p = matchIndustry(v);
      tailor.hidden = false;
      tailor.innerHTML = p.key === "generic"
        ? `No preset for "${esc(v)}" yet — the questions use neutral wording, and your industry is still saved with your answers.`
        : `Tailored wording: <b>${esc(p.label)}</b> · ${esc(p.vocab.works)} and ${esc(p.vocab.workers)}.`;
    };
    indInput.addEventListener("input", paintTailor);
    paintTailor();
    setup.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = setup.querySelector('[name="name"]').value.trim();
      const business = setup.querySelector('[name="business"]').value.trim();
      const industry = indInput.value.trim();
      let ok = true;
      const mark = (input, bad) => {
        input.classList.toggle("bad", bad);
        const lab = input.closest(".qf");
        if (lab) lab.classList.toggle("valid", !bad);
        if (bad) { ok = false; lab?.classList.add("shake"); setTimeout(() => lab?.classList.remove("shake"), 380); }
      };
      mark(setup.querySelector('[name="name"]'), !name);
      mark(indInput, !industry);
      if (!ok) { setup.querySelector("input.bad")?.focus(); return; }
      const preset = matchIndustry(industry);
      S.person = { name, business, industry, industryKey: preset.key };
      track("quiz_setup", { name, business, industry, industryKey: preset.key });
      S.stage = "question"; S.step = 1;
      navDir = 1;
      persist();
      renderQuestion();
    });
    setProgress();
  };

  const renderQuestion = () => {
    S.stage = "question";
    const item = Q[S.step];
    const chosen = S.answers[S.step];
    const areaKey = QUESTION_AREA[S.step];
    const areaLabel = areaKey ? AREA_LABEL[areaKey] : "Intake";
    body.innerHTML = `
      <div class="q-step ${navDir < 0 ? "q-from-l" : "q-from-r"}">
        <span class="q-label">${IS_DEF ? `Check ${pad2(S.step + 1)} / ${Q.length} · ${areaLabel}` : `Question ${S.step + 1} of ${Q.length} · ${esc(industryLabel())}`}</span>
        <h2 class="q-title" tabindex="-1">${esc(fill(item.q))}</h2>
        ${!IS_DEF && S.step === 1 ? `<p class="q-hint">${esc(businessRoute.introduction)}</p>` : ""}
        <div class="q-options">
          ${item.a.map((opt, i) => `
            <button class="q-option ${chosen === i ? "selected" : ""}" data-opt="${i}" style="--i:${i}">
              <span class="k">${IS_DEF ? i + 1 : String.fromCharCode(65 + i)}</span> ${esc(fill(opt[0]))}
            </button>`).join("")}
        </div>
        <div class="q-nav">
          <button class="back" data-back ${S.step === 0 ? 'style="visibility:hidden"' : ""}>← Back</button>
          <span class="sp"></span>
          <span class="q-note">${IS_DEF ? "Press 1–" + item.a.length + " · ← to go back" : "Saved automatically"}</span>
        </div>
      </div>`;

    body.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        btn.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      });
      btn.addEventListener("click", (e) => {
        if (e && e.clientX) spawnRipple(btn, e.clientX, e.clientY);
        const i = Number(btn.dataset.opt);
        S.answers[S.step] = i;
        if (!IS_DEF && S.step === 0) {
          S.stage = 'who'; applyBusinessRoute();
          track('quiz_step', { step: 1, question_id: 'q1', question: fill(item.q), answer: fill(item.a[i][0]), category: item.a[i][1] || 'declared' });
          persist(); renderWho(); return;
        }
        if (S.step === 0 && !isFs) enterFullscreen();
        track("quiz_step", { step: S.step + 1, question_id: item.id || "q" + (S.step + 1), question: fill(item.q), answer: fill(item.a[i][0]), category: item.a[i][1] || "healthy" });
        persist();
        body.querySelectorAll("[data-opt]").forEach((b) => b.classList.toggle("selected", b === btn));
        paintSteps();
        paintRail();
        pingArea(QUESTION_AREA[S.step]);

        const answeredNow = document.querySelector("[data-q-step]");
        const n = Object.keys(S.answers).length;
        if (answeredNow) {
          if (IS_DEF) {
            const ph = phaseForStep(S.step);
            answeredNow.textContent = (ph >= 0 ? DEF_PHASES[ph].label : "Intake") + " · " + n + " of " + Q.length;
          } else {
            answeredNow.textContent = n + " of " + Q.length + " answered";
          }
        }

        const r = btn.getBoundingClientRect();
        const cx = e && e.clientX ? e.clientX : r.left + r.width / 2;
        const cy = e && e.clientY ? e.clientY : r.top + r.height / 2;
        burst(r.right - 38, r.top + r.height / 2, IS_DEF ? "+1 SIGNAL" : "+1");
        clickConfetti(cx, cy);

        if (IS_DEF) {
          const ph = phaseForStep(S.step);
          if (ph >= 0) {
            const [a, b] = DEF_PHASES[ph].range;
            const done = Object.keys(S.answers).filter((k) => Number(k) >= a && Number(k) <= b).length;
            if (done === b - a + 1) toast(DEF_PHASES[ph].label + " phase complete");
          }
        }

        // gamification: streak + XP
        const { streak, xp } = updateStreak();
        comboToast(streak, xp);

        // milestone toasts
        const mile = {
          3: "Three down — good start",
          6: "Six down — the pattern is forming",
          9: "Past halfway — keep going",
          12: "Three left — finish strong",
          14: "Last one — building your score"
        };
        if (mile[n]) toast(mile[n]);

        const stepAfter = S.step + 1;
        const goNext = () => {
          navDir = 1;
          if (stepAfter < Q.length) { S.step = stepAfter; persist(); renderQuestion(); }
          else if (PROFILE.length) { S.stage = "profile"; S.profileStep = 0; persist(); renderProfile(); }
          else { S.stage = "email"; persist(); renderContact(); }
        };
        const nextStage = STAGES.findIndex((st) => st.range[0] === stepAfter);
        if (stepAfter >= Q.length) {
          if (PROFILE.length) {
            setTimeout(() => { stageLocked = true; showProfileFx(() => { stageLocked = false; goNext(); }); }, 380);
          } else {
            setTimeout(() => { stageLocked = true; showCompleteFx(() => { stageLocked = false; goNext(); }); }, 380);
          }
        } else if (nextStage > 0) {
          setTimeout(() => { stageLocked = true; showStageFx(nextStage, () => { stageLocked = false; goNext(); }); }, 380);
        } else {
          setTimeout(goNext, 330);
        }
        buzz(8);
      });
    });
    body.querySelector("[data-back]")?.addEventListener("click", () => {
      if (S.step > 1) { S.step--; navDir = -1; persist(); renderQuestion(); }
      else if (S.step === 1 && !IS_DEF) { navDir = -1; S.stage = "who"; persist(); renderWho(); }
    });
    if (lastKeyboard) body.querySelector(".q-title")?.focus({ preventScroll: true });
    setProgress();
  };

  const profileLabels = () => PROFILE.map((item) => {
    const v = S.profile[item.k];
    if (v === undefined) return null;
    const opt = item.a.find((o) => o[1] === v);
    return opt ? opt[0] : null;
  }).filter(Boolean);

  const renderProfile = () => {
    S.stage = "profile";
    const item = PROFILE[S.profileStep];
    if (!item) { S.stage = "email"; persist(); renderContact(); return; }
    const chosen = S.profile[item.k];
    body.innerHTML = `
      <div class="q-step q-profile ${navDir < 0 ? "q-from-l" : "q-from-r"}">
        <span class="q-label">${IS_DEF ? "Project profile" : "Quick details"} · ${S.profileStep + 1} of ${PROFILE.length}</span>
        <h2 class="q-title" tabindex="-1">${esc(item.q)}</h2>
        <p class="q-hint">${esc(item.hint)}</p>
        <div class="q-options">
          ${item.a.map((opt, i) => `
            <button class="q-option ${chosen === opt[1] ? "selected" : ""}" data-profile="${i}" style="--i:${i}">
              <span class="k">${String.fromCharCode(65 + i)}</span> ${esc(opt[0])}
            </button>`).join("")}
        </div>
        <div class="q-nav">
          <button class="back" data-profile-back>← Back</button>
          <span class="sp"></span>
          <span class="q-note">${S.profileStep + 1 === PROFILE.length ? "Last detail — then your score" : "Saved automatically"}</span>
        </div>
      </div>`;

    body.querySelectorAll("[data-profile]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        btn.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      });
      btn.addEventListener("click", (e) => {
        if (e && e.clientX) spawnRipple(btn, e.clientX, e.clientY);
        const i = Number(btn.dataset.profile);
        const opt = item.a[i];
        S.profile[item.k] = opt[1];
        track("quiz_profile", { key: item.k, question: item.q, answer: opt[0], step: S.profileStep + 1 });
        persist();
        body.querySelectorAll("[data-profile]").forEach((b) => b.classList.toggle("selected", b === btn));
        paintSteps();
        paintRail();
        setProgress();

        const r = btn.getBoundingClientRect();
        const cx = e && e.clientX ? e.clientX : r.left + r.width / 2;
        const cy = e && e.clientY ? e.clientY : r.top + r.height / 2;
        clickConfetti(cx, cy);
        buzz(8);

        const goNext = () => {
          navDir = 1;
          if (S.profileStep + 1 < PROFILE.length) { S.profileStep++; persist(); renderProfile(); }
          else { S.stage = "email"; persist(); renderContact(); }
        };
        if (S.profileStep + 1 >= PROFILE.length) {
          setTimeout(() => { stageLocked = true; showCompleteFx(() => { stageLocked = false; goNext(); }); }, 340);
        } else {
          setTimeout(goNext, 300);
        }
      });
    });
    body.querySelector("[data-profile-back]")?.addEventListener("click", () => {
      navDir = -1;
      if (S.profileStep > 0) { S.profileStep--; persist(); renderProfile(); }
      else { S.step = Q.length - 1; S.stage = "question"; persist(); renderQuestion(); }
    });
    if (lastKeyboard) body.querySelector(".q-title")?.focus({ preventScroll: true });
    setProgress();
  };

  const CONTACT = {
    business: {
      title: "Your score is ready. How can we reach you?",
      hint: "Enter your details to view your score here and request a conversation about the constraint you named. Your score is not automatically emailed.",
      fields: [
        { k: "name", label: "Decision maker's name", type: "text", ac: "name", ph: "Jordan Smith", req: true },
        { k: "website", label: "Business website", type: "text", ac: "url", ph: "yourbusiness.com", req: true },
        { k: "email", label: "Email", type: "email", ac: "email", ph: "you@yourbusiness.com", req: true },
        { k: "phone", label: "Cell number", type: "tel", ac: "tel", ph: "250 555 0142", req: true }
      ]
    },
    defence: {
      title: "Your index is ready. Who should we contact?",
      hint: "View your readiness index, nine-area breakdown and #1 constraint here, and request a project conversation. No dossier is automatically emailed.",
      fields: [
        { k: "name", label: "Your name", type: "text", ac: "name", ph: "Alex Mercier", req: true },
        { k: "company", label: "Company / organisation", type: "text", ac: "organization", ph: "Northline Systems", req: true },
        { k: "project", label: "Project name", type: "text", ac: "off", ph: "Project Kestrel", req: true },
        { k: "email", label: "Work email", type: "email", ac: "email", ph: "a.mercier@company.com", req: true },
        { k: "phone", label: "Direct line", type: "tel", ac: "tel", ph: "+1 250 555 0142", req: true }
      ]
    }
  };

  const renderContact = () => {
    S.stage = "email";
    const cfg = CONTACT[MODE];
    const recap = profileLabels();
    body.innerHTML = `
      <div class="q-step q-from-r">
        <span class="q-label">${IS_DEF ? "Debrief · index ready" : "Last step"}</span>
        <h2 class="q-title" tabindex="-1">${esc(cfg.title)}</h2>
        <p class="q-hint">${esc(cfg.hint)}</p>
        ${recap.length ? `<div class="q-recap" aria-label="Your quick details">${recap.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
        <form class="q-contact ${IS_DEF ? "q-contact-def" : ""}" id="q-contact" novalidate>
          ${IS_DEF ? '<p class="q-gate"><i aria-hidden="true"></i>Index ready · 9-area breakdown · #1 constraint</p>' : '<p class="q-gate"><i aria-hidden="true"></i>Score calculated · 10-system ranking · #1 fix ready</p>'}
          ${cfg.fields.map((f) => `
            <label class="qf${IS_DEF && f.k === "phone" ? " full" : ""}">
              <span>${esc(f.label)} <em>*</em></span>
              <input name="${f.k}" type="${f.type}" autocomplete="${f.ac}" placeholder="${esc(f.ph)}" value="${esc((S.contact && S.contact[f.k]) || (f.k === "name" && S.person ? S.person.name : "") || "")}">
            </label>`).join("")}
          <button class="btn btn-primary q-submit" type="submit" style="width:100%">${IS_DEF ? "Unlock the readiness index" : "Show my score"}</button>
          <p class="q-note" style="text-align:center">${IS_DEF ? "After you see your index, the engineering lead calls once, within one business day. No newsletters. Your details stay with Kelo." : "After you see your score, we'll call once, within one business day, to walk your #1 fix. No newsletters. Your details stay with Kelo."}</p>
        </form>
        <div class="q-nav"><span class="q-note">${IS_DEF ? "Answers saved · index ready" : "Answers saved · score ready"}</span></div>
      </div>`;

    const form = body.querySelector("#q-contact");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {};
      let ok = true;
      cfg.fields.forEach((f) => {
        const input = form.querySelector(`[name="${f.k}"]`);
        const val = (input.value || "").trim();
        const bad = !val || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) || (f.type === "tel" && val.replace(/\D/g, "").length < 7);
        input.classList.toggle("bad", bad);
        const lab = input.closest(".qf");
        if (lab) lab.classList.toggle("valid", !bad);
        if (bad) { ok = false; lab?.classList.add("shake"); setTimeout(() => lab?.classList.remove("shake"), 380); }
        data[f.k] = val;
      });
      if (!ok) {
        form.querySelector("input.bad")?.focus();
        return;
      }
      S.contact = data;
      S.email = data.email || "";
      track("quiz_contact", { mode: MODE, hasPhone: !!data.phone, hasCompany: !!data.company, hasProject: !!data.project });
      persist(true);
      const btn = form.querySelector(".q-submit");
      if (btn && !reduced.matches) {
        btn.disabled = true;
        btn.classList.add("loading");
        btn.textContent = IS_DEF ? "Scoring your scan…" : "Calculating your score…";
        setTimeout(() => finish(), 650);
      } else finish();
    });

    form.querySelectorAll("input").forEach((i) => {
      const sync = () => {
        const f = cfg.fields.find((x) => x.k === i.name);
        if (!f) return;
        const val = i.value.trim();
        const ok = !!val && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) && (f.type !== "tel" || val.replace(/\D/g, "").length >= 7);
        i.closest(".qf")?.classList.toggle("valid", ok);
        if (ok) i.classList.remove("bad");
      };
      i.addEventListener("input", () => { i.classList.remove("bad"); sync(); });
      sync();
    });
    body.querySelector("input")?.focus({ preventScroll: true });
    setProgress();
  };

  /* ---------------- solutions shown with the result ---------------- */
  const SOL = {
    business: {
      leads:       { t: "AI Front Desk", d: "Answers every call, qualifies and books.", v: "call" },
      response:    { t: "Instant answer", d: "Picks up in under two seconds, 24/7.", v: "call" },
      followup:    { t: "Kelo CRM", d: "Follow-up runs until they book or opt out.", v: "pipe" },
      quoting:     { t: "AI Estimating", d: "Quote before you leave the site.", v: "doc" },
      scheduling:  { t: "Kelo OS dispatch", d: "One board for crews, jobs and exceptions.", v: "chart" },
      admin:       { t: "Integration layer", d: "Systems write to each other, not to you.", v: "pipe" },
      systems:     { t: "Kelo OS dashboard", d: "Revenue, jobs and quotes in one view.", v: "chart" },
      retention:   { t: "Review engine", d: "Reviews and reactivation, scheduled.", v: "chat" },
      cash:        { t: "Invoicing automation", d: "Invoice on completion, chase unpaid.", v: "doc" },
      cyber:       { t: "Managed security", d: "Monitoring, backups and a named responder.", v: "shield" },
      hiring:      { t: "Hiring pipeline", d: "One scorecard, every candidate.", v: "pipe" },
      visibility:  { t: "Search & AI visibility", d: "Found in search and cited in AI answers.", v: "chart" }
    },
    defence: {
      sensing:     { t: "Sensor fusion", d: "EO/IR, lidar and RF into one track.", v: "map" },
      autonomy:    { t: "Autonomy stack", d: "Waypointing, supervisory control, safe fallback.", v: "map" },
      airgap:      { t: "Air-gapped AI", d: "Inference on your hardware, offline updates.", v: "shield" },
      comms:       { t: "X Talk secure network", d: "Degraded mode, mesh routing, shared picture.", v: "chat" },
      reporting:   { t: "Field reporting", d: "Structured, offline-capable, syncs to records.", v: "doc" },
      integration: { t: "Systems integration", d: "Dispatch, records and sensors connected.", v: "pipe" },
      security:    { t: "Security & evidence", d: "Access logs and controls mapped to proof.", v: "shield" },
      sustainment: { t: "Handover & sustainment", d: "Source, runbooks, named maintenance team.", v: "doc" },
      feasibility: { t: "Feasibility gate", d: "Prove the riskiest assumption first.", v: "chart" }
    }
  };

  const COMPANIONS = {
    business: ["systems", "followup", "cyber", "quoting"],
    defence: ["airgap", "comms", "integration", "reporting"]
  };

  const vis = (kind) => {
    if (kind === "call") return `<span class="sol-av">MT</span><span class="sol-wave"><i></i><i></i><i></i><i></i><i></i></span>`;
    if (kind === "pipe") return `<span class="sol-pipe"><i style="width:82%"></i><i style="width:58%"></i><i style="width:36%"></i></span>`;
    if (kind === "chart") return `<span class="sol-chart"><i style="height:38%"></i><i style="height:62%"></i><i style="height:48%"></i><i style="height:84%"></i><i style="height:70%"></i><i style="height:96%"></i></span>`;
    if (kind === "chat") return `<span class="sol-chat"><i></i><i class="r"></i><i></i></span>`;
    if (kind === "doc") return `<span class="sol-doc"><i></i><i></i><i class="s"></i><i></i></span>`;
    if (kind === "map") return `<span class="sol-map"><svg viewBox="0 0 80 44" aria-hidden="true"><path d="M4 38 L22 26 L38 30 L56 14 L76 8" fill="none" stroke="#ff5e6c" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="22" cy="26" r="2.4" fill="#ff5e6c"/><circle cx="56" cy="14" r="2.4" fill="#ff5e6c"/></svg></span>`;
    return `<span class="sol-shield"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ff5e6c" stroke-width="1.4"><path d="M12 3 19 6v6c0 4-3 7-7 8-4-1-7-4-7-8V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>`;
  };

  const SOL_IMG = {
    business: {
      leads: "product-front-desk.svg", response: "product-front-desk.svg",
      followup: "product-crm.svg", quoting: "product-estimating.svg",
      scheduling: "product-os.svg", admin: "product-crm.svg",
      systems: "product-os.svg", retention: "product-crm.svg",
      cash: "product-estimating.svg", cyber: "product-security.svg",
      hiring: "product-crm.svg", visibility: "product-os.svg"
    },
    defence: {
      sensing: "defence-command.svg", autonomy: "defence-command.svg",
      airgap: "cap-airgap.svg", comms: "product-xtalk.svg",
      reporting: "defence-field.svg", integration: "defence-command.svg",
      security: "defence-guard.svg", sustainment: "defence-field.svg",
      feasibility: "mission-ai.svg"
    }
  };

  const solutionsFor = (top) => {
    const set = SOL[MODE] || SOL.business;
    const imgs = SOL_IMG[MODE] || {};
    const keys = [top].concat(COMPANIONS[MODE] || []).filter((k, i, a) => a.indexOf(k) === i);
    return keys.slice(0, 4).map((k) => set[k] ? Object.assign({ img: imgs[k] || "product-os.svg" }, set[k]) : null).filter(Boolean);
  };

  const compute = () => window.keloComputeScorecard({ questions: Q, answers: S.answers, areas: AREAS, results: RESULTS, mode: MODE, fill });

  /* ---------------- confirmed enquiry delivery ---------------- */
  const leadPost = (body) => window.keloSubmitEnquiry(body);
  const pendingLeads = new Set();
  const leadBase = (event) => ({
    source: "kelo-business-systems-scorecard", event, lead_uid: S.id, submitted_at: new Date().toISOString(),
    industry: {
      slug: MODE === "defence" ? "defence" : (S.person.industryKey || "other"),
      picked: MODE === "defence" ? "Defence project (kelo-ai.com quiz)" : (S.person.industry || "Business (kelo-ai.com quiz)")
    },
    person: S.person || {},
    utm: window.keloUtm || {}, page: location.href
  });
  const sendPartialLead = () => {
    if (!S.email) return Promise.reject(new Error('Please enter an email address.'));
    const at = S.stage === "profile" ? `profile ${S.profileStep + 1}` : `question ${S.step + 1}`;
    const profileSummary = PROFILE.map((item) => {
      const v = S.profile[item.k];
      if (v === undefined) return null;
      const opt = item.a.find((o) => o[1] === v);
      return opt ? opt[0] : null;
    }).filter(Boolean).join(" · ");
    return leadPost(Object.assign(leadBase("partial"), {
      lead: { email: S.email },
      profile: S.profile,
      summary: `PARTIAL | ${S.email} | ${MODE} site quiz | left at ${at}${profileSummary ? " | " + profileSummary : ""}`
    }));
  };
  const sendLead = (score, top, areas, declaredLabel) => {
    if (!S.email || S.leadSent || pendingLeads.has(S.id)) return;
    const ownerId = S.id;
    const c = S.contact || {};
    const band = IS_DEF
      ? (score >= 75 ? "Mission ready" : score >= 50 ? "Field ready" : score >= 30 ? "Fragile" : "Critical")
      : (score >= 75 ? "Strong" : score >= 50 ? "Workable" : score >= 30 ? "Leaking" : "At risk");
    const r = RESULTS[top] || {};
    const answers = Q.map((item, i) => S.answers[i] === undefined ? null : { id: item.id || "q" + (i + 1), position: i + 1, question: fill(item.q), answer: fill(item.a[S.answers[i]][0]) }).filter(Boolean);
    const profileData = {};
    PROFILE.forEach((item) => {
      const v = S.profile[item.k];
      if (v === undefined) return;
      const opt = item.a.find((o) => o[1] === v);
      profileData[item.k] = { value: v, label: opt ? opt[0] : v };
    });
    const profileSummary = PROFILE.map((item) => profileData[item.k] && profileData[item.k].label).filter(Boolean).join(" · ");
    if (!IS_DEF) profileData.quiz_path = { value: businessRoute.key, version: 1, question_order: Q.map(item => item.id) };
    const scores = {}; areas.forEach((a) => { scores[a.key] = a.pct; });
    const body = Object.assign(leadBase("complete"), {
      lead: { first_name: c.name || (S.person && S.person.name) || "", email: c.email || S.email, phone: c.phone || "", company: c.company || c.website || (S.person && S.person.business) || "",
              message: [c.website ? "Website: " + c.website : "", c.project ? "Project: " + c.project : ""].filter(Boolean).join(" · ") },
      problem: declaredLabel || "", overall: score, band, fix_first: r.title || "", scores, answers,
      profile: profileData, profile_answers: profileData,
      summary: `NEW | ${c.name || (S.person && S.person.name) || ""} ${c.phone || ""} | ${c.company || c.website || (S.person && S.person.business) || ""} | ${MODE} site quiz${profileSummary ? " | " + profileSummary : ""} | Score ${score} ${band} | Fix first: ${r.title || ""}`
    });
    const notify = (receipt, error) => {
      if (S.id !== ownerId) return;
      const note = document.querySelector("[data-delivery-status]");
      if (!note) return;
      note.replaceChildren();
      const message = document.createElement("span");
      message.textContent = receipt ? "Your enquiry was received. Reference: " + receipt.id + ". You can download your results below."
        : "Your score is ready, but delivery is unconfirmed. " + (error?.message || 'Please try again or contact us directly.');
      note.append(message);
      if (!receipt) { const retry = document.createElement("button"); retry.type = "button"; retry.textContent = "Retry sending enquiry"; retry.addEventListener("click", () => { retry.disabled = true; deliver(); }); note.append(document.createElement("br"), retry); }
    };
    const deliver = async () => {
      if (pendingLeads.has(ownerId)) return;
      pendingLeads.add(ownerId);
      const note = document.querySelector('[data-delivery-status]');
      if (note) note.textContent = 'Your results are ready. Sending your enquiry...';
      try { const receipt = await leadPost(body); if (S.id === ownerId) { S.leadSent = true; S.deliveryId = receipt.id; persist(); notify(receipt); } }
      catch (error) { notify(null, error); }
      finally { pendingLeads.delete(ownerId); }
    };
    deliver();
  };

  const finish = (resumed = false) => {
    S.stage = "result";
    S.completed = true;
    persist();
    try {
      window.dispatchEvent(new CustomEvent("kelo:quiz-complete", { detail: { mode: MODE, completed: true }, bubbles: true }));
    } catch (e) {}
    const { score, top, areas, declared, declaredLabel, perfect } = compute();
    const strong = areas.filter((a) => a.pct >= 70).length;
    if (!resumed) {
      track("quiz_complete", { score, constraint: top, hadEmail: !!S.email, seconds: Math.round((Date.now() - S.startedAt) / 1000) });
    }

    const fallback = IS_DEF ? RESULTS.feasibility : RESULTS.systems;
    const r = RESULTS[top] || fallback || Object.values(RESULTS)[0];
    const dash = 440 - (440 * score) / 100;
    if (!resumed) {
      buzz(28);
      if (score >= 50) flourish(); else pulseConstraint();
    }
    const band = IS_DEF
      ? score >= 75 ? "Mission ready" : score >= 50 ? "Field ready" : score >= 30 ? "Fragile" : "Critical"
      : score >= 75 ? "Strong" : score >= 50 ? "Workable" : score >= 30 ? "Leaking" : "At risk";
    const bandCls = score >= 75 ? "ok" : score >= 50 ? "warn" : "low";
    const pctClass = (p) => p >= 70 ? "ok" : p >= 40 ? "warn" : "low";
    const readyTitle = IS_DEF ? "No binding constraint in this scan" : "No binding constraint in this scorecard";
    const readyWhy = IS_DEF
      ? "Every area came back strong. That is rare — and worth testing. Name the assumption that would hurt most if it were wrong, and prove it before the schedule hardens."
      : "Every system came back strong. That is rare — and worth testing. Pick the assumption that would hurt most if it were wrong, and prove it before you invest behind it.";
    const readyFixes = IS_DEF ? [
      ["Name the riskiest assumption", "What has to be true for this plan to work?"],
      ["Fund the proof, not the product", "A short gate beats a long rebuild."],
      ["Re-run the scan with delivery", "Different seats see different gaps."]
    ] : [
      ["Name the riskiest assumption", "What has to be true for the next stage to work?"],
      ["Prove it before you scale", "A short test beats a long build."],
      ["Re-run this with your team", "Different seats see different gaps."]
    ];
    const firstName = (((S.contact && S.contact.name) || (S.person && S.person.name) || "") + "").trim().split(/\s+/)[0] || "";
    const resultTitle = perfect ? readyTitle : r.title;
    const resultWhy = perfect ? readyWhy : r.why;
    const resultFixes = perfect ? readyFixes : r.fixes;

    body.innerHTML = `
      <div class="q-step q-result">
        <span class="q-label">${IS_DEF ? "Readiness index" : "Your business score"}</span><p class="enquiry-status" data-delivery-status role="status">${S.leadSent ? "Your enquiry was received." + (S.deliveryId ? " Reference: " + esc(S.deliveryId) : "") : "Your results are saved in this browser. Checking enquiry delivery…"}</p>
        <div class="score-ring">
          <svg viewBox="0 0 160 160" aria-hidden="true">
            <circle class="track" cx="80" cy="80" r="70"></circle>
            <circle class="val" cx="80" cy="80" r="70" style="stroke-dashoffset:${resumed || reduced.matches ? dash : 440}"></circle>
          </svg>
          <div><b data-score="${score}">${resumed || reduced.matches ? score : 0}</b><span>OUT OF 100</span></div>
        </div>
        <p class="q-band ${IS_DEF ? "q-band-" + bandCls : ""}">${band}</p>
        <p class="q-strong">${IS_DEF ? strong + " of " + areas.length + " capability areas strong" : strong + " of " + areas.length + " systems strong"}</p>
        ${declared ? `<p class="q-declared">${
          perfect
            ? "Your declared constraint: <b>" + esc(declaredLabel) + "</b>. Nothing in the scan came back weak — so pressure-test that assumption first."
            : declared === top
              ? "Your declared constraint: <b>" + esc(declaredLabel) + "</b> — " + (IS_DEF ? "the scan confirms it." : "and the rest of your answers confirm it.")
              : "Your declared constraint: <b>" + esc(declaredLabel) + "</b>. " + (IS_DEF ? "The scan points somewhere else: " : "On the rest of your answers, the bigger constraint is: ") + "<b>" + esc((RESULTS[top] || fallback).title) + "</b>."
        }</p>` : ""}

        ${IS_DEF ? `
        <div class="q-matrix">
          ${areas.map((a, ai) => `
            <div class="q-mcell ${pctClass(a.pct)}">
              <span class="q-mlabel">${a.label}</span>
              <b>${a.pct}</b>
              <span class="q-mbar"><i style="width:${a.pct}%;--i:${ai}"></i></span>
            </div>`).join("")}
        </div>` : `
        <div class="q-areas">
          ${areas.map((a, ai) => `
            <div class="q-area">
              <span class="l">${a.label}</span>
              <span class="bar"><i style="width:${a.pct}%;--i:${ai}"></i></span>
              <span class="n">${a.pct}</span>
            </div>`).join("")}
        </div>`}

        <p class="q-verdict">${perfect ? "Result" : "Your #1 constraint"}: <em>${esc(resultTitle)}</em></p>
        <p class="q-explain">${esc(resultWhy)}</p>
        <div class="q-fixes">
          ${resultFixes.map((f, i) => `<div class="q-fix"><span class="n">0${i + 1}</span><div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div></div>`).join("")}
        </div>
        <div class="q-solutions">
          <p class="q-sol-title">${perfect ? "Where we'd start anyway" : IS_DEF ? "What we'd build first" : "What we'd install for this"}</p>
          <div class="sol-grid">
            ${solutionsFor(top).map((x) => `
              <div class="sol sol-photo">
                <div class="sol-img"><img src="/assets/img/${x.img}" alt="${esc(x.t)} — Kelo interface" width="1600" height="1000" loading="lazy"></div>
                <b>${esc(x.t)}</b>
                <span>${esc(x.d)}</span>
              </div>`).join("")}
          </div>
        </div>
        <div class="q-next ${IS_DEF ? "q-next-def" : ""}">
          <p class="q-next-title">${firstName ? "Thanks, " + esc(firstName) + " — " : ""}what happens next</p>
          <div class="q-next-steps">
            ${IS_DEF ? `
            <div><span>1</span><p><b>Your index is yours</b>Keep this page open — it's scored only from your answers.</p></div>
            <div><span>2</span><p><b>We call once</b>Within one business day, from the engineering lead, about the feasibility gate.</p></div>
            <div><span>3</span><p><b>You get a brief</b>What's feasible, what it costs to prove it — or an honest no.</p></div>` : `
            <div><span>1</span><p><b>Your score is yours</b>Keep this page open — it's scored only from your answers.</p></div>
            <div><span>2</span><p><b>We call once</b>Within one business day, about the fix you named. No list, no reselling.</p></div>
            <div><span>3</span><p><b>15-minute walkthrough</b>We agree the first fix together — or tell you we're not the right team.</p></div>`}
          </div>
        </div>
        <div class="q-cta">
          <button type="button" class="btn btn-ghost" data-download-score>Download my results</button>
          ${IS_DEF
            ? `<a class="btn btn-primary" href="/contact/?interest=defence">Request a capability brief</a><a class="btn btn-ghost" href="tel:+17787609650">Call 778-760-9650</a>`
            : `<a class="btn btn-primary" href="/contact">Book a free 30-minute session</a><a class="btn btn-ghost" href="tel:+17787609650">Call 778-760-9650</a>${document.getElementById("solutions") ? `<button type="button" class="btn btn-ghost" data-see-solutions>See all six systems</button>` : ""}`}
        </div>
        <p class="q-fine">Illustrative of your answers. Results depend on implementation.</p>
        <div class="q-nav" style="justify-content:center">
          <button class="back" data-restart>${IS_DEF ? "Run the scan again" : "Retake the scorecard"}</button>
        </div>
      </div>`;

    if (!S.leadSent) sendLead(score, top, areas, declaredLabel);
    body.querySelector('[data-download-score]')?.addEventListener('click', () => {
      const lines = ['Kelo AI - ' + (IS_DEF ? 'Readiness index' : 'Business scorecard'), new Date().toISOString(),
        'Industry: ' + industryLabel(), 'Score: ' + score + '/100 (' + band + ')', '', resultTitle, resultWhy, '',
        'Area scores:', ...areas.map(a => a.label + ': ' + a.pct + '/100'), '', 'Suggested next steps:',
        ...resultFixes.map((fix, i) => (i + 1) + '. ' + fix[0] + ' - ' + fix[1]), '',
        'Based on your answers. This is guidance, not a business audit. Enquiry delivery and appointment booking are separate.'];
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'kelo-' + MODE + '-scorecard.txt';
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    if (!resumed && !reduced.matches) {
      const val = body.querySelector(".score-ring .val");
      const numEl = body.querySelector("[data-score]");
      requestAnimationFrame(() => requestAnimationFrame(() => { if (val) val.style.strokeDashoffset = dash; }));
      if (numEl) {
        const t0 = performance.now(), dur = 950;
        const tickUp = (now) => {
          const k = Math.min(1, (now - t0) / dur);
          numEl.textContent = Math.round(score * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tickUp);
        };
        requestAnimationFrame(tickUp);
      }
    }

    body.querySelector("[data-restart]").addEventListener("click", () => {
      S = fresh();
      applyBusinessRoute();
      track("quiz_restart");
      persist();
      buildSteps();
      renderIntro();
    });
    body.querySelector("[data-see-solutions]")?.addEventListener("click", () => {
      exitFullscreen();
      const go = () => {
        const target = document.getElementById("solutions");
        if (!target) return;
        const header = document.getElementById("site-header");
        const offset = (header ? header.offsetHeight : 0) + 18;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        try { history.replaceState(null, "", "#solutions"); } catch (e) {}
        window.scrollTo({ top, behavior: reduced.matches ? "auto" : "smooth" });
      };
      setTimeout(go, 420);
    });
    setProgress();
    if (!resumed) showResultFx(score, band);
  };

  /* ---------------- exit intent ---------------- */
  const modal = document.getElementById("q-exit");
  let lastFocus = null;

  const openExit = (manual = false) => {
    if (!modal || S.completed || S.stage === "intro" || (S.exitShown && !manual)) return;
    S.exitShown = true;
    persist();
    lastFocus = document.activeElement;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    track("quiz_exit_intent", { step: S.step, stage: S.stage });
    const btn = modal.querySelector("[data-exit-continue]");
    if (btn) btn.focus({ preventScroll: true });
  };

  const closeExit = () => {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  if (modal) {
    modal.querySelector("[data-exit-continue]")?.addEventListener("click", () => {
      track("quiz_exit_continue");
      closeExit();
    });
    modal.querySelector("[data-exit-close]")?.addEventListener("click", () => {
      track("quiz_exit_dismiss");
      closeExit();
    });
    modal.querySelector("[data-exit-save]")?.addEventListener("click", () => {
      const input = modal.querySelector("#exit-mail");
      const val = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { input.focus(); return; }
      S.email = val; persist(true);
      const actions = modal.querySelector(".q-modal-actions");
      let note = modal.querySelector(".enquiry-status");
      if (!note) { note = document.createElement("p"); note.className = "enquiry-status"; note.setAttribute("role", "status"); actions.after(note); }
      const save = modal.querySelector("[data-exit-save]"); save.disabled = true;
      note.textContent = "Your progress is saved in this browser. Sending your enquiry…";
      sendPartialLead().then(receipt => { note.textContent = "Your enquiry was received. Reference: " + receipt.id + ". Return in this browser to finish your scorecard."; })
        .catch(error => { note.textContent = "Saved in this browser. Enquiry delivery is unconfirmed: " + error.message; })
        .finally(() => { save.disabled = false; });
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeExit(); });
    modal.addEventListener("click", (e) => { if (e.target === modal) closeExit(); });

    document.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget && e.clientY <= 8) openExit();
    });
  }

  saveBtn?.addEventListener("click", () => openExit(true));
  backBtn?.addEventListener("click", () => {
    lastKeyboard = true;
    if (S.stage === "question" && S.step > 0) { S.step--; navDir = -1; persist(); renderQuestion(); }
    else if (S.stage === "profile") {
      navDir = -1;
      if (S.profileStep > 0) { S.profileStep--; persist(); renderProfile(); }
      else { S.step = Q.length - 1; S.stage = "question"; persist(); renderQuestion(); }
    }
    else if (S.stage === "email") {
      navDir = -1;
      if (PROFILE.length) { S.stage = "profile"; S.profileStep = PROFILE.length - 1; persist(); renderProfile(); }
      else { S.step = Q.length - 1; persist(); renderQuestion(); }
    }
    else if (S.stage === "result") renderIntro();
  });

  /* ---------------- keyboard ---------------- */
  document.addEventListener("keydown", (e) => {
    const activeStage = S.stage === "question" || S.stage === "profile";
    if (stageLocked || !activeStage || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector("#q-exit.open")) return;
    const tag = (e.target && e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    lastKeyboard = true;
    const num = { "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "8": 7 }[e.key];
    if (num !== undefined) {
      e.preventDefault();
      body.querySelector(S.stage === "profile" ? `[data-profile="${num}"]` : `[data-opt="${num}"]`)?.click();
    } else if (e.key === "ArrowLeft") {
      if (S.stage === "profile") {
        e.preventDefault();
        navDir = -1;
        if (S.profileStep > 0) { S.profileStep--; persist(); renderProfile(); }
        else { S.step = Q.length - 1; S.stage = "question"; persist(); renderQuestion(); }
      } else if (S.step > 0) {
        e.preventDefault();
        S.step--;
        navDir = -1;
        persist();
        renderQuestion();
      }
    }
  });

  /* ---------------- boot ---------------- */
  // Ad links do not choose an answer: visitors select their own starting point.
  const resumeFs = (S.stage === "who") || (S.stage === "question" && S.step > 0) || S.stage === "profile" || S.stage === "email" || (S.stage === "result" && S.completed);
  if (resumeFs) enterFullscreen(true);
  if (root.dataset.autostart === "true" && S.stage === "intro" && !S.completed) {
    S.stage = "question";
    S.step = 0;
    track("quiz_start", { embedded: true });
    persist();
  }
  if (!IS_DEF && S.stage === "who" && S.person && S.person.industryKey) renderWho();
  else if (S.stage === "question" && S.step < Q.length) renderQuestion();
  else if (S.stage === "profile" && S.profileStep < PROFILE.length) renderProfile();
  else if (S.stage === "email") renderContact();
  else if (S.stage === "result" && S.completed) finish(true);
  else renderIntro();

  track("quiz_view", { resumed: S.stage !== "intro" });
})();
