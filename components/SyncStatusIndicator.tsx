'use client'

import { useEffect } from 'react'
import { useSyncStatus } from '@/hooks/useHybridStorage'
import { Cloud, CloudOff, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SyncStatusIndicator() {
    const { syncState, isOnline, syncAll, isSyncing, hasPendingOperations } = useSyncStatus()

    // Auto-sync on mount
    useEffect(() => {
        if (isOnline) {
            syncAll()
        }
    }, [isOnline, syncAll])

    const getStatusIcon = () => {
        if (!isOnline) {
            return <CloudOff className="w-4 h-4 text-red-400" />
        }
        if (isSyncing) {
            return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />
        }
        if (syncState.status === 'error') {
            return <AlertCircle className="w-4 h-4 text-orange-400" />
        }
        if (hasPendingOperations) {
            return <Cloud className="w-4 h-4 text-yellow-400" />
        }
        return <CheckCircle2 className="w-4 h-4 text-green-400" />
    }

    const getStatusText = () => {
        if (!isOnline) return 'Offline'
        if (isSyncing) return 'Syncing...'
        if (syncState.status === 'error') return 'Sync Error'
        if (hasPendingOperations) return `${syncState.pendingOperations} pending`
        return 'Synced'
    }

    const getStatusColor = () => {
        if (!isOnline) return 'bg-red-500/10 border-red-500/20'
        if (isSyncing) return 'bg-blue-500/10 border-blue-500/20'
        if (syncState.status === 'error') return 'bg-orange-500/10 border-orange-500/20'
        if (hasPendingOperations) return 'bg-yellow-500/10 border-yellow-500/20'
        return 'bg-green-500/10 border-green-500/20'
    }

    return (
        <div className="fixed top-4 right-4 z-50">
            <button
                onClick={() => isOnline && syncAll()}
                disabled={isSyncing || !isOnline}
                className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-full border backdrop-blur-md transition-all",
                    getStatusColor(),
                    "hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed",
                    "text-xs font-medium text-white/90"
                )}
                title={syncState.errorMessage || getStatusText()}
            >
                {getStatusIcon()}
                <span>{getStatusText()}</span>
            </button>
        </div>
    )
}
