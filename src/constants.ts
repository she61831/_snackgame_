/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;
export const GRID_SIZE = 20;

export const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];

export const INITIAL_DIRECTION = 'UP';
export const INITIAL_SPEED = 150; // ms
export const SPEED_INCREMENT = 2; // Increase speed slightly every time food is eaten
export const MIN_SPEED = 60; // Max speed threshold

export const COLORS = {
  SNAKE_HEAD: '#60a5fa', // Bright Blue
  SNAKE_BODY: '#3b82f6', // Standard Blue
  FOOD: '#ef4444', // Red Pulse
  GRID: 'rgba(255, 255, 255, 0.05)',
  BACKGROUND: 'rgba(0, 0, 0, 0.2)', // Canvas inner background
};
