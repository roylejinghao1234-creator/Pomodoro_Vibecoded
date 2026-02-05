// ============================================================================
// Hybrid Storage Service
// ============================================================================
// Orchestrates data storage between localStorage (fast, offline) and
// Supabase (persistent, multi-device sync)

import { supabase } from './supabaseClient'
import { storage } from './storage'
import type {
    Task,
    TaskInput,
    Session,
    SessionInput,
    UserProfile,
    SyncOperation,
    SyncState,
    SyncStatus
} from './types'

// ============================================================================
// CONSTANTS
// ============================================================================
const STORAGE_KEYS = {
    OFFLINE_QUEUE: 'zen-offline-queue',
    SYNC_STATE: 'zen-sync-state',
    LAST_SYNC: 'zen-last-sync'
} as const

const SYNC_DEBOUNCE_MS = 2000 // Wait 2 seconds before syncing
const MAX_RETRIES = 3

// ============================================================================
// SYNC STATE MANAGEMENT
// ============================================================================
let syncTimeout: NodeJS.Timeout | null = null
let isSyncing = false

function getSyncState(): SyncState {
    if (typeof window === 'undefined') {
        return { lastSync: null, status: 'idle', pendingOperations: 0 }
    }
    const data = localStorage.getItem(STORAGE_KEYS.SYNC_STATE)
    return data ? JSON.parse(data) : { lastSync: null, status: 'idle', pendingOperations: 0 }
}

function setSyncState(state: Partial<SyncState>) {
    const current = getSyncState()
    const updated = { ...current, ...state }
    localStorage.setItem(STORAGE_KEYS.SYNC_STATE, JSON.stringify(updated))
}

function getOfflineQueue(): SyncOperation[] {
    if (typeof window === 'undefined') return []
    const data = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE)
    return data ? JSON.parse(data) : []
}

function addToOfflineQueue(operation: Omit<SyncOperation, 'id' | 'timestamp' | 'retries'>) {
    const queue = getOfflineQueue()
    const newOp: SyncOperation = {
        ...operation,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        retries: 0
    }
    queue.push(newOp)
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue))
    setSyncState({ pendingOperations: queue.length })
}

function removeFromOfflineQueue(operationId: string) {
    const queue = getOfflineQueue().filter(op => op.id !== operationId)
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue))
    setSyncState({ pendingOperations: queue.length })
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
async function isOnline(): Promise<boolean> {
    if (typeof window === 'undefined') return false
    return navigator.onLine
}

async function getCurrentUserId(): Promise<string | null> {
    const { data: { user } } = await supabase.auth.getUser()
    return user?.id || null
}

function debouncedSync(fn: () => Promise<void>) {
    if (syncTimeout) clearTimeout(syncTimeout)
    syncTimeout = setTimeout(() => {
        fn().catch(console.error)
    }, SYNC_DEBOUNCE_MS)
}

// ============================================================================
// PROFILE OPERATIONS
// ============================================================================
export const hybridStorage = {
    /**
     * Get user profile (tries Supabase first, falls back to localStorage)
     */
    async getProfile(): Promise<UserProfile | null> {
        const userId = await getCurrentUserId()

        if (userId && await isOnline()) {
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', userId)
                    .single()

                if (!error && data) {
                    // Update localStorage cache
                    storage.saveProfile(data)
                    return data
                }
            } catch (err) {
                console.error('Failed to fetch profile from Supabase:', err)
            }
        }

        // Fallback to localStorage
        return storage.getProfile()
    },

    /**
     * Update user profile (saves to both localStorage and Supabase)
     */
    async updateProfile(updates: Partial<UserProfile>): Promise<void> {
        const userId = await getCurrentUserId()
        const currentProfile = storage.getProfile()

        if (!currentProfile) return

        // Update localStorage immediately
        const updatedProfile = { ...currentProfile, ...updates }
        storage.saveProfile(updatedProfile)

        // Try to sync to Supabase
        if (userId && await isOnline()) {
            try {
                const { error } = await supabase
                    .from('profiles')
                    .update(updates)
                    .eq('id', userId)

                if (error) throw error
            } catch (err) {
                console.error('Failed to update profile in Supabase:', err)
                addToOfflineQueue({ type: 'update', entity: 'profile', data: updates })
            }
        } else {
            addToOfflineQueue({ type: 'update', entity: 'profile', data: updates })
        }
    },

    // ============================================================================
    // TASK OPERATIONS
    // ============================================================================
    /**
     * Get all tasks (merges localStorage and Supabase)
     */
    async getTasks(): Promise<Task[]> {
        const userId = await getCurrentUserId()
        const localTasks = storage.getTasks()

        if (!userId || !(await isOnline())) {
            return localTasks
        }

        try {
            const { data: remoteTasks, error } = await supabase
                .from('tasks')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })

            if (error) {
                console.warn('Supabase tasks fetch failed:', error.message || error)
                return localTasks
            }

            // Merge: server tasks + local-only tasks
            const mergedTasks = [...(remoteTasks || [])]
            const remoteIds = new Set(remoteTasks?.map(t => t.id) || [])

            // Add local tasks that don't exist on server
            localTasks.forEach(localTask => {
                if (!remoteIds.has(localTask.id)) {
                    mergedTasks.push({ ...localTask, sync_status: 'pending' as SyncStatus })
                }
            })

            // Update localStorage with merged data
            storage.saveTasks(mergedTasks)
            return mergedTasks
        } catch (err) {
            console.error('Failed to fetch tasks from Supabase:', err)
            return localTasks
        }
    },

    /**
     * Add a new task
     */
    async addTask(taskInput: Omit<TaskInput, 'user_id' | 'is_completed'>): Promise<Task> {
        const userId = await getCurrentUserId()

        // Create task object
        const newTask: Task = {
            id: crypto.randomUUID(),
            user_id: userId || undefined,
            title: taskInput.title,
            description: taskInput.description,
            is_completed: false,
            due_date: taskInput.due_date,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            sync_status: 'pending'
        }

        // Save to localStorage immediately (optimistic update)
        const localTask = storage.addTask({
            title: newTask.title,
            description: newTask.description,
            is_completed: false,
            due_date: newTask.due_date,
            updated_at: newTask.updated_at
        })

        // Try to sync to Supabase
        if (userId && await isOnline()) {
            try {
                const { data, error } = await supabase
                    .from('tasks')
                    .insert({
                        id: newTask.id,
                        user_id: userId,
                        title: newTask.title,
                        description: newTask.description,
                        is_completed: false,
                        due_date: newTask.due_date
                    })
                    .select()
                    .single()

                if (error) {
                    console.warn('Supabase addTask failed:', error.message || error)
                    addToOfflineQueue({ type: 'create', entity: 'task', data: newTask })
                    return { ...localTask, sync_status: 'pending' }
                }

                // Update localStorage with server version
                if (data) {
                    storage.updateTask(localTask.id, { ...data, sync_status: 'synced' })
                    return { ...data, sync_status: 'synced' }
                }
            } catch (err) {
                console.error('Failed to add task to Supabase:', err)
                addToOfflineQueue({ type: 'create', entity: 'task', data: newTask })
            }
        } else {
            addToOfflineQueue({ type: 'create', entity: 'task', data: newTask })
        }

        return { ...localTask, sync_status: 'pending' }
    },

    /**
     * Update an existing task
     */
    async updateTask(id: string, updates: Partial<Task>): Promise<void> {
        const userId = await getCurrentUserId()

        // Update localStorage immediately
        storage.updateTask(id, updates)

        // Try to sync to Supabase
        if (userId && await isOnline()) {
            try {
                const { error } = await supabase
                    .from('tasks')
                    .update(updates)
                    .eq('id', id)
                    .eq('user_id', userId)

                if (error) {
                    console.warn('Supabase updateTask failed:', error.message || error)
                    addToOfflineQueue({ type: 'update', entity: 'task', data: { id, ...updates } })
                    storage.updateTask(id, { sync_status: 'pending' })
                    return
                }

                // Mark as synced
                storage.updateTask(id, { sync_status: 'synced' })
            } catch (err) {
                console.error('Failed to update task in Supabase:', err)
                addToOfflineQueue({ type: 'update', entity: 'task', data: { id, ...updates } })
                storage.updateTask(id, { sync_status: 'pending' })
            }
        } else {
            addToOfflineQueue({ type: 'update', entity: 'task', data: { id, ...updates } })
            storage.updateTask(id, { sync_status: 'pending' })
        }

        // Debounced sync
        debouncedSync(() => this.syncTasks())
    },

    /**
     * Delete a task
     */
    async deleteTask(id: string): Promise<void> {
        const userId = await getCurrentUserId()

        // Delete from localStorage immediately
        storage.deleteTask(id)

        // Try to delete from Supabase
        if (userId && await isOnline()) {
            try {
                const { error } = await supabase
                    .from('tasks')
                    .delete()
                    .eq('id', id)
                    .eq('user_id', userId)

                if (error) {
                    console.warn('Supabase deleteTask failed:', error.message || error)
                    addToOfflineQueue({ type: 'delete', entity: 'task', data: { id } })
                    return
                }
            } catch (err) {
                console.error('Failed to delete task from Supabase:', err)
                addToOfflineQueue({ type: 'delete', entity: 'task', data: { id } })
            }
        } else {
            addToOfflineQueue({ type: 'delete', entity: 'task', data: { id } })
        }
    },

    /**
     * Sync tasks between localStorage and Supabase
     */
    async syncTasks(): Promise<void> {
        if (isSyncing) return
        isSyncing = true
        setSyncState({ status: 'syncing' })

        try {
            await this.getTasks() // This merges and updates localStorage
            setSyncState({ status: 'idle', lastSync: new Date().toISOString() })
        } catch (err) {
            console.error('Task sync failed:', err)
            setSyncState({ status: 'error', errorMessage: String(err) })
        } finally {
            isSyncing = false
        }
    },

    // ============================================================================
    // SESSION OPERATIONS
    // ============================================================================
    /**
     * Add a completed focus session
     */
    async addSession(durationMinutes: number): Promise<Session> {
        const userId = await getCurrentUserId()

        // Save to localStorage immediately
        const localSession = storage.addSession(durationMinutes)

        // Try to sync to Supabase
        if (userId && await isOnline()) {
            try {
                const { data, error } = await supabase
                    .from('focus_sessions')
                    .insert({
                        user_id: userId,
                        duration_minutes: durationMinutes,
                        completed_at: localSession.completed_at
                    })
                    .select()
                    .single()

                if (error) {
                    console.warn('Supabase addSession failed:', error.message || error)
                    addToOfflineQueue({
                        type: 'create',
                        entity: 'session',
                        data: { duration_minutes: durationMinutes, completed_at: localSession.completed_at }
                    })
                    return { ...localSession, sync_status: 'pending' }
                }

                return { ...data, sync_status: 'synced' }
            } catch (err) {
                console.error('Failed to add session to Supabase:', err)
                addToOfflineQueue({
                    type: 'create',
                    entity: 'session',
                    data: { duration_minutes: durationMinutes, completed_at: localSession.completed_at }
                })
            }
        } else {
            addToOfflineQueue({
                type: 'create',
                entity: 'session',
                data: { duration_minutes: durationMinutes, completed_at: localSession.completed_at }
            })
        }

        return { ...localSession, sync_status: 'pending' }
    },

    /**
     * Get focus sessions
     */
    async getSessions(limit: number = 50): Promise<Session[]> {
        const userId = await getCurrentUserId()
        const localSessions = storage.getSessions()

        if (!userId || !(await isOnline())) {
            return localSessions.slice(0, limit)
        }

        try {
            const { data: remoteSessions, error } = await supabase
                .from('focus_sessions')
                .select('*')
                .eq('user_id', userId)
                .order('completed_at', { ascending: false })
                .limit(limit)

            if (error) {
                console.warn('Supabase fetch failed (Normal if tables not created):', error.message || error)
                return localSessions.slice(0, limit)
            }

            return remoteSessions || localSessions
        } catch (err) {
            console.error('Failed to fetch sessions from Supabase:', err)
            console.log('Using local sessions instead. This is normal if database tables are not set up yet.')
            return localSessions.slice(0, limit)
        }
    },

    // ============================================================================
    // SYNC MANAGEMENT
    // ============================================================================
    /**
     * Sync all data (profile, tasks, sessions)
     */
    async syncAll(): Promise<void> {
        if (!(await isOnline())) {
            console.log('Offline, skipping sync')
            return
        }

        setSyncState({ status: 'syncing' })

        try {
            // Process offline queue first
            await this.processOfflineQueue()

            // Sync all entities
            await Promise.all([
                this.getProfile(),
                this.syncTasks(),
                this.getSessions()
            ])

            setSyncState({
                status: 'idle',
                lastSync: new Date().toISOString(),
                errorMessage: undefined
            })
        } catch (err) {
            console.error('Sync failed:', err)
            setSyncState({ status: 'error', errorMessage: String(err) })
        }
    },

    /**
     * Process offline queue (retry failed operations)
     */
    async processOfflineQueue(): Promise<void> {
        const queue = getOfflineQueue()
        const userId = await getCurrentUserId()

        if (!userId || queue.length === 0) return

        for (const operation of queue) {
            if (operation.retries >= MAX_RETRIES) {
                console.error('Max retries reached for operation:', operation)
                removeFromOfflineQueue(operation.id)
                continue
            }

            try {
                switch (operation.entity) {
                    case 'task':
                        await this.retryTaskOperation(operation, userId)
                        break
                    case 'session':
                        await this.retrySessionOperation(operation, userId)
                        break
                    case 'profile':
                        await this.retryProfileOperation(operation, userId)
                        break
                }

                removeFromOfflineQueue(operation.id)
            } catch (err) {
                console.error('Failed to process operation:', operation, err)
                // Increment retry count
                const updatedQueue = getOfflineQueue().map(op =>
                    op.id === operation.id ? { ...op, retries: op.retries + 1 } : op
                )
                localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(updatedQueue))
            }
        }
    },

    async retryTaskOperation(operation: SyncOperation, userId: string): Promise<void> {
        const data = operation.data as Task & { id: string }

        switch (operation.type) {
            case 'create':
                await supabase.from('tasks').insert({ ...data, user_id: userId })
                break
            case 'update':
                await supabase.from('tasks').update(data).eq('id', data.id).eq('user_id', userId)
                break
            case 'delete':
                await supabase.from('tasks').delete().eq('id', data.id).eq('user_id', userId)
                break
        }
    },

    async retrySessionOperation(operation: SyncOperation, userId: string): Promise<void> {
        const data = operation.data as SessionInput

        if (operation.type === 'create') {
            await supabase.from('focus_sessions').insert({ ...data, user_id: userId })
        }
    },

    async retryProfileOperation(operation: SyncOperation, userId: string): Promise<void> {
        const data = operation.data as Partial<UserProfile>

        if (operation.type === 'update') {
            await supabase.from('profiles').update(data).eq('id', userId)
        }
    },

    /**
     * Get current sync status
     */
    getSyncStatus(): SyncState {
        return getSyncState()
    }
}

// ============================================================================
// AUTO-SYNC ON NETWORK EVENTS
// ============================================================================
if (typeof window !== 'undefined') {
    // Sync when coming back online
    window.addEventListener('online', () => {
        console.log('Network restored, syncing...')
        hybridStorage.syncAll().catch(console.error)
    })

    // Sync when window regains focus
    window.addEventListener('focus', () => {
        const lastSync = getSyncState().lastSync
        const now = Date.now()
        const fiveMinutes = 5 * 60 * 1000

        // Only sync if last sync was more than 5 minutes ago
        if (!lastSync || now - new Date(lastSync).getTime() > fiveMinutes) {
            hybridStorage.syncAll().catch(console.error)
        }
    })
}
