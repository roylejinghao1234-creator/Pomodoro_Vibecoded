// ============================================================================
// Type Definitions for Zen Focus App
// ============================================================================

// ============================================================================
// USER PROFILE
// ============================================================================
export interface UserProfile {
    id: string
    name: string
    points: number
    level: number
    preferences?: UserPreferences
    created_at: string
    updated_at: string
}

export interface UserPreferences {
    bgType: 'color' | 'preset' | 'custom'
    bgValue: string // CSS color, preset ID, or dataURL
    soundEnabled?: boolean
    notificationsEnabled?: boolean
}

// ============================================================================
// TASKS
// ============================================================================
export interface Task {
    id: string
    user_id?: string // Optional for localStorage-only tasks
    title: string
    description?: string
    is_completed: boolean
    due_date?: string // ISO date string
    created_at: string
    updated_at: string
    sync_status?: SyncStatus // Client-side only, not stored in DB
}

export type TaskInput = Omit<Task, 'id' | 'created_at' | 'updated_at' | 'sync_status'>

// ============================================================================
export interface Session {
    id: string
    user_id?: string // Optional for localStorage-only sessions
    duration_minutes: number
    completed_at: string // ISO timestamp
    created_at: string
    sync_status?: SyncStatus // Client-side only
}

export type SessionInput = Omit<Session, 'id' | 'created_at' | 'sync_status'>

// ============================================================================
// SYNC MANAGEMENT
// ============================================================================
export type SyncStatus = 'synced' | 'pending' | 'error' | 'local-only'

export interface SyncOperation {
    id: string
    type: 'create' | 'update' | 'delete'
    entity: 'task' | 'session' | 'profile'
    data: unknown
    timestamp: string
    retries: number
}

export interface SyncState {
    lastSync: string | null // ISO timestamp
    status: 'idle' | 'syncing' | 'error'
    pendingOperations: number
    errorMessage?: string
}

// ============================================================================
// STORAGE RESPONSES
// ============================================================================
export interface StorageResponse<T> {
    data: T | null
    error: Error | null
    fromCache: boolean
}

// ============================================================================
// AUTHENTICATION
// ============================================================================
export interface AuthUser {
    id: string
    email: string
    name?: string
}

export interface AuthState {
    user: AuthUser | null
    isAuthenticated: boolean
    isLoading: boolean
}
