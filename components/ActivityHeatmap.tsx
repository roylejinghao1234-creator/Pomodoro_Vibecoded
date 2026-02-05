'use client'

import { useEffect, useState } from 'react'
import { subDays, format, eachDayOfInterval } from 'date-fns'
import { cn } from '@/lib/utils'
import { storage } from '@/lib/storage'

export default function ActivityHeatmap() {
    const [activityData, setActivityData] = useState<Record<string, number>>({})
    const [totalPoints, setTotalPoints] = useState(0)

    useEffect(() => {
        const loadData = () => {
            const profile = storage.getProfile()
            if (profile) setTotalPoints(profile.points)

            const tasks = storage.getTasks()
            const sessions = storage.getSessions()

            const counts: Record<string, number> = {}

            tasks.forEach((t) => {
                const date = format(new Date(t.created_at), 'yyyy-MM-dd')
                counts[date] = (counts[date] || 0) + 1
            })

            sessions.forEach((s) => {
                const date = format(new Date(s.completed_at), 'yyyy-MM-dd')
                counts[date] = (counts[date] || 0) + 1
            })

            setActivityData(counts)
        }

        loadData()

        // Custom event or poll could be used here for real-time updates inside same tab
        // For simplicity, just load on mount and when window gets focus
        window.addEventListener('focus', loadData)
        return () => window.removeEventListener('focus', loadData)
    }, [])

    const days = eachDayOfInterval({
        start: subDays(new Date(), 90),
        end: new Date()
    })

    const weeks: Date[][] = []
    let currentWeek: Date[] = []

    days.forEach((day) => {
        if (currentWeek.length === 7) {
            weeks.push(currentWeek)
            currentWeek = []
        }
        currentWeek.push(day)
    })
    if (currentWeek.length > 0) weeks.push(currentWeek)


    return (
        <div className="space-y-4">
            <div className="flex justify-between items-end mb-2">
                <div>
                    <div className="text-sm text-muted-foreground">Focus Points</div>
                    <div className="text-3xl font-bold text-accent">{totalPoints}</div>
                </div>
                <div className="text-xs text-muted-foreground">
                    Last 3 months
                </div>
            </div>

            <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-hide">
                {weeks.map((week, wIndex) => (
                    <div key={wIndex} className="flex flex-col gap-1">
                        {week.map((day) => {
                            const dateStr = format(day, 'yyyy-MM-dd')
                            const count = activityData[dateStr] || 0

                            return (
                                <div
                                    key={dateStr}
                                    title={`${dateStr}: ${count} activities`}
                                    className={cn(
                                        "w-3 h-3 rounded-sm transition-colors",
                                        count === 0 ? "bg-secondary border border-border/50" :
                                            count < 3 ? "bg-primary/40" :
                                                count < 6 ? "bg-primary/70" :
                                                    "bg-primary"
                                    )}
                                />
                            )
                        })}
                    </div>
                ))}
            </div>

            <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Level {Math.floor(totalPoints / 100) + 1}</span>
                    <span>{100 - (totalPoints % 100)} pts to next level</span>
                </div>
                <div className="w-full bg-secondary/30 h-1.5 rounded-full overflow-hidden">
                    <div
                        className="bg-accent h-full transition-all duration-500"
                        style={{ width: `${totalPoints % 100}%` }}
                    ></div>
                </div>
            </div>
        </div>
    )
}
