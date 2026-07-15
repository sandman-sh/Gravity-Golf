# Gravity Golf 🌌🏌️‍♂️

[![Phaser 4](https://img.shields.io/badge/Phaser-4.0-00f2fe.svg?style=flat&logo=phaser)](https://phaser.io/)
[![Devvit](https://img.shields.io/badge/Reddit-Devvit--Web-ff4500.svg?style=flat&logo=reddit)](https://developers.reddit.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

An immersive, 8-bit retro cyberpunk orbital slingshot puzzler built on the **Reddit Developer Platform (Devvit)** using **Phaser 4**, **Vite**, **Hono**, and **Redis**. 

Players launch a golf ball from a launchpad to a wormhole exit portal by adjusting launch power and angle. Shots must contend with planetary gravity fields, orbital pulls, and hazard spike fields in real-time.

---

## 🎮 Key Features

1. **Stellar Campaign Map (20 Progressive Sectors)**
   * **20 handcrafted levels** ranging from introductory 1-planet trajectories to complex multi-orbit gravity fields and corridor spike mazes.
   * Node-based Level Map featuring lock mechanics tied to the database, pulsing neon animations, and progress saving.
   * **Next Sector Launchers**: Auto-advances to subsequent maps straight from the victory overlay.

2. **Daily Cosmic Challenges**
   * **Global leaderboard** refreshed daily where Redditors compete for the lowest launch stroke counts.
   * Personal best tracking and Reddit commander scores synced automatically.

3. **UGC Level Creator & Test Flight Engine**
   * Real-time grid-based level builder allowing players to place planets, hazard spikes, exit wormholes, and stars.
   * **Creator Verification**: Level blueprints must be successfully solved by the creator in "Test Flight" mode before they can be published to the community feed.

4. **Stellar Hangar Upgrade Lab & Shop**
   * Collect stars by completing levels or clearing daily maps.
   * Redeem stars for trajectory path predictors, shield charges (survive planetary collisions), and custom cosmetic skins.

5. **Aesthetic CRT Cyberpunk Interface**
   * LCD panels, glowing telemetry meters, scanline visual filters, and glowing custom fonts (`'Press Start 2P'` and `'Share Tech Mono'`).
   * Beautiful holographic 3D-vector planet rendering and glowing swirling particle vortices.

6. **Web Audio API Procedural Synthesizer**
   * Bypasses the traditional static audio caching system to run dynamically on the client.
   * Produces 8-bit audio effects and a **low space engine ambient hum drone** that complies with browser autoplay regulations.

---

## 🛠️ Tech Stack & Architecture

* **Core Engine**: Phaser 4 (WebGL/Canvas)
* **Backend Server**: Hono serverless router
* **Communications**: tRPC v11 for end-to-end type safety
* **Database**: Redis (Devvit Hashing & Sorted Sets for progress and leaderboards)
* **Compiler / Bundler**: Vite, ESBuild
* **Audio Synthesis**: HTML5 Web Audio API

---

## ⚙️ Getting Started & Installation

### Prerequisites
* **Node.js**: Version 22 (Recommended)
* **Reddit Account**: Needed for development hosting and testing commands

### 1. Clone the Repository
Clone the repository using Git:
```bash
git clone https://github.com/sandman-sh/Gravity-Golf.git
cd Gravity-Golf
```

### 2. Install Dependencies
Install all package dependencies:
```bash
npm install
```

### 3. Log In to Reddit Developer CLI
Connect your terminal CLI instance to your Reddit developer credentials:
```bash
npx devvit login
```

### 4. Run Development Host Server
Start the local server live on Reddit:
```bash
npm run dev
```

---

## 📐 Mechanics & Physics Math

The physics engine accumulates gravitational pull from all celestial bodies in each frame using Newton's law of universal gravitation:

$$\vec{F}_g = \sum_{i=1}^{N} -G \frac{m_{ball} m_i}{|\vec{r}_i|^3} \vec{r}_i$$

* $G$ is the gravitational constant ($0.15$).
* $m_i$ is the mass of the $i$-th planet.
* $\vec{r}_i$ is the vector pointing from the golf ball to the center of the planet.

Applying the force accumulation, the acceleration and velocity of the golf ball are computed iteratively:

$$\vec{v}_{t+1} = \vec{v}_t + \frac{\vec{F}_g}{m_{ball}} \Delta t$$
$$\vec{x}_{t+1} = \vec{x}_t + \vec{v}_{t+1} \Delta t$$

---

## 📂 Project Structure

```text
├── src/
│   ├── client/           # Client Frontend (Executed in IFrame)
│   │   ├── scenes/       # Phaser Scenes (Boot, Menu, Game, Editor, Shop, LevelList, CampaignList)
│   │   ├── utils/        # Synthesizer and procedural audio helpers
│   │   ├── game.ts       # Phaser Config & Scale.FIT locking
│   │   ├── game.html     # Expanded main canvas index
│   │   └── splash.html   # Inline feed dashboard view
│   ├── server/           # Serverless Backend (Executed in secure sandbox)
│   │   ├── core/         # Custom post generators and initializations
│   │   ├── routes/       # API Hono routers (campaign/shop/daily/levels)
│   │   └── index.ts      # Server entrance app
│   └── shared/           # Cross-boundary type safety
│       ├── api.ts        # Interface API structs
│       └── campaign.ts   # Campaign level layouts
├── devvit.json           # Reddit App mappings and assets registry
├── package.json          # Node scripts
└── tsconfig.json         # TypeScript rules
```

---

## 🚀 Dev Commands

* `npm run dev`: Starts the Devvit live environment.
* `npm run build`: Compiles build assets via Vite.
* `npm run type-check`: Verifies TypeScript compiler types.
* `npm run deploy`: Deploys a new version of the app to your Reddit testing subreddit.

---

## 📄 License
This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
