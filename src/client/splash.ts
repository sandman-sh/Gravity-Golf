import { requestExpandedMode } from '@devvit/web/client';
import type { InitResponse } from '../shared/api';

const startButton = document.getElementById('start-button') as HTMLButtonElement;
const userGreeting = document.getElementById('user-greeting') as HTMLHeadingElement;
const starsVal = document.getElementById('stars-val') as HTMLSpanElement;
const clearedVal = document.getElementById('cleared-val') as HTMLSpanElement;

startButton.addEventListener('click', (e) => {
  requestExpandedMode(e, 'game');
});

async function loadPlayerData() {
  try {
    const response = await fetch('/api/init');
    if (!response.ok) throw new Error('Network response was not ok');
    
    const data = (await response.json()) as InitResponse;
    
    // Update UI elements
    userGreeting.textContent = `Commander ${data.username} 🚀`;
    starsVal.textContent = String(data.stats.totalStars);
    clearedVal.textContent = String(data.stats.levelsCleared);
  } catch (error) {
    console.error('Failed to load player stats on splash screen:', error);
    userGreeting.textContent = 'Welcome Cadet 👋';
    starsVal.textContent = '0';
    clearedVal.textContent = '0';
  }
}

// Initialise splash screen data
loadPlayerData();
