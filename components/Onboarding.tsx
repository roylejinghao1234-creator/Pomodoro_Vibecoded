'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { storage } from '@/lib/storage'
import { Sun, ArrowRight } from 'lucide-react'

interface OnboardingProps {
    onComplete: () => void
}

export default function Onboarding({ onComplete }: OnboardingProps) {
    const [name, setName] = useState('')
    const [step, setStep] = useState<'input' | 'welcome'>('input')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return

        storage.saveProfile({
            name: name.trim(),
            points: 0,
            level: 1,
            joined_at: new Date().toISOString()
        })
        setStep('welcome')
    }

    const handleWelcomeComplete = () => {
        onComplete()
    }

    return (
        <motion.div
            key="onboarding-screen"
            exit={{ opacity: 0, transition: { duration: 1 } }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background p-4"
        >
            <AnimatePresence mode="wait">
                {step === 'input' ? (
                    <motion.div
                        key="input"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.5 }}
                        className="flex flex-col items-center w-full max-w-md"
                    >
                        <div className="mb-8 p-4 rounded-full bg-primary/10">
                            <Sun className="w-16 h-16 text-primary animate-pulse" />
                        </div>
                        <h1 className="text-3xl font-bold mb-2 text-center text-foreground">Welcome to Zen Focus</h1>
                        <p className="text-muted-foreground mb-8 text-center">
                            A simple space to focus, track tasks, and find your flow.
                        </p>

                        <form onSubmit={handleSubmit} className="w-full space-y-6">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="What should we call you?"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full text-center text-2xl p-4 bg-transparent border-b-2 border-border focus:border-primary outline-none transition-colors placeholder:text-muted-foreground/30 text-foreground"
                                    autoFocus
                                />
                            </div>
                            <button
                                disabled={!name.trim()}
                                className="w-full group bg-primary text-primary-foreground py-4 rounded-full font-medium hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                            >
                                <span>Begin Journey</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        </form>
                    </motion.div>
                ) : (
                    <motion.div
                        key="welcome"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onAnimationComplete={() => setTimeout(handleWelcomeComplete, 2500)}
                        className="text-center"
                    >
                        <motion.h2
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.2, duration: 0.8 }}
                            className="text-4xl md:text-5xl font-bold text-primary mb-4"
                        >
                            Welcome, {name}
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1, duration: 0.8 }}
                            className="text-xl text-muted-foreground"
                        >
                            Let's be productive today.
                        </motion.p>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}
