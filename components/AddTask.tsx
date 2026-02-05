'use client'

import { useState } from 'react'
import { Plus, X, Calendar as CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AddTaskProps {
    onAdd: (title: string, description: string, dueDate: string | null) => Promise<void>
}

export function AddTask({ onAdd }: AddTaskProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [dueDate, setDueDate] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        setLoading(true)
        await onAdd(title, description, dueDate || null)
        setLoading(false)
        resetForm()
    }

    const resetForm = () => {
        setTitle('')
        setDescription('')
        setDueDate('')
        setIsExpanded(false)
    }

    if (!isExpanded) {
        return (
            <button
                onClick={() => setIsExpanded(true)}
                className="w-full py-3 px-4 rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary hover:text-primary flex items-center justify-center gap-2 transition-all group"
            >
                <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                Add New Task
            </button>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="bg-card p-4 rounded-lg border border-border shadow-sm animate-accordion-down">
            <div className="flex justify-between items-start mb-4">
                <input
                    type="text"
                    placeholder="What needs to be done?"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-transparent text-lg font-medium placeholder:text-muted-foreground/50 outline-none w-full"
                    autoFocus
                />
                <button
                    type="button"
                    onClick={resetForm}
                    className="text-muted-foreground hover:text-foreground"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            <textarea
                placeholder="Add details (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-secondary/10 p-2 rounded-md text-sm outline-none resize-none mb-4 focus:ring-1 focus:ring-ring"
                rows={2}
            />

            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <button type="button" className={cn("flex items-center gap-1.5 text-xs px-2 py-1 rounded-md border transition-colors", dueDate ? "bg-primary/10 border-primary text-primary" : "border-input text-muted-foreground hover:bg-secondary")}>
                            <CalendarIcon className="w-3.5 h-3.5" />
                            {dueDate || "Set Date"}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading || !title.trim()}
                    className="bg-primary text-primary-foreground px-4 py-1.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                    {loading ? 'Adding...' : 'Add Task'}
                </button>
            </div>
        </form>
    )
}
