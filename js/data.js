/* ============================================================
   Content. Case studies (the overlay) and the build log (every
   public repository on github.com/dkadchha2845). Copy and numbers
   come from the projects' own pages and READMEs; nothing here is
   invented. Edit content here, not in main.js.
   ============================================================ */
export const GH = "https://github.com/dkadchha2845";

export const PROJECTS = {
  "traffic-ai": {
    title: "Traffic AI", kind: "Neural traffic command", eyebrow: "Selected work / 01", badge: null,
    image: "images/work/traffic-ai-wide.jpg?v=6",
    lead: "An AI-powered traffic platform that predicts, monitors and optimizes urban mobility in real time. <span class='serif'>Built for Bengaluru, designed for the future.</span>",
    stats: [["3.2M+", "Vehicles tracked"], ["−24%", "Avg wait time"], ["132", "Interventions"], ["98.6%", "System uptime"]],
    caps: [
      ["Neural Traffic Command", "Real-time traffic control with AI-driven automation across the grid."],
      ["Live Network Intelligence", "City-wide monitoring with interactive, map-based visualization."],
      ["Predictive Analytics", "Forecast congestion and optimize traffic flow before it builds."],
      ["Emergency Response", "AI-routed emergency corridors for measurably faster response."],
    ],
    tags: ["AI", "Dashboard", "Data viz", "Product design"],
    links: [["Live site", "https://traffic-ai-two.vercel.app"], ["GitHub", `${GH}/Traffic.AI`]],
  },
  "meteor-madness": {
    title: "Meteor Madness", kind: "Asteroid impact simulator", eyebrow: "NASA Space Apps 2025", badge: "Global Nominee",
    image: "images/work/meteor-madness-wide.jpg?v=6",
    lead: "A NASA-powered asteroid impact simulator built for the Space Apps Challenge 2025 — real-time NEO tracking and impact prediction from <span class='serif'>real NASA data.</span>",
    stats: [["2025", "Space Apps"], ["Global", "Nominee"], ["Real", "NASA data"], ["3D", "Orbital sim"]],
    caps: [
      ["Impact Simulator", "Configure asteroid size, velocity, angle and composition to model outcomes."],
      ["NEO Gallery", "Browse real near-Earth objects with live orbital and approach data."],
      ["Historical Impacts", "Chicxulub, Tunguska and more — with their real, modelled consequences."],
      ["NASA Data Integration", "A real-time NEO feed powering the impact prediction system."],
    ],
    tags: ["Data viz", "Simulation", "WebGL", "Research"],
    links: [["GitHub", `${GH}/Meteor-Madness-NASA-Space-Apps-2025-NULL-and-Void`]],
  },
  "blends-website": {
    title: "Blends", kind: "Website — campus event ecosystem", eyebrow: "Selected work / 03", badge: null,
    image: "images/work/blends-website-wide.jpg?v=6",
    lead: "A comprehensive college event platform that connects students with exclusive experiences, clubs and communities — <span class='serif'>all in one place.</span>",
    stats: [["20+", "Colleges"], ["50+", "Partners"], ["10k+", "Students"], ["Web · App", "Ecosystem"]],
    caps: [
      ["Event Discovery", "Find events tailored to your interests, across music, tech and culture."],
      ["Club Connections", "Connect with clubs and campus communities in one social layer."],
      ["Easy Bookings", "Get tickets and passes in a few taps, with digital wallet passes."],
      ["Real-time Updates", "Stay informed with instant notifications for everything you follow."],
    ],
    tags: ["Product design", "Web", "Design system", "UX"],
    links: [],
  },
  "blends-app": {
    title: "Blends App", kind: "Prototype — the ultimate campus experience", eyebrow: "Selected work / 04", badge: null,
    image: "images/work/blends-app-wide.jpg?v=6",
    lead: "A unified app for students to discover events, join clubs, access perks and manage digital passes — <span class='serif'>prototyped screen by screen.</span>",
    stats: [["Discover", "Events"], ["Join", "Clubs"], ["Access", "Perks"], ["Manage", "Passes"]],
    caps: [
      ["Explore", "Find your next experience by category, tag or venue in seconds."],
      ["Trending Now", "See what's happening around you in real time, near your campus."],
      ["My Tickets", "Digital festival passes and event tickets, together in one wallet."],
      ["Discover Clubs", "Join campus life across communities so you never miss out."],
    ],
    tags: ["Mobile", "Prototype", "iOS", "UX"],
    links: [],
  },
};
export const PROJECT_ORDER = ["traffic-ai", "meteor-madness", "blends-website", "blends-app"];

/* The build log, in order of weight. */
export const BUILDS = [
  {
    name: "AegisAI", repo: "AegisAI", year: 2026, kicker: "Agentic AI · Public safety",
    desc: "A digital investigator, not a scam classifier. Give it an SMS, a URL, an APK, audio or a live call, and a graph of specialised agents investigates it, correlates it against a fraud-intelligence graph and explains the risk, with a source for every claim.",
    facts: [["Loop", "Investigate → correlate → score → explain"], ["Agents", "LangGraph + a NetworkX intel graph"], ["Tests", "84 passing, audited in the open"]],
    tags: ["Python", "LangGraph", "FastAPI", "Next.js"], live: "https://aegis-ai-weld-nine.vercel.app",
  },
  {
    name: "FinWise", repo: "FinWise", year: 2026, kicker: "LLM · Explainable fintech",
    desc: "Upload a bank statement, get plain-English answers about your money. The LLM explains but never calculates: analytics compute every number, and a verifier checks each amount before you see it.",
    facts: [["Categoriser", "97.2% accuracy, 49% fewer tokens"], ["Q&A", "Accuracy 25% → 90% with typed tools"], ["Anomalies", "15 of 15 planted anomalies found"]],
    tags: ["FastAPI", "React", "TypeScript", "LLM", "Tool calling"],
  },
  {
    name: "Traffic.AI", repo: "Traffic.AI", year: 2026, kicker: "Multi-agent AI · Smart city",
    desc: "A traffic command center for Bengaluru: live WebSocket telemetry across 9+ junctions, emergency green-wave corridors for ambulances, and a RAG assistant over the city's traffic history.",
    facts: [["Vision", "YOLOv8 vehicle and queue detection"], ["Forecast", "30-minute congestion projections"], ["Assistant", "RAG over traffic history"]],
    tags: ["React", "FastAPI", "Supabase", "YOLOv8"], live: "https://traffic-ai-two.vercel.app", caseId: "traffic-ai",
  },
  {
    name: "Meteor Madness", repo: "Meteor-Madness-NASA-Space-Apps-2025-NULL-and-Void", year: 2025, kicker: "NASA Space Apps · Global Nominee",
    desc: "The asteroid impact simulator built with team NULL and Void for the NASA Space Apps Challenge 2025, on real near-Earth-object data.",
    facts: [["Result", "Global Nominee, Space Apps 2025"], ["Data", "NASA NEO feed"], ["Model", "Size, velocity, angle, composition"]],
    tags: ["TypeScript", "WebGL", "NASA data"], caseId: "meteor-madness",
  },
  {
    name: "Support agent for @SpotifyCares", repo: "hiver-support-agent", year: 2026, kicker: "LLM agent · Evaluation",
    desc: "Classifies an incoming support tweet, drafts a reply grounded in how Spotify actually handled similar messages, and decides whether to auto-send or escalate. Most of the repo is the harder part: an honest evaluation that argues against its own headline number. Runs entirely on free local open-weights models.",
    facts: [["Escalation", "86.7% recall"], ["Unsafe auto", "6.5% (gates deployment)"], ["Models", "qwen2.5 7B + llama3.1 8B, via Ollama"]],
    tags: ["Python", "Ollama", "LLM-as-judge", "Evaluation"],
  },
  {
    name: "Composio app research", repo: "composio-app-research", year: 2026, kicker: "Research agent · Verification",
    desc: "An agent that researches whether an app can become a Composio toolkit, run across 100 apps, with verification loops that check its own output against vendor docs.",
    facts: [["Verdict", "67 of 100 buildable today"], ["Accuracy", "96% held-out vs 88% model-only"], ["MCP", "57 apps already ship a server"]],
    tags: ["Python", "Agents", "MCP", "Data"], live: "https://dkadchha2845.github.io/composio-app-research/",
  },
  {
    name: "StatusPulse", repo: "statuspulse", year: 2026, kicker: "MERN · Uptime monitoring",
    desc: "Uptime and API health monitoring for small teams, students and freelancers: scheduled checks, uptime and response time, outages confirmed before they are raised, and a history of every incident.",
    facts: [["Checks", "GET or HEAD, every 1–60 min"], ["Auth", "httpOnly cookie sessions"], ["CI", "GitHub Actions"]],
    tags: ["MongoDB", "Express", "React", "Node.js", "Tailwind"],
  },
  {
    name: "ReachInbox outreach system", repo: "outbox-assignment", year: 2026, kicker: "Full-stack · Email infrastructure",
    desc: "Schedules, rate-limits and sends outreach emails reliably: Postgres is the source of truth, BullMQ wakes workers on time, and missed sends are re-queued on restart.",
    facts: [["Limits", "Atomic Redis Lua rate limiter"], ["Security", "OAuth PKCE, AES-256-GCM at rest"], ["Search", "Elasticsearch full text"]],
    tags: ["TypeScript", "BullMQ", "PostgreSQL", "Redis", "Elasticsearch"], live: "https://reachinbox-one-zeta.vercel.app",
  },
  {
    name: "MedHire", repo: "medhire-portfolio", year: 2026, kicker: "Client website · Next.js + 3D",
    desc: "The corporate site for MedHire, a Bengaluru maker and supplier of ICU beds, hospital furniture and medical equipment, with a 3D bed built in React Three Fiber.",
    facts: [["Stack", "Next.js App Router, Tailwind v4"], ["Motion", "GSAP, Lenis, R3F"], ["Hosting", "Static export on Vercel"]],
    tags: ["Next.js", "TypeScript", "GSAP", "Three.js"], live: "https://medhire-portfolio.vercel.app",
  },
  {
    name: "Mindteck Workspace Central", repo: "mindteck_workspace_central", year: 2026, kicker: "Internal launchpad · Design build",
    desc: "A unified, animated launchpad for every internal Mindteck application: sign in once, then open any app from a single workspace.",
    facts: [["Background", "Custom GLSL aurora (Three.js)"], ["Motion", "GSAP intro, reveals, FLIP modal"], ["Scroll", "Lenis"]],
    tags: ["React", "TypeScript", "Three.js", "GSAP"],
  },
  {
    name: "This portfolio", repo: "dkadchha2845", year: 2026, kicker: "Static site · WebGL · Generated README",
    desc: "The site you are on, plus my GitHub profile README, which is generated as animated SVG panels with live stats from a Vercel function.",
    facts: [["Site", "HTML, CSS, JS · GSAP, Lenis, WebGL"], ["Islands", "React + TypeScript + Tailwind"], ["Profile", "Python-built SVG panels"]],
    tags: ["JavaScript", "GSAP", "WebGL", "React"], live: "https://www.dhrumilkadchha.in",
  },
  {
    name: "Photography Portfolio", repo: "Photography-Portfolio", year: 2024, kicker: "Early web build",
    desc: "An early photography portfolio site, structured, styled and made interactive in HTML, CSS and JavaScript.",
    facts: [["Stack", "HTML, CSS, JavaScript"]],
    tags: ["HTML", "CSS", "JavaScript"],
  },
  {
    name: "Chapter Threads", repo: "Chapter-Threads-Web", year: 2024, kicker: "Early web build · E-books",
    desc: "A fully responsive e-book website, built with HTML, CSS and JavaScript.",
    facts: [["Stack", "HTML, CSS, JavaScript, PHP"]],
    tags: ["HTML", "CSS", "JavaScript", "PHP"],
  },
];
