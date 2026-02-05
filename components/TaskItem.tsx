'use client'

import { useState } from 'react'
import { Check, Trash2, Calendar, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

interface Task {
    id: string
    title: string
    description?: string
    is_completed: boolean
    due_date?: string
}

interface TaskItemProps {
    task: Task
    onToggle: (id: string, isCompleted: boolean) => void
    onDelete: (id: string) => void
}

export function TaskItem({ task, onToggle, onDelete }: TaskItemProps) {
    const [isHovered, setIsHovered] = useState(false)

    return (
        <div
            className={cn(
                "group flex items-start gap-3 p-4 rounded-lg border transition-all duration-300",
                task.is_completed
                    ? "bg-secondary/10 border-transparent opacity-75"
                    : "bg-card border-border hover:shadow-md hover:border-primary/30"
            )}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <button
                onClick={() => onToggle(task.id, !task.is_completed)}
                className={cn(
                    "mt-1 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    task.is_completed
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-muted-foreground hover:border-primary"
                )}
            >
                {task.is_completed && <Check className="w-3 h-3" />}
            </button>

            <div className="flex-1 min-w-0">
                <h3 className={cn(
                    "font-medium leading-tight truncate transition-all",
                    task.is_completed && "line-through text-muted-foreground"
                )}>
                    {task.title}
                </h3>
                {task.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {task.description}
                    </p>
                )}
                {task.due_date && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(task.due_date), 'PPP')}
                    </div>
                )}
            </div>

            <button
                onClick={() => onDelete(task.id)}
                className={cn(
                    "p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-all opacity-0",
                    (isHovered || window.matchMedia('(hover: none)').matches) && "opacity-100"
                )}
                title="Delete task"
            >
                <Trash2 className="w-4 h-4" />
            </button>
        </div>
    )
}
