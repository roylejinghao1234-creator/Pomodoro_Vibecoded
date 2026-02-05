'use client'

import { useEffect, useState } from 'react'
import { LogOut, Sun, CheckCircle, List, BarChart2, Settings, X, Image as ImageIcon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import TaskList from '@/components/TaskList'
import PomodoroTimer from '@/components/PomodoroTimer'
import ActivityHeatmap from '@/components/ActivityHeatmap'
import Onboarding from '@/components/Onboarding'
import BackgroundSelector, { PRESETS } from '@/components/BackgroundSelector'
import MusicPlayer from '@/components/MusicPlayer'
import LoadingScreen from '@/components/LoadingScreen'
import { SyncStatusIndicator } from '@/components/SyncStatusIndicator'
import { storage, UserProfile } from '@/lib/storage'
import { cn } from '@/lib/utils'

export default function Home() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSplash, setShowSplash] = useState(true)
  const [focusMode, setFocusMode] = useState(false)

  const [openPopup, setOpenPopup] = useState<'tasks' | 'stats' | 'settings' | null>(null)
  const [bgImage, setBgImage] = useState<string | null>(PRESETS[0].url)

  const refreshUser = () => {
    const profile = storage.getProfile()
    setUser(profile)
    if (profile?.preferences?.bgValue) {
      setBgImage(profile.preferences.bgValue)
    }
  }

  useEffect(() => {
    refreshUser()
    setLoading(false)
    const timer = setTimeout(() => setShowSplash(false), 2000)
    return () => clearTimeout(timer)
  }, [])

  const handleLogout = () => {
    if (confirm('Reset your profile? This will clear your name but keep data.')) {
      localStorage.removeItem('zen-profile')
      setUser(null)
    }
  }

  return (
    <AnimatePresence mode="wait">
      {showSplash || loading ? (
        <LoadingScreen key="splash" />
      ) : !user ? (
        <Onboarding key="onboarding" onComplete={refreshUser} />
      ) : (
        <motion.main
          key="dashboard"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="min-h-screen bg-background text-foreground overflow-hidden relative transition-colors duration-500"
        >

          {/* Background Image Layer */}
          <AnimatePresence>
            {bgImage && (
              <motion.div
                key="bg-image"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1 }}
                className="absolute inset-0 z-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${bgImage})` }}
              />
            )}
          </AnimatePresence>

          <div className="absolute inset-0 z-0 bg-background/60 backdrop-blur-[2px]" />

          {/* Sync Status Indicator */}
          <SyncStatusIndicator />

          {/* Header */}
          <motion.header
            className="relative z-10 flex items-center justify-between mb-8 max-w-4xl mx-auto w-full p-4 md:p-8"
            animate={{ y: focusMode ? -100 : 0, opacity: focusMode ? 0 : 1 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            {/* Left Side: Logo & Title (Grouped) */}
            <div className="flex items-center gap-6">
              <h1 className="text-3xl font-bold flex items-center gap-2 text-primary drop-shadow-sm">
                <Sun className="w-8 h-8" />
                Zen Focus
              </h1>
            </div>

            {/* Right Side: User & Actions + Music */}
            <div className="flex items-center gap-4">

              <span className="text-sm font-medium hidden md:inline">Hello, {user.name}</span>
              <button
                onClick={() => setOpenPopup('settings')}
                className="p-2 hover:bg-secondary/50 rounded-full transition-colors"
                title="Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-destructive/20 hover:text-destructive rounded-full transition-colors"
                title="Reset"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </motion.header>

          {/* Main Grid Content */}
          <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 p-4 md:p-8 w-full">

            {/* Left Col: Music Player */}
            <motion.div
              className="md:col-span-1"
              animate={{
                opacity: focusMode ? 0 : 1,
                y: focusMode ? 50 : 0,
                filter: focusMode ? 'blur(10px)' : 'blur(0px)',
                pointerEvents: focusMode ? 'none' : 'auto'
              }}
              transition={{ duration: 0.6, delay: 0.05 }}
            >
              <MusicPlayer />
            </motion.div>

            {/* Middle Col: Tasks */}
            <div className="md:col-span-1">
              {/* Task List Card */}
              <motion.section
                className="bg-card/80 backdrop-blur-md p-6 rounded-lg shadow-sm border border-border/50 h-full"
                animate={{
                  opacity: focusMode ? 0 : 1,
                  y: focusMode ? 50 : 0,
                  filter: focusMode ? 'blur(10px)' : 'blur(0px)',
                  pointerEvents: focusMode ? 'none' : 'auto'
                }}
                transition={{ duration: 0.6 }}
              >
                <div className="flex items-center mb-6 justify-between">
                  <h2 className="text-2xl font-semibold flex items-center gap-3">
                    <CheckCircle className="w-6 h-6 text-primary" />
                    Focus Tasks
                  </h2>
                </div>
                <TaskList />
              </motion.section>
            </div>

            {/* Right Col: Timer & Stats */}
            <div className="space-y-6 md:col-span-1">

              {/* Timer Card */}
              {!focusMode && (
                <motion.section
                  layoutId="timer-container"
                  className="bg-card/80 backdrop-blur-md rounded-lg shadow-lg border border-border/50 z-40 relative flex flex-col items-center justify-center p-8"
                  style={{ borderRadius: '0.75rem', minHeight: '300px' }}
                >
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full flex-1 flex flex-col items-center justify-center"
                  >
                    <h2 className="text-xl font-semibold mb-4 text-center">Timer</h2>
                    {/* Pass a prop to tell Timer it can open modal internally or we handle it? 
                                Ideally Timer handles own settings modal but needs to portal it. 
                                We'll refactor Timer to use Portal or Fixed Position.
                            */}
                    <PomodoroTimer onModeChange={setFocusMode} />
                  </motion.div>
                </motion.section>
              )}

              <motion.section
                className="bg-card/80 backdrop-blur-md p-6 rounded-lg shadow-sm border border-border/50"
                animate={{
                  opacity: focusMode ? 0 : 1,
                  y: focusMode ? 50 : 0,
                  filter: focusMode ? 'blur(10px)' : 'blur(0px)',
                  pointerEvents: focusMode ? 'none' : 'auto'
                }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                <h2 className="text-xl font-semibold mb-4">Daily Zen</h2>
                <ActivityHeatmap />
              </motion.section>
            </div>
          </div>

          {/* Fullscreen Timer Overlay */}
          <AnimatePresence>
            {focusMode && (
              <motion.div
                className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex flex-col items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.5,
                  ease: "anticipate"
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                  className="w-full h-full flex flex-col items-center justify-center relative"
                >

                  <PomodoroTimer onModeChange={setFocusMode} />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Taskbar */}
          <motion.div
            className="fixed bottom-8 left-1/2 -translate-x-1/2 h-16 bg-card/90 backdrop-blur-lg border border-border/50 rounded-full px-8 z-50 flex items-center justify-center gap-8 shadow-2xl"
            initial={{ y: 100, opacity: 0 }}
            animate={{
              y: focusMode ? 0 : 100,
              opacity: focusMode ? 1 : 0,
              scale: focusMode ? 1 : 0.9
            }}
            transition={{ duration: 0.5, delay: focusMode ? 0.3 : 0 }}
          >
            {[
              { id: 'tasks', icon: List, label: 'Tasks' },
              { id: 'stats', icon: BarChart2, label: 'Stats' },
              { id: 'settings', icon: Settings, label: 'Settings' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setOpenPopup(item.id as any)}
                className="p-3 rounded-full hover:bg-secondary/50 transition-colors text-muted-foreground hover:text-primary relative group"
              >
                <item.icon className="w-6 h-6" />
                <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            ))}
          </motion.div>

          {/* POPUP OVERLAYS - Center Modal */}
          <AnimatePresence>
            {openPopup && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="bg-card w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl shadow-2xl border border-border relative flex flex-col"
                >
                  <div className="sticky top-0 bg-card/95 backdrop-blur z-10 p-4 border-b border-border flex justify-between items-center shrink-0">
                    <h3 className="text-xl font-semibold capitalize flex items-center gap-2">
                      {openPopup === 'tasks' && <List className="w-5 h-5" />}
                      {openPopup === 'stats' && <BarChart2 className="w-5 h-5" />}
                      {openPopup === 'settings' && <Settings className="w-5 h-5" />}
                      {openPopup}
                    </h3>
                    <button
                      onClick={() => setOpenPopup(null)}
                      className="p-1 hover:bg-secondary rounded-full transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6">
                    {openPopup === 'tasks' && <TaskList />}
                    {openPopup === 'stats' && <ActivityHeatmap />}
                    {openPopup === 'settings' && (
                      <div className="space-y-6">
                        <BackgroundSelector
                          currentBg={bgImage}
                          onSelect={(type, value) => setBgImage(value)}
                        />
                      </div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.main>
      )}
    </AnimatePresence>
  )
}
