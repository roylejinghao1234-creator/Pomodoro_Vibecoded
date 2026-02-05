import type { Task, Session, UserProfile, UserPreferences } from './types'

// Re-export for backward compatibility
export type { Task, Session, UserProfile, UserPreferences }


const STORAGE_KEYS = {
    PROFILE: 'zen-profile',
    TASKS: 'zen-tasks',
    SESSIONS: 'zen-sessions'
}

export const storage = {
    getProfile: (): UserProfile | null => {
        if (typeof window === 'undefined') return null
        const data = localStorage.getItem(STORAGE_KEYS.PROFILE)
        return data ? JSON.parse(data) : null
    },

    saveProfile: (profile: UserProfile) => {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile))
    },

    updatePreferences: (prefs: UserPreferences) => {
        const profile = storage.getProfile()
        if (profile) {
            profile.preferences = prefs
            storage.saveProfile(profile)
        }
    },

    updatePoints: (points: number) => {
        const profile = storage.getProfile()
        if (profile) {
            profile.points = points
            storage.saveProfile(profile)
        }
    },

    incrementLevel: () => {
        const profile = storage.getProfile()
        if (profile) {
            profile.level = (profile.level || 0) + 1
            storage.saveProfile(profile)
            return profile.level
        }
        return 0
    },

    getTasks: (): Task[] => {
        if (typeof window === 'undefined') return []
        const data = localStorage.getItem(STORAGE_KEYS.TASKS)
        return data ? JSON.parse(data) : []
    },

    saveTasks: (tasks: Task[]) => {
        localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks))
    },

    addTask: (task: Omit<Task, 'id' | 'created_at'>) => {
        const tasks = storage.getTasks()
        const now = new Date().toISOString()
        const newTask: Task = {
            ...task,
            id: crypto.randomUUID(),
            created_at: now,
            updated_at: (task as Task).updated_at || now
        }
        storage.saveTasks([newTask, ...tasks])
        return newTask
    },

    updateTask: (id: string, updates: Partial<Task>) => {
        const tasks = storage.getTasks()
        const newTasks = tasks.map(t => t.id === id ? { ...t, ...updates } : t)
        storage.saveTasks(newTasks)
        return newTasks
    },

    deleteTask: (id: string) => {
        const tasks = storage.getTasks()
        const newTasks = tasks.filter(t => t.id !== id)
        storage.saveTasks(newTasks)
        return newTasks
    },

    getSessions: (): Session[] => {
        if (typeof window === 'undefined') return []
        const data = localStorage.getItem(STORAGE_KEYS.SESSIONS)
        return data ? JSON.parse(data) : []
    },

    addSession: (durationMinutes: number) => {
        const sessions = storage.getSessions()
        const newSession: Session = {
            id: crypto.randomUUID(),
            duration_minutes: durationMinutes,
            completed_at: new Date().toISOString(),
            created_at: new Date().toISOString()
        }
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify([...sessions, newSession]))
        return newSession
    }
}
