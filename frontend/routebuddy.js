/**
 * routebuddy.js – RouteBuddy floating chatbot for GUARDIAN AI
 * Pure rule-based logic, no external API required.
 */

// ── Knowledge Base ─────────────────────────────────────────────────────────
const RULES = [
  // Greetings
  {
    patterns: [/^(hello|hi|hey|sup|yo|howdy|hiya)[\s!?]*$/i],
    responses: [
      "Hey there! 👋 I'm RouteBuddy, your safety navigation assistant. How can I help?",
      "Hi! I'm RouteBuddy. Ask me anything about routes, risk scores, or how GUARDIAN AI works! 🛡️",
    ],
  },
  // App overview
  {
    patterns: [/what.*guardian ai|what.*this app|what.*app do|about.*app|tell me about/i],
    responses: [
      "🛡️ **GUARDIAN AI** is a real-time safety navigation system. It analyses routes using incident density, time-of-day risk, and historical road data to recommend the **safest path** — not just the fastest.",
    ],
  },
  // Risk score
  {
    patterns: [/how.*risk.*work|how.*score.*calc|what.*risk score|explain.*score|risk.*factor/i],
    responses: [
      "📊 The risk score (0–100%) is a weighted sum:\n\n• **Incident Density** (50%) – active incidents near route\n• **Time of Day** (30%) – spikes at night\n• **Segment Base Risk** (20%) – historical accident data\n\nLower % = safer route! ✅",
    ],
  },
  // Risk levels
  {
    patterns: [/what.*low.*mean|low risk|green.*risk/i],
    responses: ["🟢 **LOW** (0–30%): Route is safe. Low incidents and clean historical data. Great time to go!"],
  },
  {
    patterns: [/what.*medium.*mean|medium risk|yellow.*risk/i],
    responses: ["🟡 **MEDIUM** (30–60%): Some incidents or late-evening timing. Stay alert, prefer daylight travel."],
  },
  {
    patterns: [/what.*high.*mean|high risk|red.*risk/i],
    responses: ["🔴 **HIGH** (60–80%): Elevated activity. Consider delaying your trip or extra precautions."],
  },
  {
    patterns: [/critical risk|very dangerous|80.*100|worst.*risk/i],
    responses: ["🚨 **CRITICAL** (80–100%): Serious danger — max incidents + late-night. Avoid or wait it out."],
  },
  // Safest time
  {
    patterns: [/safest time|best time.*travel|when.*travel.*safe|safe.*time/i],
    responses: [
      "🕐 **Safest windows:**\n\n• 🟢 7 AM – 8 PM (Low)\n• 🟡 5–7 AM or 8–11 PM (Medium)\n• 🔴 11 PM – 5 AM (High — avoid if possible)",
    ],
  },
  // How to use
  {
    patterns: [/how.*use|how.*find.*route|how.*search|get started|search.*route|step.*by.*step/i],
    responses: [
      "🗺️ **Getting started:**\n\n1. Type your **Origin**\n2. Type your **Destination**\n3. Click **🛡️ Find Safest Route**\n4. Review risk score + route details!\n\nPress **Enter** to search too. 🚀",
    ],
  },
  // ETA
  {
    patterns: [/eta|arrival.*time|when.*arrive|what.*time.*arrive/i],
    responses: ["🕐 **ETA** is shown in the Route Details card — current time + estimated drive duration."],
  },
  // Distance
  {
    patterns: [/distance|how far|how many km|how many miles|length.*route/i],
    responses: ["📏 **Distance** is in the Route Details card after search — total driving distance in km or miles."],
  },
  // Duration
  {
    patterns: [/duration|how long.*take|travel time|drive time|time.*take/i],
    responses: ["⏱ **Duration** is in the Route Details card — Google Maps estimated drive time under normal traffic."],
  },
  // Traffic
  {
    patterns: [/traffic|rush hour|congestion|jam|busy road/i],
    responses: [
      "🚗 **Traffic Tips:**\n\n• Avoid rush hours: **8–10 AM** and **5–7 PM**\n• Lightest traffic: **10 AM – 3 PM** on weekdays\n• Weekends are generally calmer\n\nGUARDIAN AI's duration reflects typical traffic — not real-time.",
    ],
  },
  // Weather
  {
    patterns: [/weather|rain|fog|snow|storm|wet road|slippery/i],
    responses: [
      "🌧️ **Weather Safety:**\n\n• **Rain:** +30% following distance, reduce speed\n• **Fog:** Low beams, drive below limit\n• **Snow/Ice:** Slow acceleration, no sharp turns\n• **Storms:** Delay if possible\n\nGUARDIAN AI doesn't include live weather — stay cautious!",
    ],
  },
  // Night driving
  {
    patterns: [/night.*driv|driv.*night|dark.*road|after.*midnight/i],
    responses: [
      "🌙 **Night Driving:**\n\n• Risk peaks **11 PM – 5 AM**\n• Use full headlights and reduce speed\n• Watch for pedestrians — harder to spot\n• Fatigue is a major factor — take breaks\n• Always pick the lowest-risk route!",
    ],
  },
  // Fatigue
  {
    patterns: [/tired|fatigue|drowsy|sleepy.*driv|driv.*sleepy/i],
    responses: [
      "😴 **Drowsy Driving is Deadly:**\n\n• Pull over and rest if sleepy — no journey is worth your life\n• Break every **2 hours** on long trips\n• Worst window: **2–6 AM**\n• Caffeine is short-term only — sleep is the only real fix 🚫",
    ],
  },
  // Emergency
  {
    patterns: [/emergency|accident.*happen|call.*police|i.*crash|broke down|flat tyre|breakdown/i],
    responses: [
      "🚨 **Emergency Steps:**\n\n1. Pull over — turn on **hazard lights**\n2. Call **emergency services** (911 / 999 / 112)\n3. Stay in vehicle unless fire risk\n4. Set warning triangles if available\n5. Don't block traffic — use the shoulder\n\nStay calm! 🙏",
    ],
  },
  // Incidents
  {
    patterns: [/incident|accident.*area|hazard.*road|report.*incident/i],
    responses: [
      "⚠️ **Incident Density** (50% weight) reflects active accidents / hazards near your route. Fewer incidents → lower score → safer route. ✅",
    ],
  },
  // Segment base risk
  {
    patterns: [/segment.*risk|historical.*risk|base risk|road.*history/i],
    responses: [
      "📂 **Segment Base Risk** (20%) is based on historical accident data per road. Some roads are statistically more dangerous even with no active incidents — GUARDIAN AI factors this in.",
    ],
  },
  // Alternative routes
  {
    patterns: [/alternative.*route|other.*route|different.*path|another.*way|multiple.*route/i],
    responses: [
      "🔀 GUARDIAN AI requests **multiple alternatives** from Google Maps, scores each one, and returns the **lowest-risk route** — not necessarily the fastest.",
    ],
  },
  // Road types
  {
    patterns: [/highway|motorway|freeway|expressway|local road|back road/i],
    responses: [
      "🛣️ **Road Safety by Type:**\n\n• **Highways:** Safer (divided lanes) but high-speed crashes are severe\n• **Local roads:** More pedestrians + intersections\n• **Back roads:** Low traffic but poor lighting & slow emergency response\n\nGUARDIAN AI weighs segment risk for each type.",
    ],
  },
  // Speed
  {
    patterns: [/speed limit|speeding|how fast|overspeed|speed.*safe/i],
    responses: [
      "⚡ **Speed & Safety:**\n\n• Always obey speed limits\n• Reduce 20–30% in rain or fog\n• At 60 km/h pedestrian survival = 90% — at 80 km/h it drops to 20%\n• Staying within limits reduces your personal risk significantly 📉",
    ],
  },
  // Drunk driving
  {
    patterns: [/drunk|alcohol|drink.*driv|driv.*drink|dui|dwi/i],
    responses: [
      "🍺🚫 **Never drink and drive.**\n\n• Alcohol impairs reaction time, vision, and judgment\n• Use a cab, rideshare, or designated driver\n• Your life and others' are not worth the risk. 🙏",
    ],
  },
  // Pedestrian safety
  {
    patterns: [/pedestrian|walking.*safe|safe.*walk|on foot|crosswalk|jaywal/i],
    responses: [
      "🚶 **Pedestrian Safety:**\n\n• Always use crosswalks and obey signals\n• Make eye contact with drivers before crossing\n• No phone while crossing\n• Wear bright/reflective clothing at night\n• As a driver: **always yield to pedestrians** 🛑",
    ],
  },
  // Bike / motorcycle
  {
    patterns: [/bike|bicycle|motorcycle|two.*wheel|cyclist|motorbike|scooter/i],
    responses: [
      "🏍️ **Two-Wheeler Safety:**\n\n• Always wear a **certified helmet** (reduces fatality by 40%)\n• Stay out of truck/bus blind spots\n• Reflective gear + headlights on at all times\n• Avoid riding in heavy rain\n• GUARDIAN AI risk scores still apply to motorbikes!",
    ],
  },
  // Children
  {
    patterns: [/child|kid|baby.*car|car.*seat|travelling.*child/i],
    responses: [
      "👶 **Travelling with Kids:**\n\n• Use an **age-appropriate car seat** always\n• Children under 12 → back seat\n• Never leave children alone in a parked car\n• Use child locks on rear doors\n• Choose **LOW** risk routes when kids are onboard",
    ],
  },
  // Defensive driving
  {
    patterns: [/defensive.*driv|safe.*driv.*habit|good.*driver|how.*driv.*safe/i],
    responses: [
      "🛡️ **Defensive Driving:**\n\n• Keep a **3-second following distance**\n• Check mirrors every **5–8 seconds**\n• Anticipate others' mistakes\n• No distractions — **no phone**\n• Always signal before turns or lane changes",
    ],
  },
  // Phone while driving
  {
    patterns: [/phone.*driv|driv.*phone|text.*driv|distract.*driv|use.*phone.*car/i],
    responses: [
      "📵 **No Phones While Driving!**\n\n• Texting makes you **23x more likely** to crash\n• Even hands-free calls impair reaction time\n• **Set your destination before driving** — use GUARDIAN AI beforehand 🛡️",
    ],
  },
  // Parking
  {
    patterns: [/park|parking.*safe|where.*park|safe.*parking/i],
    responses: [
      "🅿️ **Safe Parking:**\n\n• Park in **well-lit, visible** areas\n• Avoid isolated spots at night\n• Lock your vehicle, keep valuables hidden\n• Check surroundings before getting in/out\n• HIGH risk zones may also mean unsafe parking areas",
    ],
  },
  // Map features
  {
    patterns: [/map.*feature|dark.*map|what.*map.*show|map.*color|map.*style/i],
    responses: [
      "🗺️ **Map Features:**\n\n• Dark-themed map for night readability\n• Route shown as a **purple line**\n• Auto-fits to your full route after search\n• Live clock shown on the map overlay\n• Zoom + fullscreen controls available",
    ],
  },
  // Privacy
  {
    patterns: [/privacy|data.*collect|store.*data|track.*me|my.*data/i],
    responses: [
      "🔒 **Privacy:** GUARDIAN AI is a hackathon project. No personal location data is stored or logged. Route queries go to Google Maps API via FastAPI — that's it.",
    ],
  },
  // Tech stack
  {
    patterns: [/api|backend|server|fastapi|how.*built|tech.*stack|powered by/i],
    responses: [
      "⚙️ **Tech Stack:**\n\n• **Backend:** FastAPI (Python) on port 8000\n• **Routing:** Google Maps Directions API\n• **Risk Engine:** Custom weighted scoring\n• **Frontend:** Vanilla HTML/CSS/JS\n• **Maps:** Google Maps JS API\n• **Chatbot:** RouteBuddy (rule-based) 🤖",
    ],
  },
  // Route not found error
  {
    patterns: [/route.*not.*found|no route|error.*route|can't.*find.*route/i],
    responses: [
      "❌ **Route not found? Try:**\n\n1. Include **city/country** in your place name\n2. Check that Directions + Maps JS + Places APIs are **enabled** in Google Cloud Console\n3. Verify your **API key** is set in `.env`",
    ],
  },
  // Perfect score
  {
    patterns: [/score.*0|0.*risk|perfect.*score|zero.*risk/i],
    responses: ["😮 A 0% risk score = zero incidents, perfect roads, ideal travel time. Very rare — but always the goal! 🟢"],
  },
  // Max score
  {
    patterns: [/score.*100|100.*risk/i],
    responses: ["🚨 100% risk = worst case. Max incidents + late night + dangerous road history. Definitely do not travel!"],
  },
  // Feature requests
  {
    patterns: [/feature.*request|suggest.*feature|improve|feedback|add.*feature/i],
    responses: [
      "💬 **Ideas we'd love to add:**\n\n• 🌦 Live weather integration\n• 🚔 Real-time incident feeds\n• 🚶 Pedestrian/cycling mode\n• 📊 Historical route risk trends\n\nStay tuned! 🛡️",
    ],
  },
  // Compliments
  {
    patterns: [/cool|awesome|great.*app|love.*app|amazing|nice.*app|good.*job/i],
    responses: [
      "Thank you! 😊 The team worked hard on GUARDIAN AI. Stay safe out there! 🛡️",
      "Glad you like it! 🎉 Check your route before every trip!",
    ],
  },
  // Jokes
  {
    patterns: [/joke|funny|laugh|tell.*joke/i],
    responses: [
      "😄 Why don't scientists trust roads?\n\nBecause they always **take a turn** for the worse!\n\n...I'll stick to safety tips. 🛡️",
    ],
  },
  // Goodbye
  {
    patterns: [/bye|goodbye|see ya|later|cya/i],
    responses: [
      "Goodbye! Drive safe and stay protected. 🛡️👋",
      "Take care! GUARDIAN AI has your back on every journey. 🗺️",
    ],
  },
  // Thanks
  {
    patterns: [/thank|thanks|ty|thx|appreciate|cheers/i],
    responses: [
      "You're welcome! Stay safe out there! 🛡️",
      "Happy to help! Check your route before every trip. 🗺️",
    ],
  },
  // Identity
  {
    patterns: [/who.*you|what.*you|your name|are you|you.*bot|you.*human/i],
    responses: [
      "I'm **RouteBuddy** 🤖 — your safety assistant for GUARDIAN AI! I'm rule-based (no external AI), but I know everything about route safety, risk scores, and smart navigation.",
    ],
  },
  // Help menu
  {
    patterns: [/help|what.*ask|what.*know|capabilities|menu|topics/i],
    responses: [
      "🤖 **I can help with:**\n\n• Risk scores & levels (LOW/MEDIUM/HIGH/CRITICAL)\n• Safest travel times & traffic tips\n• How to search a route\n• Weather, night driving & fatigue\n• Emergency situations\n• Pedestrian, bike & child safety\n• Drunk/distracted driving awareness\n• App features & tech stack\n• Defensive driving & speed tips\n\nJust ask! 😊",
    ],
  },
];

const FALLBACK_RESPONSES = [
  "Hmm, I'm not sure about that one. Try asking about **risk scores**, **safe travel times**, or **how to use GUARDIAN AI**! 🤔",
  "I didn't quite catch that. I'm best at answering questions about **route safety**, **risk levels**, and **navigation tips**. 🗺️",
  "I'm still learning! Try asking: *'What does HIGH risk mean?'* or *'When is the safest time to travel?'* 😊",
];

// ── Engine ────────────────────────────────────────────────────────────────
function getBotResponse(input) {
  const text = input.trim();
  for (const rule of RULES) {
    if (rule.patterns.some(p => p.test(text))) {
      return rule.responses[Math.floor(Math.random() * rule.responses.length)];
    }
  }
  return FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
}

// ── Render markdown-lite (bold, bullets, newlines) ────────────────────────
function renderMarkdown(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
    .replace(/• /g, '&bull;&nbsp;');
}

// ── Widget ────────────────────────────────────────────────────────────────
(function initRouteBuddy() {
  // ── Styles ─────────────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    /* FAB Button */
    #rb-fab {
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6c63ff, #a78bfa);
      border: none;
      cursor: pointer;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      box-shadow: 0 4px 24px rgba(108,99,255,0.5);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      animation: rb-pulse 3s ease-in-out infinite;
    }
    #rb-fab:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 32px rgba(108,99,255,0.7);
    }
    @keyframes rb-pulse {
      0%, 100% { box-shadow: 0 4px 24px rgba(108,99,255,0.5); }
      50%       { box-shadow: 0 4px 40px rgba(108,99,255,0.8); }
    }

    /* Notification badge */
    #rb-badge {
      position: absolute;
      top: -2px; right: -2px;
      width: 16px; height: 16px;
      background: #f43f5e;
      border-radius: 50%;
      border: 2px solid #06080f;
      display: none;
    }
    #rb-badge.show { display: block; }

    /* Chat Window */
    #rb-window {
      position: fixed;
      bottom: 6rem;
      right: 2rem;
      width: 440px;
      max-height: 680px;
      background: rgba(10,13,20,0.95);
      backdrop-filter: blur(30px);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 20px;
      z-index: 999;
      display: flex;
      flex-direction: column;
      box-shadow: 0 24px 80px rgba(0,0,0,0.6);
      overflow: hidden;
      transform: translateY(20px) scale(0.95);
      opacity: 0;
      pointer-events: none;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #rb-window.open {
      transform: translateY(0) scale(1);
      opacity: 1;
      pointer-events: all;
    }

    /* Header */
    #rb-header {
      padding: 1rem 1.2rem;
      background: rgba(108,99,255,0.12);
      border-bottom: 1px solid rgba(255,255,255,0.07);
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .rb-avatar {
      width: 36px; height: 36px;
      background: linear-gradient(135deg, #6c63ff, #a78bfa);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .rb-header-info { flex: 1; }
    .rb-name {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 0.9rem;
      font-weight: 700;
      color: #e2e8f0;
    }
    .rb-status {
      font-size: 0.68rem;
      color: #10b981;
      display: flex;
      align-items: center;
      gap: 0.3rem;
    }
    .rb-status-dot {
      width: 5px; height: 5px;
      background: #10b981;
      border-radius: 50%;
      animation: blink 2s infinite;
    }
    #rb-close {
      background: none;
      border: none;
      color: #64748b;
      font-size: 1.1rem;
      cursor: pointer;
      padding: 0.2rem;
      border-radius: 6px;
      transition: color 0.2s, background 0.2s;
    }
    #rb-close:hover { color: #e2e8f0; background: rgba(255,255,255,0.06); }

    /* Messages */
    #rb-messages {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      scrollbar-width: thin;
      scrollbar-color: #6c63ff transparent;
    }

    .rb-msg {
      display: flex;
      gap: 0.5rem;
      animation: rb-msg-in 0.25s ease;
    }
    @keyframes rb-msg-in {
      from { transform: translateY(6px); opacity: 0; }
      to   { transform: translateY(0);   opacity: 1; }
    }
    .rb-msg.user { flex-direction: row-reverse; }

    .rb-bubble {
      max-width: 80%;
      padding: 0.6rem 0.85rem;
      border-radius: 14px;
      font-size: 0.82rem;
      line-height: 1.55;
      color: #e2e8f0;
    }
    .rb-msg.bot .rb-bubble {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.07);
      border-bottom-left-radius: 4px;
    }
    .rb-msg.user .rb-bubble {
      background: linear-gradient(135deg, #6c63ff, #9b59f5);
      border-bottom-right-radius: 4px;
    }
    .rb-msg-avatar {
      width: 26px; height: 26px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .rb-msg.bot .rb-msg-avatar  { background: rgba(108,99,255,0.2); }
    .rb-msg.user .rb-msg-avatar { background: rgba(167,139,250,0.2); }

    /* Typing indicator */
    #rb-typing {
      display: none;
      align-items: center;
      gap: 0.5rem;
      padding: 0 1rem 0.5rem;
    }
    #rb-typing.show { display: flex; }
    .rb-typing-dots {
      display: flex;
      gap: 3px;
    }
    .rb-typing-dots span {
      width: 5px; height: 5px;
      background: #6c63ff;
      border-radius: 50%;
      animation: rb-dot 1.2s ease-in-out infinite;
    }
    .rb-typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .rb-typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes rb-dot {
      0%, 80%, 100% { transform: scale(0.7); opacity: 0.4; }
      40%            { transform: scale(1);   opacity: 1; }
    }
    .rb-typing-label { font-size: 0.7rem; color: #64748b; }

    /* Quick replies */
    #rb-quick {
      padding: 0 0.8rem 0.5rem;
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .rb-quick-btn {
      padding: 0.3rem 0.7rem;
      border-radius: 999px;
      border: 1px solid rgba(108,99,255,0.35);
      background: rgba(108,99,255,0.08);
      color: #a78bfa;
      font-size: 0.72rem;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      transition: all 0.2s;
      white-space: nowrap;
    }
    .rb-quick-btn:hover {
      background: rgba(108,99,255,0.2);
      border-color: rgba(108,99,255,0.6);
    }

    /* Input */
    #rb-input-row {
      padding: 0.75rem;
      border-top: 1px solid rgba(255,255,255,0.07);
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    #rb-input {
      flex: 1;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 10px;
      padding: 0.55rem 0.85rem;
      color: #e2e8f0;
      font-family: 'Inter', sans-serif;
      font-size: 0.82rem;
      outline: none;
      transition: border-color 0.2s;
    }
    #rb-input:focus { border-color: #6c63ff; }
    #rb-input::placeholder { color: #64748b; }
    #rb-send {
      width: 34px; height: 34px;
      border-radius: 10px;
      border: none;
      background: linear-gradient(135deg, #6c63ff, #a78bfa);
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
      transition: transform 0.15s, opacity 0.15s;
      flex-shrink: 0;
    }
    #rb-send:hover { transform: scale(1.08); }
    #rb-send:active { transform: scale(0.96); }

    @media (max-width: 500px) {
      #rb-window { width: calc(100vw - 2rem); max-height: 75vh; right: 1rem; }
      #rb-fab { right: 1rem; bottom: 1rem; }
    }
  `;
  document.head.appendChild(style);

  // ── HTML ────────────────────────────────────────────────────────────────
  document.body.insertAdjacentHTML('beforeend', `
    <!-- RouteBuddy FAB -->
    <button id="rb-fab" title="Chat with RouteBuddy">
      🤖
      <div id="rb-badge"></div>
    </button>

    <!-- Chat Window -->
    <div id="rb-window" role="dialog" aria-label="RouteBuddy chatbot">
      <div id="rb-header">
        <div class="rb-avatar">🤖</div>
        <div class="rb-header-info">
          <div class="rb-name">RouteBuddy</div>
          <div class="rb-status">
            <div class="rb-status-dot"></div>
            Online &bull; Safety Assistant
          </div>
        </div>
        <button id="rb-close" title="Close">✕</button>
      </div>

      <div id="rb-messages"></div>

      <div id="rb-typing">
        <div class="rb-typing-dots">
          <span></span><span></span><span></span>
        </div>
        <div class="rb-typing-label">RouteBuddy is typing…</div>
      </div>

      <div id="rb-quick">
        <button class="rb-quick-btn">How does it work?</button>
        <button class="rb-quick-btn">Safest travel time</button>
        <button class="rb-quick-btn">What is HIGH risk?</button>
        <button class="rb-quick-btn">Give me tips</button>
      </div>

      <div id="rb-input-row">
        <input id="rb-input" type="text" placeholder="Ask RouteBuddy anything…" autocomplete="off" />
        <button id="rb-send">➤</button>
      </div>
    </div>
  `);

  // ── State ───────────────────────────────────────────────────────────────
  let isOpen = false;
  const messagesEl = document.getElementById('rb-messages');
  const inputEl    = document.getElementById('rb-input');
  const windowEl   = document.getElementById('rb-window');
  const fabEl      = document.getElementById('rb-fab');
  const badgeEl    = document.getElementById('rb-badge');
  const typingEl   = document.getElementById('rb-typing');

  // ── Helpers ─────────────────────────────────────────────────────────────
  function appendMessage(text, role) {
    const isBot = role === 'bot';
    const div = document.createElement('div');
    div.className = `rb-msg ${role}`;
    div.innerHTML = `
      <div class="rb-msg-avatar">${isBot ? '🤖' : '🙂'}</div>
      <div class="rb-bubble">${isBot ? renderMarkdown(text) : escapeHtml(text)}</div>
    `;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function showTyping() { typingEl.classList.add('show'); }
  function hideTyping() { typingEl.classList.remove('show'); }

  function sendMessage(text) {
    if (!text.trim()) return;
    appendMessage(text, 'user');
    inputEl.value = '';

    // Hide quick replies after first message
    document.getElementById('rb-quick').style.display = 'none';

    showTyping();
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setTimeout(() => {
      hideTyping();
      const reply = getBotResponse(text);
      appendMessage(reply, 'bot');
    }, 600 + Math.random() * 400);
  }

  // ── Toggle ──────────────────────────────────────────────────────────────
  function openChat() {
    isOpen = true;
    windowEl.classList.add('open');
    fabEl.innerHTML = '✕<div id="rb-badge"></div>';
    badgeEl.classList.remove('show');
    inputEl.focus();
  }

  function closeChat() {
    isOpen = false;
    windowEl.classList.remove('open');
    fabEl.innerHTML = '🤖<div id="rb-badge"></div>';
  }

  fabEl.addEventListener('click', () => isOpen ? closeChat() : openChat());
  document.getElementById('rb-close').addEventListener('click', closeChat);

  // ── Send ─────────────────────────────────────────────────────────────
  document.getElementById('rb-send').addEventListener('click', () => sendMessage(inputEl.value));
  inputEl.addEventListener('keydown', e => { if (e.key === 'Enter') sendMessage(inputEl.value); });

  // ── Quick replies ────────────────────────────────────────────────────
  document.querySelectorAll('.rb-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => sendMessage(btn.textContent));
  });

  // ── Welcome message ──────────────────────────────────────────────────
  setTimeout(() => {
    appendMessage(
      "Hey there! 👋 I'm **RouteBuddy**, your GUARDIAN AI safety assistant.\n\nAsk me about **risk scores**, **safe travel times**, or how to use the app!",
      'bot'
    );
    if (!isOpen) {
      badgeEl.classList.add('show');
    }
  }, 1500);
})();
