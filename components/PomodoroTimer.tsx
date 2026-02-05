'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, RotateCcw, Settings2, X } from 'lucide-react'
import { storage } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'

interface PomodoroTimerProps {
    onModeChange?: (isFocusMode: boolean) => void
}

type TimerMode = 'focus' | 'shortBreak' | 'longBreak'

interface TimerSettings {
    focus: number
    shortBreak: number
    longBreak: number
}

function describeArc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);

    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

    const d = [
        "M", start.x, start.y,
        "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y
    ].join(" ");

    return d;
}

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;

    return {
        x: centerX + (radius * Math.cos(angleInRadians)),
        y: centerY + (radius * Math.sin(angleInRadians))
    };
}

export default function PomodoroTimer({ onModeChange }: PomodoroTimerProps) {
    const [settings, setSettings] = useState<TimerSettings>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('zen-timer-settings')
            return saved ? JSON.parse(saved) : { focus: 25, shortBreak: 5, longBreak: 15 }
        }
        return { focus: 25, shortBreak: 5, longBreak: 15 }
    })

    const [timeLeft, setTimeLeft] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = sessionStorage.getItem('timer-time')
            return saved ? parseInt(saved) : 25 * 60
        }
        return 25 * 60
    })

    const [isRunning, setIsRunning] = useState(() => {
        if (typeof window !== 'undefined') {
            return sessionStorage.getItem('timer-running') === 'true'
        }
        return false
    })

    const [mode, setMode] = useState<TimerMode>('focus')
    const [showSettings, setShowSettings] = useState(false)
    const timerRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {
        sessionStorage.setItem('timer-time', timeLeft.toString())
        sessionStorage.setItem('timer-running', isRunning.toString())
    }, [timeLeft, isRunning])

    useEffect(() => {
        if (onModeChange) onModeChange(isRunning)
        // eslint-disable-next-line
    }, [isRunning])

    useEffect(() => {
        localStorage.setItem('zen-timer-settings', JSON.stringify(settings))
    }, [settings])

    const handleComplete = useCallback(async () => {
        setIsRunning(false)
        if (timerRef.current) clearInterval(timerRef.current)

        try {
            const audio = new Audio('/notification.mp3')
            audio.play().catch(() => { })
        } catch (e) { }

        if (mode === 'focus') {
            // Use hybrid storage for session and points
            const { hybridStorage } = await import('@/lib/hybridStorage')

            try {
                // Add session to hybrid storage (saves to both localStorage and Supabase)
                await hybridStorage.addSession(Math.floor(settings.focus))

                // Update points
                const profile = await hybridStorage.getProfile()
                if (profile) {
                    const newPoints = profile.points + Math.floor(settings.focus)
                    const newLevel = Math.floor(newPoints / 100) + 1
                    await hybridStorage.updateProfile({ points: newPoints, level: newLevel })
                    alert(`Focus session complete! 🎉\nPoints: +${Math.floor(settings.focus)}\nLevel: ${newLevel}`)
                } else {
                    alert('Focus session complete! 🎉')
                }
            } catch (err) {
                console.error('Failed to save session:', err)
                alert('Focus session complete! (Saved locally)')
            }
        } else {
            alert('Break time over.')
        }
    }, [mode, settings])

    useEffect(() => {
        if (isRunning) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        handleComplete()
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
        } else {
            if (timerRef.current) clearInterval(timerRef.current)
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current) }
    }, [isRunning, handleComplete])

    const toggleTimer = () => setIsRunning(!isRunning)

    const getDuration = (m: TimerMode) => {
        // Ensure we usage the current settings for the specific mode
        // Fallback to defaults if not found (though settings should always be populated)
        const duration = settings[m] || (m === 'focus' ? 25 : m === 'shortBreak' ? 5 : 15)
        return duration * 60
    }

    const resetTimer = () => {
        setIsRunning(false)
        setTimeLeft(getDuration(mode))
    }

    const switchMode = (newMode: TimerMode) => {
        setMode(newMode)
        // Don't stop the timer when switching modes - this was causing minimization
        // Correctly calculate duration based on settings, NOT relying on potentially stale closure or default switch
        const duration = settings[newMode] || (newMode === 'focus' ? 25 : newMode === 'shortBreak' ? 5 : 15)
        setTimeLeft(duration * 60)
    }

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60)
        const s = seconds % 60
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    // Calculate total duration for CURRENT mode to determine percentage
    // This fixed the issue where 5/15 min timers looked like partial circles
    const currentTotalDuration = getDuration(mode)
    const percentage = Math.min(Math.max(timeLeft / currentTotalDuration, 0), 1)

    return (
        <div className="flex flex-col items-center justify-center w-full h-full relative">

            {/* Modes & Settings Toggle */}
            <div className="flex items-center gap-2 mb-8 relative z-20">
                <div className="bg-black/20 backdrop-blur-md rounded-full p-1 flex border border-white/5 shadow-sm">
                    {[
                        { id: 'focus', label: 'Focus' },
                        { id: 'shortBreak', label: 'Short Break' },
                        { id: 'longBreak', label: 'Long Break' }
                    ].map((m) => (
                        <button
                            key={m.id}
                            onClick={() => switchMode(m.id as TimerMode)}
                            className={cn(
                                "px-4 py-1.5 rounded-full text-xs font-medium transition-all",
                                mode === m.id
                                    ? "bg-white text-black shadow-md"
                                    : "text-white/70 hover:text-white hover:bg-white/10"
                            )}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>
                <button
                    onClick={() => setShowSettings(true)}
                    className="p-2 rounded-full hover:bg-white/10 transition-colors text-white/70"
                    aria-label="Open timer settings"
                    title="Timer settings"
                >
                    <Settings2 className="w-5 h-5" aria-hidden="true" />
                </button>
            </div>


            {/* CENTERED SETTINGS MODAL */}
            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-black/80 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-2xl w-full max-w-sm"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="font-semibold text-lg text-white">Timer Settings (min)</h3>
                                <button onClick={() => setShowSettings(false)} className="text-white/50 hover:text-white transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="space-y-6">
                                {[
                                    { id: 'focus', label: 'Focus Duration' },
                                    { id: 'shortBreak', label: 'Short Break' },
                                    { id: 'longBreak', label: 'Long Break' }
                                ].map((setting) => (
                                    <div key={setting.id} className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-white/80">{setting.label}</label>
                                        <input
                                            type="number"
                                            className="w-20 bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-right text-base outline-none focus:ring-1 ring-white/30 text-white transition-all focus:bg-white/20 font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            value={settings[setting.id as keyof TimerSettings]}
                                            onChange={(e) => {
                                                const val = Math.max(1, parseInt(e.target.value) || 1)
                                                setSettings(prev => ({ ...prev, [setting.id]: val }))
                                                if (mode === setting.id && !isRunning) {
                                                    setTimeLeft(val * 60)
                                                }
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                            <button
                                onClick={() => setShowSettings(false)}
                                className="w-full mt-6 bg-white text-black font-semibold py-3 rounded-xl hover:opacity-90 transition-opacity"
                            >
                                Save Changes
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>


            {/* TIMER VISUAL */}
            <div className={cn(
                "relative flex items-center justify-center mb-8 transition-all duration-700",
                isRunning ? "scale-110" : "scale-100"
            )}>
                <svg width="280" height="280" viewBox="0 0 280 280" className="transform overflow-visible" aria-hidden="true">
                    <path
                        d={describeArc(140, 140, 120, -130, 130)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        className="text-white/10"
                        strokeLinecap="round"
                    />

                    <motion.path
                        d={describeArc(140, 140, 120, -130, 130)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        className="text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                        strokeLinecap="round"
                        initial={{ pathLength: 1 }}
                        animate={{ pathLength: percentage }}
                        transition={{ duration: 1, ease: "linear" }}
                    />
                </svg>

                {/* Digital Time */}
                <div className="absolute flex flex-col items-center">
                    <span
                        className={cn(
                            "text-6xl font-mono font-bold text-white tracking-tighter transition-all drop-shadow-lg",
                            isRunning ? "scale-110" : "scale-100"
                        )}
                        aria-live="polite"
                        aria-atomic="true"
                        role="timer"
                    >
                        {formatTime(timeLeft)}
                    </span>
                    <span
                        className="text-xs uppercase tracking-widest text-white/50 mt-2 font-medium bg-white/5 px-3 py-1 rounded-full backdrop-blur-sm border border-white/5"
                        aria-label={`Current mode: ${mode === 'longBreak' ? 'Long Break' : mode === 'shortBreak' ? 'Break' : 'Focus'}`}
                    >
                        {mode === 'longBreak' ? 'Long Break' : mode === 'shortBreak' ? 'Break' : 'Focus'}
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-6 z-20" role="group" aria-label="Timer controls">
                <button
                    onClick={toggleTimer}
                    className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:opacity-90 hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                    aria-label={isRunning ? "Pause timer" : "Start timer"}
                >
                    {isRunning ? <Pause className="w-7 h-7" aria-hidden="true" /> : <Play className="w-7 h-7 ml-1" aria-hidden="true" />}
                </button>

                <button
                    onClick={resetTimer}
                    className="w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-all backdrop-blur-sm border border-white/10"
                    title="Reset Timer"
                    aria-label="Reset timer to initial duration"
                >
                    <RotateCcw className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                    onClick={() => setTimeLeft(prev => prev + 5 * 60)}
                    className="w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-all backdrop-blur-sm border border-white/10"
                    title="Add 5 Minutes"
                    aria-label="Add 5 minutes to timer"
                >
                    <span className="font-bold text-xs" aria-hidden="true">+5</span>
                </button>
            </div>
        </div>
    )
}
