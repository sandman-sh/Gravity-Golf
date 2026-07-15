import type { LevelData } from './api';

export const CAMPAIGN_LEVELS: LevelData[] = [
  // Level 1: Launch Pad
  {
    title: "1. LAUNCH PAD",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 384, mass: 10000, radius: 65, color: 0x9c27b0 } // Purple
    ],
    hazards: [],
    stars: [
      { x: 512, y: 240 }
    ],
    par: 2
  },
  // Level 2: Orbit Path
  {
    title: "2. ORBIT PATH",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 250, mass: 9000, radius: 55, color: 0x00bcd4 }, // Cyan
      { x: 512, y: 518, mass: 9000, radius: 55, color: 0xffeb3b }  // Yellow
    ],
    hazards: [],
    stars: [
      { x: 512, y: 384 },
      { x: 650, y: 384 }
    ],
    par: 2
  },
  // Level 3: Star Chaser
  {
    title: "3. STAR CHASER",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 380, y: 300, mass: 8000, radius: 50, color: 0x4caf50 }, // Green
      { x: 640, y: 468, mass: 8000, radius: 50, color: 0x4caf50 }
    ],
    hazards: [],
    stars: [
      { x: 380, y: 480 },
      { x: 640, y: 280 },
      { x: 512, y: 384 }
    ],
    par: 3
  },
  // Level 4: Spike Corridor
  {
    title: "4. HAZARD CORRIDOR",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 384, mass: 12000, radius: 70, color: 0xff9800 } // Orange
    ],
    hazards: [
      { x: 512, y: 220, radius: 15 },
      { x: 512, y: 548, radius: 15 }
    ],
    stars: [
      { x: 512, y: 280 },
      { x: 512, y: 488 }
    ],
    par: 2
  },
  // Level 5: Gravity Sling
  {
    title: "5. GRAVITY SLING",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 870, y: 618 },
    planets: [
      { x: 512, y: 384, mass: 18000, radius: 90, color: 0xf44336 } // Red
    ],
    hazards: [],
    stars: [
      { x: 400, y: 384 },
      { x: 624, y: 384 }
    ],
    par: 2
  },
  // Level 6: The Barrier
  {
    title: "6. THE BARRIER",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 200, mass: 9000, radius: 55, color: 0x9c27b0 },
      { x: 512, y: 568, mass: 9000, radius: 55, color: 0x9c27b0 }
    ],
    hazards: [
      { x: 512, y: 384, radius: 20 }
    ],
    stars: [
      { x: 420, y: 384 },
      { x: 600, y: 384 }
    ],
    par: 3
  },
  // Level 7: Triple Threat
  {
    title: "7. TRIPLE THREAT",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 350, y: 384, mass: 6000, radius: 45, color: 0x00bcd4 },
      { x: 512, y: 384, mass: 6000, radius: 45, color: 0xffeb3b },
      { x: 674, y: 384, mass: 6000, radius: 45, color: 0x00bcd4 }
    ],
    hazards: [
      { x: 512, y: 220, radius: 15 },
      { x: 512, y: 548, radius: 15 }
    ],
    stars: [
      { x: 431, y: 280 },
      { x: 593, y: 488 }
    ],
    par: 3
  },
  // Level 8: Maze Walk
  {
    title: "8. MAZE RUNNER",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 850, y: 618 },
    planets: [
      { x: 320, y: 384, mass: 8000, radius: 50, color: 0x4caf50 },
      { x: 680, y: 384, mass: 8000, radius: 50, color: 0x4caf50 }
    ],
    hazards: [
      { x: 500, y: 200, radius: 22 },
      { x: 500, y: 568, radius: 22 }
    ],
    stars: [
      { x: 500, y: 384 },
      { x: 150, y: 550 }
    ],
    par: 3
  },
  // Level 9: Blackhole Trap
  {
    title: "9. DENSE CORE",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 384, mass: 28000, radius: 110, color: 0x212121 } // Black
    ],
    hazards: [
      { x: 512, y: 180, radius: 15 },
      { x: 512, y: 588, radius: 15 }
    ],
    stars: [
      { x: 340, y: 384 },
      { x: 684, y: 384 }
    ],
    par: 2
  },
  // Level 10: Symmetrical Well
  {
    title: "10. SYMMETRY",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 180, mass: 10000, radius: 60, color: 0xff9800 },
      { x: 512, y: 588, mass: 10000, radius: 60, color: 0xff9800 }
    ],
    hazards: [
      { x: 350, y: 384, radius: 18 },
      { x: 670, y: 384, radius: 18 }
    ],
    stars: [
      { x: 512, y: 384 },
      { x: 250, y: 250 }
    ],
    par: 3
  },
  // Level 11: Deflection Field
  {
    title: "11. DEFLECTION",
    creator: "System",
    start: { x: 150, y: 200 },
    target: { x: 870, y: 568 },
    planets: [
      { x: 400, y: 450, mass: 12000, radius: 70, color: 0xf44336 },
      { x: 650, y: 250, mass: 12000, radius: 70, color: 0x00bcd4 }
    ],
    hazards: [
      { x: 512, y: 384, radius: 25 }
    ],
    stars: [
      { x: 300, y: 500 },
      { x: 720, y: 200 }
    ],
    par: 3
  },
  // Level 12: Precision Gate
  {
    title: "12. PRECISION GAP",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 220, mass: 15000, radius: 80, color: 0x9c27b0 },
      { x: 512, y: 548, mass: 15000, radius: 80, color: 0x9c27b0 }
    ],
    hazards: [
      { x: 512, y: 384, radius: 8 } // Small tiny hazard blocking the center exact gap!
    ],
    stars: [
      { x: 512, y: 340 },
      { x: 512, y: 428 }
    ],
    par: 2
  },
  // Level 13: Cluster Chaos
  {
    title: "13. COSMIC CLUSTER",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 870, y: 618 },
    planets: [
      { x: 350, y: 300, mass: 7000, radius: 45, color: 0x4caf50 },
      { x: 512, y: 450, mass: 7000, radius: 45, color: 0x4caf50 },
      { x: 674, y: 300, mass: 7000, radius: 45, color: 0x4caf50 }
    ],
    hazards: [
      { x: 512, y: 200, radius: 15 }
    ],
    stars: [
      { x: 350, y: 480 },
      { x: 674, y: 480 }
    ],
    par: 3
  },
  // Level 14: Dark Horizon
  {
    title: "14. DARK HORIZON",
    creator: "System",
    start: { x: 150, y: 550 },
    target: { x: 870, y: 180 },
    planets: [
      { x: 450, y: 300, mass: 11000, radius: 65, color: 0xff9800 },
      { x: 650, y: 480, mass: 11000, radius: 65, color: 0xff9800 }
    ],
    hazards: [
      { x: 300, y: 350, radius: 18 },
      { x: 750, y: 380, radius: 18 }
    ],
    stars: [
      { x: 550, y: 384 },
      { x: 800, y: 500 }
    ],
    par: 3
  },
  // Level 15: Orbit Ring
  {
    title: "15. GRAVITY RING",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 350, y: 220, mass: 8500, radius: 50, color: 0x00bcd4 },
      { x: 670, y: 548, mass: 8500, radius: 50, color: 0x00bcd4 },
      { x: 512, y: 384, mass: 14000, radius: 75, color: 0xffeb3b }
    ],
    hazards: [
      { x: 350, y: 548, radius: 15 },
      { x: 670, y: 220, radius: 15 }
    ],
    stars: [
      { x: 512, y: 200 },
      { x: 512, y: 568 }
    ],
    par: 4
  },
  // Level 16: Star Trap
  {
    title: "16. STAR TRAP",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 512, y: 384, mass: 16000, radius: 85, color: 0xf44336 }
    ],
    hazards: [
      { x: 380, y: 384, radius: 12 },
      { x: 644, y: 384, radius: 12 },
      { x: 512, y: 250, radius: 12 },
      { x: 512, y: 518, radius: 12 }
    ],
    stars: [
      { x: 420, y: 300 },
      { x: 600, y: 468 }
    ],
    par: 3
  },
  // Level 17: Double Slingshot
  {
    title: "17. DOUBLE SLING",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 870, y: 150 },
    planets: [
      { x: 320, y: 500, mass: 14000, radius: 75, color: 0x9c27b0 },
      { x: 680, y: 500, mass: 14000, radius: 75, color: 0x9c27b0 }
    ],
    hazards: [
      { x: 500, y: 300, radius: 20 }
    ],
    stars: [
      { x: 500, y: 500 },
      { x: 870, y: 500 }
    ],
    par: 3
  },
  // Level 18: Orbit Grid
  {
    title: "18. MATRIX",
    creator: "System",
    start: { x: 150, y: 384 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 350, y: 250, mass: 7500, radius: 45, color: 0x4caf50 },
      { x: 350, y: 518, mass: 7500, radius: 45, color: 0x4caf50 },
      { x: 670, y: 250, mass: 7500, radius: 45, color: 0x4caf50 },
      { x: 670, y: 518, mass: 7500, radius: 45, color: 0x4caf50 }
    ],
    hazards: [
      { x: 512, y: 384, radius: 25 }
    ],
    stars: [
      { x: 512, y: 200 },
      { x: 512, y: 568 }
    ],
    par: 4
  },
  // Level 19: The Funnel
  {
    title: "19. THE FUNNEL",
    creator: "System",
    start: { x: 150, y: 150 },
    target: { x: 870, y: 384 },
    planets: [
      { x: 350, y: 384, mass: 15000, radius: 80, color: 0xff9800 },
      { x: 670, y: 200, mass: 10000, radius: 60, color: 0xff9800 },
      { x: 670, y: 568, mass: 10000, radius: 60, color: 0xff9800 }
    ],
    hazards: [
      { x: 520, y: 384, radius: 22 }
    ],
    stars: [
      { x: 520, y: 240 },
      { x: 520, y: 528 }
    ],
    par: 4
  },
  // Level 20: The Grand Finale
  {
    title: "20. APEX MATRIX",
    creator: "System",
    start: { x: 100, y: 384 },
    target: { x: 924, y: 384 },
    planets: [
      { x: 300, y: 220, mass: 9000, radius: 55, color: 0x00bcd4 },
      { x: 300, y: 548, mass: 9000, radius: 55, color: 0x00bcd4 },
      { x: 724, y: 220, mass: 9000, radius: 55, color: 0x00bcd4 },
      { x: 724, y: 548, mass: 9000, radius: 55, color: 0x00bcd4 },
      { x: 512, y: 384, mass: 22000, radius: 100, color: 0xf44336 }
    ],
    hazards: [
      { x: 512, y: 160, radius: 18 },
      { x: 512, y: 608, radius: 18 },
      { x: 200, y: 384, radius: 15 },
      { x: 824, y: 384, radius: 15 }
    ],
    stars: [
      { x: 300, y: 384 },
      { x: 724, y: 384 },
      { x: 512, y: 250 },
      { x: 512, y: 518 }
    ],
    par: 5
  }
];
