/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Utensils, RotateCcw, Trophy, X, ChevronRight } from 'lucide-react';

const SPOTS = [
  { name: 'Jaja New hall amala', color: '#f59e0b', textColor: '#ffffff' }, // Amber
  { name: 'Korede Spaghetti', color: '#ef4444', textColor: '#ffffff' }, // Red
  { name: 'Faculty of Arts', color: '#3b82f6', textColor: '#ffffff' }, // Blue
  { name: 'Cook Indomie', color: '#fbbf24', textColor: '#1e293b' }, // Yellow-ish
];

const SPIN_DURATION = 4000; // 4 seconds

export default function App() {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<typeof SPOTS[0] | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastTickAngle = useRef<number>(0);
  const currentRotationRef = useRef<number>(0);

  // Initialize Audio Context on first interaction
  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const playTickSound = () => {
    if (!audioContextRef.current) return;
    const ctx = audioContextRef.current;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  };

  const playWinSound = () => {
    if (!audioContextRef.current) return;
    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    const playNote = (freq: number, delay: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.2, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.5);
    };

    playNote(523.25, 0); // C5
    playNote(659.25, 0.1); // E5
    playNote(783.99, 0.2); // G5
    playNote(1046.50, 0.3); // C6
  };

  const spin = () => {
    if (isSpinning) return;
    
    initAudio();
    setIsSpinning(true);
    setWinner(null);
    setShowPopup(false);

    const extraSpins = 5 + Math.random() * 5;
    const newRotation = rotation + (360 * extraSpins) + (Math.random() * 360);
    
    setRotation(newRotation);

    // Track rotation for sound effects
    const startTime = performance.now();
    const startRotation = currentRotationRef.current;
    const distance = newRotation - startRotation;

    const animate = (time: number) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / SPIN_DURATION, 1);
      
      // easeOutCubic
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentWheelRotation = startRotation + distance * easedProgress;
      currentRotationRef.current = currentWheelRotation;

      const sectorSize = 360 / SPOTS.length;
      if (Math.abs(currentWheelRotation - lastTickAngle.current) >= 15) {
        playTickSound();
        lastTickAngle.current = currentWheelRotation;
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Find winner
        // The wheel spins clockwise. The pointer is at 12 o'clock (270 degrees in SVG coordinate space)
        const normalized = ((newRotation % 360) + 360) % 360;
        const sectorSize = 360 / SPOTS.length;
        
        // The slice that is at 270 degrees is the winner
        // winning_index * sectorSize <= 270 - normalized <= (winning_index + 1) * sectorSize
        const winningAngle = (270 - normalized + 360) % 360;
        const index = Math.floor(winningAngle / sectorSize);
        const winSpot = SPOTS[index];
        
        setWinner(winSpot);
        setShowPopup(true);
        setIsSpinning(false);
        setHistory(prev => [winSpot.name, ...prev].slice(0, 5));
        playWinSound();
      }
    };

    requestAnimationFrame(animate);
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] text-[#1c1917] font-sans selection:bg-amber-100 flex flex-col items-center py-12 px-4">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="flex items-center justify-center gap-3 mb-2">
          <Utensils className="w-8 h-8 text-amber-600" />
          <h1 className="text-4xl font-bold tracking-tight">UNILAG Food Spinner</h1>
        </div>
        <p className="text-stone-500 font-medium">Can't decide? Let the ancestors choose your meal.</p>
      </motion.div>

      {/* Main Wheel Area */}
      <div className="relative mb-16 group">
        {/* Pointer */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-20">
          <div className="w-8 h-10 bg-stone-800 rounded-b-full shadow-lg flex items-center justify-center border-2 border-white">
            <div className="w-1 h-4 bg-white/50 rounded-full mb-2" />
          </div>
        </div>

        {/* The Wheel */}
        <div className="relative w-80 h-80 sm:w-96 sm:h-96 rounded-full shadow-[0_32px_64px_-16px_rgba(0,0,0,0.15)] border-8 border-stone-800 overflow-hidden bg-stone-800">
          <motion.svg
            viewBox="0 0 100 100"
            className="w-full h-full transform-gpu"
            style={{ rotate: rotation }}
            transition={{ duration: SPIN_DURATION / 1000, ease: [0.12, 0, 0.39, 0] }}
          >
            {SPOTS.map((spot, i) => {
              const startAngle = i * (360 / SPOTS.length);
              const endAngle = (i + 1) * (360 / SPOTS.length);
              const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
              const x1 = 50 + 50 * Math.cos((Math.PI * startAngle) / 180);
              const y1 = 50 + 50 * Math.sin((Math.PI * startAngle) / 180);
              const x2 = 50 + 50 * Math.cos((Math.PI * endAngle) / 180);
              const y2 = 50 + 50 * Math.sin((Math.PI * endAngle) / 180);

              return (
                <g key={spot.name}>
                  <path
                    d={`M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={spot.color}
                  />
                  <g transform={`rotate(${startAngle + 360 / (SPOTS.length * 2)} 50 50)`}>
                    <text
                      x="82"
                      y="50"
                      fill={spot.textColor}
                      fontSize="5"
                      fontWeight="bold"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      style={{ writingMode: 'horizontal-tb' }}
                    >
                      {spot.name.split(' ').map((word, j) => (
                        <tspan key={j} x="78" dy={j === 0 ? 0 : 5} fontSize={4.5}>
                          {word}
                        </tspan>
                      ))}
                    </text>
                  </g>
                </g>
              );
            })}
            {/* Center Hub */}
            <circle cx="50" cy="50" r="4" fill="white" stroke="#1c1917" strokeWidth="2" />
          </motion.svg>
        </div>
      </div>

      {/* Control Button */}
      <motion.button
        whileHover={{ scale: isSpinning ? 1 : 1.05 }}
        whileTap={{ scale: isSpinning ? 1 : 0.95 }}
        disabled={isSpinning}
        onClick={spin}
        className={`
          px-12 py-5 rounded-2xl font-bold text-xl shadow-xl transition-all duration-300
          ${isSpinning 
            ? 'bg-stone-200 text-stone-400 cursor-not-allowed' 
            : 'bg-stone-900 text-white hover:bg-black active:shadow-inner'
          }
        `}
      >
        {isSpinning ? 'SPINNING...' : 'SPIN THE WHEEL'}
      </motion.button>

      {/* History */}
      {history.length > 0 && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-16 w-full max-w-md"
        >
          <div className="flex items-center gap-2 mb-4 px-2">
            <RotateCcw className="w-4 h-4 text-stone-400" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-400">Previous Choices</h3>
          </div>
          <div className="space-y-2">
            {history.map((item, i) => (
              <div 
                key={i} 
                className="bg-white p-4 rounded-xl shadow-sm border border-stone-100 flex items-center justify-between"
              >
                <span className="font-medium text-stone-700">{item}</span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Winner Popup */}
      <AnimatePresence>
        {showPopup && winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              {/* Celebrate Gradient */}
              <div 
                className="absolute top-0 left-0 w-full h-2" 
                style={{ backgroundColor: winner.color }}
              />
              
              <button 
                onClick={() => setShowPopup(false)}
                className="absolute top-4 right-4 p-2 hover:bg-stone-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-stone-400" />
              </button>

              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-2xl mb-6">
                  <Trophy className="w-8 h-8 text-amber-600" />
                </div>
                
                <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-stone-400 mb-2">The Winner is</h2>
                <div className="text-3xl font-black text-stone-900 mb-6 leading-tight">
                  {winner.name}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowPopup(false)}
                  className="w-full py-4 bg-stone-900 text-white rounded-xl font-bold shadow-lg hover:bg-black transition-colors"
                >
                  YUM! LET'S GO
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-auto pt-16 text-stone-400 text-sm font-medium">
        Built for the hungry at UNILAG
      </footer>
    </div>
  );
}
