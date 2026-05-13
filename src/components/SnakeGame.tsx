import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, Terminal } from 'lucide-react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  GRID_SIZE, 
  INITIAL_SNAKE, 
  INITIAL_SPEED, 
  SPEED_INCREMENT, 
  MIN_SPEED,
  COLORS 
} from '../constants';
import { Point, Direction, GameStatus } from '../types';
import { useInterval } from '../hooks/useInterval';

const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(Direction.UP);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snakeHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  // Generate random food position not on snake
  const getRandomFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * (CANVAS_WIDTH / GRID_SIZE)),
        y: Math.floor(Math.random() * (CANVAS_HEIGHT / GRID_SIZE))
      };
      // eslint-disable-next-line no-loop-func
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(Direction.UP);
    setFood(getRandomFood(INITIAL_SNAKE));
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setStatus(GameStatus.PLAYING);
  };

  const moveSnake = useCallback(() => {
    if (status !== GameStatus.PLAYING) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case Direction.UP: newHead.y -= 1; break;
        case Direction.DOWN: newHead.y += 1; break;
        case Direction.LEFT: newHead.x -= 1; break;
        case Direction.RIGHT: newHead.x += 1; break;
      }

      // 1. Check Wall Collision
      if (
        newHead.x < 0 || 
        newHead.x >= CANVAS_WIDTH / GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= CANVAS_HEIGHT / GRID_SIZE
      ) {
        setStatus(GameStatus.GAME_OVER);
        return prevSnake;
      }

      // 2. Check Self Collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setStatus(GameStatus.GAME_OVER);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // 3. Check Food Collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(getRandomFood(newSnake));
        setSpeed(prev => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
        // Don't pop tail if eating
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, getRandomFood, status]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== Direction.DOWN) setDirection(Direction.UP); break;
        case 'ArrowDown': if (direction !== Direction.UP) setDirection(Direction.DOWN); break;
        case 'ArrowLeft': if (direction !== Direction.RIGHT) setDirection(Direction.LEFT); break;
        case 'ArrowRight': if (direction !== Direction.LEFT) setDirection(Direction.RIGHT); break;
        case ' ': // Pause/Play toggle
          if (status === GameStatus.PLAYING) setStatus(GameStatus.PAUSED);
          else if (status === GameStatus.PAUSED) setStatus(GameStatus.PLAYING);
          else if (status === GameStatus.IDLE || status === GameStatus.GAME_OVER) resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, status]);

  // Update High Score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('snakeHighScore', score.toString());
    }
  }, [score, highScore]);

  // Game Loop
  useInterval(() => {
    moveSnake();
  }, status === GameStatus.PLAYING ? speed : null);

  // Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear background
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Grid (Subtle)
    ctx.strokeStyle = COLORS.GRID;
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= CANVAS_WIDTH; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Draw Food with effect
    ctx.fillStyle = COLORS.FOOD;
    ctx.shadowBlur = 15;
    ctx.shadowColor = COLORS.FOOD;
    ctx.fillRect(
      food.x * GRID_SIZE + 2, 
      food.y * GRID_SIZE + 2, 
      GRID_SIZE - 4, 
      GRID_SIZE - 4
    );
    ctx.shadowBlur = 0;

    // Draw Snake
    snake.forEach((segment, i) => {
      ctx.fillStyle = i === 0 ? COLORS.SNAKE_HEAD : COLORS.SNAKE_BODY;
      
      // Add glow to head
      if (i === 0) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = COLORS.SNAKE_HEAD;
      }

      ctx.fillRect(
        segment.x * GRID_SIZE + 1,
        segment.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
      );
      
      ctx.shadowBlur = 0;
    });

  }, [snake, food]);

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center font-sans overflow-hidden py-12 px-4">
      <div className="bg-mesh" />
      <div className="mesh-glow" />

      {/* Main Container */}
      <div className="w-full max-w-[1100px] grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 relative z-10">
        
        {/* Header Section */}
        <header className="lg:col-span-2 glass-panel px-8 py-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-[#60a5fa] to-[#a78bfa] bg-clip-text text-transparent uppercase">
              霓虹貪食蛇 V.1
            </h1>
            <span className="px-3 py-1 rounded-full bg-[#3b82f6]/20 text-[#60a5fa] text-[10px] font-bold border border-[#3b82f6]/30 tracking-wider">
              VITE + REACT + TS
            </span>
          </div>
          
          <div className="flex gap-8">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-white/50">最高紀錄</span>
              <span className="text-lg font-semibold text-white tracking-tighter">{highScore.toLocaleString()}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-white/50">當前狀態</span>
              <span className={`text-sm font-bold flex items-center gap-2 ${status === GameStatus.PLAYING ? 'text-green-400' : 'text-yellow-400'}`}>
                <span className={`w-2 h-2 rounded-full ${status === GameStatus.PLAYING ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`} />
                {status === GameStatus.IDLE && '待命中'}
                {status === GameStatus.PLAYING && '執行中'}
                {status === GameStatus.PAUSED && '暫停中'}
                {status === GameStatus.GAME_OVER && '已斷開'}
              </span>
            </div>
          </div>
        </header>

        {/* Game Board Container */}
        <main className="glass-panel p-4 flex items-center justify-center relative overflow-hidden min-h-[400px] lg:min-h-[640px]">
          <div className="relative border border-white/5 rounded-xl overflow-hidden shadow-2xl">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="max-w-full h-auto cursor-none bg-black/40"
            />

            {/* Overlay Screens */}
            <AnimatePresence>
              {status !== GameStatus.PLAYING && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md"
                >
                  {status === GameStatus.IDLE && (
                    <div className="text-center p-8">
                      <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="mb-8">
                        <Trophy className="mx-auto text-[#60a5fa] w-16 h-16 mb-4 filter drop-shadow-[0_0_15px_rgba(96,165,250,0.5)]" />
                        <h2 className="text-4xl font-black text-white italic tracking-tighter uppercase">就緒信號</h2>
                        <p className="font-mono text-xs text-white/50 uppercase tracking-[0.2em] mt-2">等待用戶輸入...</p>
                      </motion.div>
                      <button onClick={resetGame} className="px-10 py-4 bg-[#3b82f6] text-white font-black uppercase tracking-tighter rounded-xl transition-all hover:bg-[#60a5fa] hover:scale-105 active:scale-95 shadow-lg shadow-[#3b82f6]/20">
                        啟動序列
                      </button>
                    </div>
                  )}

                  {status === GameStatus.PAUSED && (
                    <div className="text-center">
                      <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white mb-8">系統暫停中</h2>
                      <button onClick={() => setStatus(GameStatus.PLAYING)} className="px-10 py-4 border-2 border-[#60a5fa] text-[#60a5fa] font-black uppercase tracking-tighter rounded-xl transition-all hover:bg-[#60a5fa] hover:text-white">
                        恢復執行
                      </button>
                    </div>
                  )}

                  {status === GameStatus.GAME_OVER && (
                    <div className="text-center">
                      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8 p-8">
                        <h2 className="text-6xl font-black italic uppercase tracking-tighter text-[#ef4444] mb-2 leading-none">關鍵失敗</h2>
                        <p className="font-mono text-xs text-white/50 uppercase tracking-[0.2em] mb-6">神經連結已中斷</p>
                        <div className="glass-panel bg-white/5 p-6 inline-block min-w-[240px]">
                          <span className="text-[10px] text-white/40 uppercase tracking-widest block mb-2">最終得分</span>
                          <span className="text-4xl font-bold text-[#60a5fa] tabular-nums">{score.toLocaleString()}</span>
                        </div>
                      </motion.div>
                      <button onClick={resetGame} className="px-10 py-4 bg-white text-black font-black uppercase tracking-tighter rounded-xl transition-all hover:bg-[#60a5fa] hover:text-white">
                        重新開始
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Sidebar */}
        <aside className="flex flex-col gap-6">
          <div className="glass-panel p-6">
            <span className="text-[10px] text-white/50 uppercase tracking-[0.2em] block mb-2">目前得分</span>
            <span className="text-4xl font-bold text-white tabular-nums">{score.toString().padStart(6, '0')}</span>
          </div>

          <div className="glass-panel p-6">
            <span className="text-[10px] text-white/50 uppercase tracking-[0.2em] block mb-2">速度倍率</span>
            <span className="text-4xl font-bold text-[#a78bfa] tabular-nums">x{(150/speed).toFixed(1)}</span>
          </div>

          <div className="glass-panel p-6 flex-grow">
            <span className="text-[10px] text-white/50 uppercase tracking-[0.2em] block mb-6">移動控制</span>
            <div className="grid grid-cols-3 gap-3 max-w-[180px] mx-auto">
              <div />
              <div className={`h-12 glass-panel flex items-center justify-center font-bold text-sm border-b-4 transition-colors ${direction === Direction.UP ? 'bg-[#3b82f6] border-[#2563eb] text-white' : 'border-white/10'}`}>W</div>
              <div />
              <div className={`h-12 glass-panel flex items-center justify-center font-bold text-sm border-b-4 transition-colors ${direction === Direction.LEFT ? 'bg-[#3b82f6] border-[#2563eb] text-white' : 'border-white/10'}`}>A</div>
              <div className={`h-12 glass-panel flex items-center justify-center font-bold text-sm border-b-4 transition-colors ${direction === Direction.DOWN ? 'bg-[#3b82f6] border-[#2563eb] text-white' : 'border-white/10'}`}>S</div>
              <div className={`h-12 glass-panel flex items-center justify-center font-bold text-sm border-b-4 transition-colors ${direction === Direction.RIGHT ? 'bg-[#3b82f6] border-[#2563eb] text-white' : 'border-white/10'}`}>D</div>
            </div>

            <div className="mt-10">
              <span className="text-[10px] text-white/50 uppercase tracking-[0.2em] block mb-4">快速操作</span>
              <div className="flex gap-3">
                <button 
                  onClick={() => setStatus(status === GameStatus.PLAYING ? GameStatus.PAUSED : GameStatus.PLAYING)}
                  className="flex-1 py-3 px-4 glass-panel bg-[#3b82f6] text-white font-bold text-xs uppercase transition-hover hover:brightness-125"
                >
                  {status === GameStatus.PLAYING ? '暫停' : '開始'}
                </button>
                <button 
                  onClick={resetGame}
                  className="flex-1 py-3 px-4 glass-panel text-white font-bold text-xs uppercase hover:bg-white/10"
                >
                  重置
                </button>
              </div>
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
};

export default SnakeGame;
