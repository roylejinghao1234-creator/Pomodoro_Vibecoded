'use client'

import { useState, useRef, useEffect } from 'react'
import { Music, Play, Pause, SkipForward, SkipBack, Volume2, VolumeX } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

// High-Performance Zen library
// Using ultra-fast SoundHelix CDN for instant loading
const MUSIC_TRACKS = [
    {
        id: 1,
        title: 'Zen Ambience',
        artist: 'Ambient Focus',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        genre: 'Meditation'
    },
    {
        id: 2,
        title: 'Deep Meditation',
        artist: 'Zen Master',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        genre: 'Ambient'
    },
    {
        id: 3,
        title: 'Calm Waters',
        artist: 'Nature Sounds',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        genre: 'Zen'
    },
    {
        id: 4,
        title: 'Forest Peace',
        artist: 'Natural Spirit',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        genre: 'Nature'
    },
    {
        id: 5,
        title: 'Inner Harmony',
        artist: 'Peaceful Mind',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        genre: 'Healing'
    },
    {
        id: 6,
        title: 'Celestial Focus',
        artist: 'Cosmic Zen',
        url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        genre: 'Calm'
    }
]

export default function MusicPlayer() {
    const [currentTrackIndex, setCurrentTrackIndex] = useState(0)
    const [playing, setPlaying] = useState(false)
    const [volume, setVolume] = useState(0.5)
    const [showTrackList, setShowTrackList] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const audioRef = useRef<HTMLAudioElement | null>(null)

    const currentTrack = MUSIC_TRACKS[currentTrackIndex]

    // 1. Initialize audio object once
    useEffect(() => {
        const audio = new Audio()
        audio.loop = true
        audioRef.current = audio

        return () => {
            audio.pause()
            audio.src = ''
            audioRef.current = null
        }
    }, [])

    // 2. Handle Track changes
    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return

        if (audio.src !== currentTrack.url && !audio.src.endsWith(currentTrack.url)) {
            console.log('Switching track to:', currentTrack.title)
            setIsLoading(true)
            setLoadError(null)

            audio.pause()
            audio.src = currentTrack.url
            audio.load() // Force reload on src change
        }
    }, [currentTrack.url])

    // 3. Handle Play/Pause and Event Listeners
    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return

        audio.volume = volume

        const handleCanPlay = () => {
            console.log('Audio can play:', currentTrack.title)
            setIsLoading(false)
            setLoadError(null)
            if (playing && audio.paused) {
                audio.play().catch(err => {
                    if (err.name !== 'AbortError') {
                        console.warn('Playback prevented:', err.name)
                    }
                })
            }
        }

        const handleError = () => {
            const error = audio.error
            let errorMsg = 'Failed to load track'
            if (error) {
                switch (error.code) {
                    case 1: errorMsg = 'Playback aborted'; break
                    case 2: errorMsg = 'Network error (Check connection)'; break
                    case 3: errorMsg = 'Audio format not supported'; break
                    case 4: errorMsg = 'Audio not found or blocked'; break
                }
            }
            console.error('Audio hard error:', { title: currentTrack.title, code: error?.code })
            setIsLoading(false)
            setLoadError(errorMsg)
            setPlaying(false)
        }

        const handleWaiting = () => setIsLoading(true)
        const handlePlaying = () => {
            setIsLoading(false)
            setLoadError(null)
        }

        audio.addEventListener('canplay', handleCanPlay)
        audio.addEventListener('error', handleError)
        audio.addEventListener('waiting', handleWaiting)
        audio.addEventListener('playing', handlePlaying)

        // Sync playing state to audio element
        if (playing) {
            if (audio.paused && audio.src) {
                audio.play().catch(err => {
                    if (err.name === 'AbortError') {
                        console.log('Play request aborted (Normal race condition)')
                    } else if (err.name === 'NotAllowedError') {
                        setLoadError('Click Play to start (Autoplay blocked)')
                        setPlaying(false)
                    } else {
                        console.error('Play failed:', err.name)
                        setLoadError('Playback failed. Tap to retry.')
                        setPlaying(false)
                    }
                })
            }
        } else {
            if (!audio.paused) {
                audio.pause()
            }
        }

        return () => {
            audio.removeEventListener('canplay', handleCanPlay)
            audio.removeEventListener('error', handleError)
            audio.removeEventListener('waiting', handleWaiting)
            audio.removeEventListener('playing', handlePlaying)
        }
    }, [playing, volume, currentTrack.url])


    const togglePlay = () => setPlaying(!playing)

    const nextTrack = () => {
        setCurrentTrackIndex((prev) => (prev + 1) % MUSIC_TRACKS.length)
    }

    const prevTrack = () => {
        setCurrentTrackIndex((prev) => (prev - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length)
    }

    const selectTrack = (index: number) => {
        setCurrentTrackIndex(index)
        setShowTrackList(false)
    }

    return (
        <motion.section
            className="bg-card/80 backdrop-blur-md rounded-lg shadow-lg border border-border/50 p-6 flex flex-col"
            style={{ minHeight: '300px' }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Music className="w-5 h-5 text-primary" />
                    Music Player
                </h2>
                <button
                    onClick={() => setShowTrackList(!showTrackList)}
                    className="text-xs px-3 py-1 rounded-full bg-secondary/50 hover:bg-secondary transition-colors"
                >
                    {showTrackList ? 'Hide' : 'Tracks'}
                </button>
            </div>

            {/* Track List */}
            <AnimatePresence>
                {showTrackList && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mb-4"
                    >
                        <div className="space-y-1 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                            {MUSIC_TRACKS.map((track, index) => (
                                <button
                                    key={track.id}
                                    onClick={() => selectTrack(index)}
                                    className={cn(
                                        "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
                                        currentTrackIndex === index
                                            ? "bg-primary/20 text-primary"
                                            : "hover:bg-secondary/50"
                                    )}
                                >
                                    <div className="font-medium truncate">{track.title}</div>
                                    <div className="text-xs text-muted-foreground truncate">{track.artist}</div>
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Current Track Display */}
            <div className="flex-1 flex flex-col items-center justify-center mb-6">
                {/* Animated Music Visualizer */}
                <div className="relative w-32 h-32 mb-4">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                        <Music className={cn(
                            "w-16 h-16 text-primary transition-all duration-300",
                            playing && "animate-pulse"
                        )} />
                    </div>

                    {/* Animated rings when playing */}
                    {playing && (
                        <>
                            <motion.div
                                className="absolute inset-0 rounded-full border-2 border-primary/30"
                                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                                transition={{ duration: 2, repeat: Infinity }}
                            />
                            <motion.div
                                className="absolute inset-0 rounded-full border-2 border-primary/20"
                                animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }}
                                transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                            />
                        </>
                    )}
                </div>

                {/* Track Info */}
                <div className="text-center mb-2">
                    <h3 className="font-semibold text-lg truncate max-w-full">{currentTrack.title}</h3>
                    <p className="text-sm text-muted-foreground">{currentTrack.artist}</p>
                    <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {currentTrack.genre}
                    </span>
                    {loadError && (
                        <div className="mt-2 text-center">
                            <p className="text-xs text-red-400">{loadError}</p>
                            <button
                                onClick={() => {
                                    setLoadError(null)
                                    if (audioRef.current) {
                                        audioRef.current.load()
                                        setPlaying(true)
                                    }
                                }}
                                className="text-[10px] text-primary hover:underline mt-1 block mx-auto"
                            >
                                Tap to retry
                            </button>
                        </div>
                    )}
                    {isLoading && !loadError && (
                        <p className="text-xs text-blue-400 mt-2">Connecting to audio...</p>
                    )}
                </div>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-4 mb-4">
                <button
                    onClick={prevTrack}
                    className="p-2 rounded-full hover:bg-secondary/50 transition-colors"
                    aria-label="Previous track"
                >
                    <SkipBack className="w-5 h-5" />
                </button>

                <button
                    onClick={togglePlay}
                    className="w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-all shadow-lg hover:scale-105 active:scale-95"
                    aria-label={playing ? "Pause" : "Play"}
                >
                    {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                </button>

                <button
                    onClick={nextTrack}
                    className="p-2 rounded-full hover:bg-secondary/50 transition-colors"
                    aria-label="Next track"
                >
                    <SkipForward className="w-5 h-5" />
                </button>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-3">
                <button
                    onClick={() => setVolume(volume === 0 ? 0.5 : 0)}
                    className="p-1 hover:bg-secondary/50 rounded transition-colors"
                >
                    {volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-muted-foreground" />
                    ) : (
                        <Volume2 className="w-4 h-4" />
                    )}
                </button>

                <div className="flex-1 relative h-2 bg-secondary rounded-full overflow-hidden group cursor-pointer">
                    <input
                        type="range"
                        min="0"
                        max="100"
                        value={volume * 100}
                        onChange={(e) => setVolume(parseInt(e.target.value) / 100)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <motion.div
                        className="absolute left-0 top-0 h-full bg-primary rounded-full"
                        style={{ width: `${volume * 100}%` }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                    <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                <span className="text-xs text-muted-foreground w-8 text-right">
                    {Math.round(volume * 100)}%
                </span>
            </div>
        </motion.section>
    )
}
