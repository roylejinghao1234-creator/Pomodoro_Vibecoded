// ============================================================================
// React Hook for Hybrid Storage
// ============================================================================
// Provides easy access to hybrid storage with automatic re-renders

'use client'

import { useState, useEffect, useCallback } from 'react'
import { hybridStorage } from '@/lib/hybridStorage'
import type { Task, Session, UserProfile, SyncState } from '@/lib/types'

// ============================================================================
// TASKS HOOK
// ============================================================================
export function useTasks() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadTasks = useCallback(async () => {
        try {
            setLoading(true)
            const data = await hybridStorage.getTasks()
            setTasks(data)
            setError(null)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load tasks')
        } finally {
            setLoading(false)
        }
    }, [])

    const addTask = useCallback(async (title: string, description?: string, dueDate?: string) => {
        try {
            const newTask = await hybridStorage.addTask({
                title,
                description,
                due_date: dueDate
            })
            setTasks(prev => [newTask, ...prev])
            return newTask
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to add task')
            throw err
        }
    }, [])

    const updateTask = useCallback(async (id: string, updates: Partial<Task>) => {
        try {
            await hybridStorage.updateTask(id, updates)
            setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t))
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update task')
            throw err
        }
    }, [])

    const deleteTask = useCallback(async (id: string) => {
        try {
            await hybridStorage.deleteTask(id)
            setTasks(prev => prev.filter(t => t.id !== id))
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to delete task')
            throw err
        }
    }, [])

    const toggleTask = useCallback(async (id: string) => {
        const task = tasks.find(t => t.id === id)
        if (task) {
            await updateTask(id, { is_completed: !task.is_completed })
        }
    }, [tasks, updateTask])

    const syncTasks = useCallback(async () => {
        try {
            await hybridStorage.syncTasks()
            await loadTasks()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to sync tasks')
        }
    }, [loadTasks])

    useEffect(() => {
        loadTasks()
    }, [loadTasks])

    return {
        tasks,
        loading,
        error,
        addTask,
        updateTask,
        deleteTask,
        toggleTask,
        syncTasks,
        refresh: loadTasks
    }
}

// ============================================================================
// PROFILE HOOK
// ============================================================================
export function useProfile() {
    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadProfile = useCallback(async () => {
        try {
            setLoading(true)
            const data = await hybridStorage.getProfile()
            setProfile(data)
            setError(null)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load profile')
        } finally {
            setLoading(false)
        }
    }, [])

    const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
        try {
            await hybridStorage.updateProfile(updates)
            setProfile(prev => prev ? { ...prev, ...updates } : null)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update profile')
            throw err
        }
    }, [])

    const addPoints = useCallback(async (points: number) => {
        if (!profile) return

        const newPoints = profile.points + points
        const newLevel = Math.floor(newPoints / 100) + 1

        await updateProfile({ points: newPoints, level: newLevel })
    }, [profile, updateProfile])

    useEffect(() => {
        loadProfile()
    }, [loadProfile])

    return {
        profile,
        loading,
        error,
        updateProfile,
        addPoints,
        refresh: loadProfile
    }
}

// ============================================================================
// SESSIONS HOOK
// ============================================================================
export function useSessions(limit: number = 50) {
    const [sessions, setSessions] = useState<Session[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const loadSessions = useCallback(async () => {
        try {
            setLoading(true)
            const data = await hybridStorage.getSessions(limit)
            setSessions(data)
            setError(null)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load sessions')
        } finally {
            setLoading(false)
        }
    }, [limit])

    const addSession = useCallback(async (durationMinutes: number) => {
        try {
            const newSession = await hybridStorage.addSession(durationMinutes)
            setSessions(prev => [newSession, ...prev])
            return newSession
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to add session')
            throw err
        }
    }, [])

    useEffect(() => {
        loadSessions()
    }, [loadSessions])

    return {
        sessions,
        loading,
        error,
        addSession,
        refresh: loadSessions
    }
}

// ============================================================================
// SYNC STATUS HOOK
// ============================================================================
export function useSyncStatus() {
    const [syncState, setSyncState] = useState<SyncState>(hybridStorage.getSyncStatus())
    const [isOnline, setIsOnline] = useState(typeof window !== 'undefined' ? navigator.onLine : true)

    useEffect(() => {
        // Poll sync status every 2 seconds
        const interval = setInterval(() => {
            setSyncState(hybridStorage.getSyncStatus())
        }, 2000)

        // Listen to online/offline events
        const handleOnline = () => setIsOnline(true)
        const handleOffline = () => setIsOnline(false)

        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)

        return () => {
            clearInterval(interval)
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    const syncAll = useCallback(async () => {
        try {
            await hybridStorage.syncAll()
            setSyncState(hybridStorage.getSyncStatus())
        } catch (err) {
            console.error('Sync failed:', err)
        }
    }, [])

    return {
        syncState,
        isOnline,
        syncAll,
        isSyncing: syncState.status === 'syncing',
        hasPendingOperations: syncState.pendingOperations > 0,
        lastSync: syncState.lastSync
    }
}

// ============================================================================
// COMBINED HOOK (for convenience)
// ============================================================================
export function useHybridStorage() {
    const tasks = useTasks()
    const profile = useProfile()
    const sessions = useSessions()
    const syncStatus = useSyncStatus()

    return {
        tasks,
        profile,
        sessions,
        syncStatus
    }
}
