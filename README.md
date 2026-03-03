# 🎯 StratSim — Strategic Business Simulation Platform

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js_14-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript_5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

</div>

A **production-grade strategic business simulation platform** where users run a virtual company through multi-quarter scenarios — making decisions on **Marketing, Operations, Personnel, and Finance** — competing against AI opponents with real-time market events, multiplayer lobbies, and exportable PDF reports.

---

## 🚀 Features

- 🏢 **Full Business Simulation Engine** — 4 departments (Marketing, Operations, Personnel, Finance) with 24+ input parameters
- 🤖 **AI Competitors** — Intelligent computer opponents with distinct strategies (aggressive, conservative, balanced)
- 🌐 **Multiplayer Lobbies** — Real-time Firebase-powered multiplayer with lobby system and turn-based gameplay
- 📊 **Data-Driven Dashboard** — KPI cards, revenue/profit charts, market share trends — all from live Firestore data
- 🎲 **Dynamic Market Events** — Random economic events (recessions, booms, supply disruptions) that impact strategy
- 📄 **PDF Report Export** — Auto-generated executive reports with cover page, financials, charts, and narrative analysis
- 🔐 **Firebase Authentication** — Google Sign-In + Email/Password with protected routes
- 💾 **Game Persistence** — Auto-save to Firestore with full game history and archival
- 🧪 **84 Unit Tests** — Vitest test suite covering all financial formulas with edge-case validation
- 🛡️ **Data Integrity Auditing** — Pre-save validation layer preventing corrupt data from reaching Firestore
- 🎨 **Glass-morphism Design** — Premium dark UI with backdrop blur, subtle gradients, and smooth animations
- 📱 **Fully Responsive** — Optimized for desktop, tablet, and mobile screens

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 (App Router) |
| **UI** | React 19 + TypeScript 5.9 |
| **Styling** | Tailwind CSS 4 + Framer Motion |
| **3D Graphics** | Three.js (landing page) |
| **Auth** | Firebase Authentication |
| **Database** | Cloud Firestore |
| **Testing** | Vitest (84 tests) |
| **Reports** | jsPDF (client-side PDF generation) |
| **Deployment** | Vercel-ready |

---

## 📁 Project Structure

```
/app                          # Next.js App Router pages
  layout.tsx                  # Root layout with metadata & providers
  page.tsx                    # Landing page with 3D hero & data preview
  /login/page.tsx             # Auth screen (login + signup toggle)
  /dashboard/page.tsx         # KPI dashboard with live Firestore data
  /simulation/page.tsx        # Full simulation configuration & execution
  /results/page.tsx           # Results analysis & visualization
  /history/page.tsx           # Game history archive
  /history/[gameId]/page.tsx  # Detailed game analytics & PDF export
  /lobby/page.tsx             # Multiplayer lobby system

/components
  /layout                     # Navbar, Sidebar, DashboardShell
  /ui                         # Reusable glass-morphism UI primitives
  /simulation                 # Domain-specific form components

/lib                          # Pure business logic (zero UI imports)
  types.ts                    # Full TypeScript type definitions
  constants.ts                # Default values & formatters
  calculations.ts             # Pure calculation functions
  simulationEngine.ts         # Simulation orchestration
  marketEvents.ts             # Dynamic market event engine
  aiCompetitors.ts            # AI competitor strategies
  multiplayerEngine.ts        # Multiplayer game logic
  gameContext.tsx              # Game state management + Firestore persistence
  /engine/financialEngine.ts  # Pure financial math (division-safe)
  /validation/financialIntegrity.ts  # Pre/post-save data auditing
  /reports/generateReport.ts  # PDF report generation
  /tests/financialEngine.test.ts     # 84 unit tests

/context
  AuthContext.tsx              # Firebase auth provider

/public                        # Favicons for all devices (16 variants)

/scripts
  generate-favicons.mjs       # Favicon generator script
```

---

## ⚡ Getting Started

```bash
# Clone the repository
git clone https://github.com/malik-shaheer03/StratSim.git
cd StratSim

# Install dependencies
npm install

# Set up environment variables
# Create .env.local with your Firebase config:
# NEXT_PUBLIC_FIREBASE_API_KEY=...
# NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
# NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
# NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
# NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
# NEXT_PUBLIC_FIREBASE_APP_ID=...

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run all 84 unit tests |
| `npm run test:watch` | Run tests in watch mode |

---

## 🧪 Testing

```bash
npm test
```

**84 tests** across **15 suites** covering:
- Revenue calculation (base, volume discounts, market multipliers)
- Cost structures (fixed, variable, marginal)
- Profit margins, ROI, growth rates
- Market share dynamics
- Debt servicing & break-even analysis
- Edge cases (zero division, negative inputs, boundary values)

---

## 🎮 Simulation Modules

| Module | Parameters |
|--------|-----------|
| **Marketing** | Ad spend, social media, content marketing, brand awareness, TAM |
| **Operations** | Production capacity, quality control, supply chain, automation level |
| **Personnel** | Headcount, salary, training budget, satisfaction, turnover rate |
| **Finance** | Capital allocation, fixed costs, pricing, COGS, debt, interest rate |

---

## 👨‍💻 Author

**Muhammad Shaheer Malik**
- 🌐 [Portfolio](https://shaheer-portfolio-omega.vercel.app)
- 💼 [LinkedIn](https://linkedin.com/in/malik-shaheer03)
- 🐙 [GitHub](https://github.com/malik-shaheer03)
- 📸 [Instagram](https://instagram.com/malik_shaheer03)
- 📧 [Email Me](mailto:shaheermalik03@gmail.com)

---

## 📜 License

This project is open source and available under the [MIT License](LICENSE).
