'use client'

import { useState, useRef, useEffect } from 'react'
import { Music, Volume2, VolumeX } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

const BGM_URL = "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=ambient-classical-guitar-14494.mp3"

export default function BackgroundMusic() {
    const [playing, setPlaying] = useState(true)
    const [volume, setVolume] = useState(0.5)
    // Detailed interaction state
    const [isHovered, setIsHovered] = useState(false)
    const [isDragging, setIsDragging] = useState(false)

    const audioRef = useRef<HTMLAudioElement | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!audioRef.current) {
            audioRef.current = new Audio(BGM_URL)
            audioRef.current.loop = true
            audioRef.current.volume = 0

            const playPromise = audioRef.current.play()
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    let vol = 0
                    const fade = setInterval(() => {
                        if (vol < 0.5) {
                            vol += 0.05
                            if (audioRef.current) audioRef.current.volume = Math.min(vol, 0.5)
                        } else {
                            clearInterval(fade)
                            setVolume(0.5)
                        }
                    }, 200)
                }).catch(() => setPlaying(false))
            }
        }
    }, [])

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = volume
            if (playing) {
                audioRef.current.play().catch(() => { })
            } else {
                audioRef.current.pause()
            }
        }
    }, [playing, volume])

    // Handle vertical drag
    const handlePointerDown = (e: React.PointerEvent) => {
        e.preventDefault()
        setIsDragging(true)
        updateVolumeFromEvent(e)
    }

    const updateVolumeFromEvent = (e: React.PointerEvent | PointerEvent) => {
        if (!containerRef.current) return
        const rect = containerRef.current.getBoundingClientRect()
        const y = e.clientY - rect.top
        const height = rect.height - y
        const percent = Math.min(Math.max(height / rect.height, 0), 1)
        setVolume(percent)
    }

    useEffect(() => {
        const handleMove = (e: PointerEvent) => {
            if (isDragging) {
                updateVolumeFromEvent(e)
            }
        }

        const handleUp = () => {
            setIsDragging(false)
        }

        if (isDragging) {
            window.addEventListener('pointermove', handleMove)
            window.addEventListener('pointerup', handleUp)
        }

        return () => {
            window.removeEventListener('pointermove', handleMove)
            window.removeEventListener('pointerup', handleUp)
        }
    }, [isDragging])


    return (
        <div
            className="relative group z-50 flex flex-col items-center justify-center mr-4"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* The Vertical Liquid Slider (Expands on hover) */}
            <AnimatePresence>
                {(isHovered || isDragging) && (
                    <motion.div
                        initial={{ height: 0, opacity: 0, scaleY: 0 }}
                        animate={{ height: 140, opacity: 1, scaleY: 1 }}
                        exit={{ height: 0, opacity: 0, scaleY: 0 }}
                        style={{ originY: 0 }}
                        className="absolute top-full mt-4 w-16 bg-black/40 backdrop-blur-xl rounded-3xl border border-white/10 overflow-hidden shadow-2xl flex flex-col justify-end"
                        ref={containerRef}
                        onPointerDown={handlePointerDown}
                    >
                        {/* Liquid Fill */}
                        <motion.div
                            className="bg-primary/80 w-full relative"
                            style={{ height: `${volume * 100}%` }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        >
                            {/* Liquid Surface Effect */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-white/50 shadow-[0_0_15px_rgba(255,255,255,0.8)]" />

                            {/* Bubbles / Texture */}
                            <motion.div
                                className="absolute inset-0 opacity-30"
                                animate={{ backgroundPosition: ["0% 0%", "100% 100%"] }}
                                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                                style={{
                                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.4) 1px, transparent 1px)',
                                    backgroundSize: '10px 10px'
                                }}
                            />
                        </motion.div>

                        {/* Interact Layer */}
                        <div className="absolute inset-0 cursor-ns-resize" />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Toggle Button - LARGE & FLUID */}
            <button
                onClick={() => setPlaying(!playing)}
                className={cn(
                    "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 relative overflow-hidden backdrop-blur-md border shadow-lg group-hover:scale-105 active:scale-95",
                    playing ? "bg-black/10 border-primary/30" : "bg-black/30 border-white/10"
                )}
                aria-label={playing ? "Pause background music" : "Play background music"}
                title={playing ? "Pause music" : "Play music"}
            >
                {/* Fluid Background Layer inside Button */}
                {playing && (
                    <>
                        <motion.div
                            className="absolute bottom-0 left-0 right-0 bg-primary/40"
                            style={{ height: `${volume * 100}%` }}
                            transition={{ type: "spring", stiffness: 100, damping: 20 }}
                        />
                        {/* Wave Animation */}
                        <motion.div
                            className="absolute bottom-0 w-[200%] h-[200%] bg-primary/20 rounded-[40%]"
                            style={{ left: '-50%', bottom: `calc(${volume * 100}% - 140%)` }} // Offset to animate wave at level? tricky.
                        // Simpler wave: Just a rotating shape behind?
                        />

                        {/* Simple filling circular wave effect */}
                        <div className="absolute inset-0 rounded-full overflow-hidden">
                            <motion.div
                                className="absolute -bottom-[50%] -left-[50%] w-[200%] h-[200%] bg-primary/30 rounded-[40%]"
                                animate={{ rotate: 360 }}
                                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                style={{ bottom: `${(volume * 100) - 120}%` }}
                            />
                            <motion.div
                                className="absolute -bottom-[50%] -left-[50%] w-[200%] h-[200%] bg-primary/30 rounded-[45%]"
                                animate={{ rotate: -360 }}
                                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                style={{ bottom: `${(volume * 100) - 110}%` }}
                            />
                        </div>
                    </>
                )}


                {volume === 0 || !playing ?
                    <VolumeX className="w-8 h-8 relative z-10 text-muted-foreground/50 transition-colors" aria-hidden="true" /> :
                    volume < 0.5 ?
                        <Volume2 className="w-8 h-8 relative z-10 text-foreground drop-shadow-md transition-colors" aria-hidden="true" /> :
                        <Music className="w-8 h-8 relative z-10 text-foreground drop-shadow-md transition-colors" aria-hidden="true" />
                }
            </button>
        </div>
    )
}
