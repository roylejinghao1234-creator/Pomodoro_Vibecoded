'use client'

import { useEffect, useState, useCallback } from 'react'
import { TaskItem } from './TaskItem'
import { AddTask } from './AddTask'
import { storage, Task } from '@/lib/storage'

export default function TaskList() {
    const [tasks, setTasks] = useState<Task[]>([])

    const refreshTasks = useCallback(() => {
        setTasks(storage.getTasks())
    }, [])

    useEffect(() => {
        // eslint-disable-next-line
        refreshTasks()

        // Listen for storage events (sync across tabs/components)
        const handleStorageChange = () => refreshTasks()
        window.addEventListener('storage', handleStorageChange)
        return () => window.removeEventListener('storage', handleStorageChange)
    }, [refreshTasks])

    const handleAddTask = async (title: string, description: string, dueDate: string | null) => {
        storage.addTask({
            title,
            description: description || undefined,
            due_date: dueDate || undefined,
            is_completed: false
        })
        refreshTasks()
    }

    const handleToggleTask = async (id: string, isCompleted: boolean) => {
        storage.updateTask(id, { is_completed: isCompleted })
        refreshTasks()
    }

    const handleDeleteTask = async (id: string) => {
        storage.deleteTask(id)
        refreshTasks()
    }

    return (
        <div className="space-y-4">
            <AddTask onAdd={handleAddTask} />

            <div className="space-y-3 mt-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-secondary">
                {tasks.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>No tasks yet. Clear your mind and add one.</p>
                    </div>
                ) : (
                    tasks.map(task => (
                        <TaskItem
                            key={task.id}
                            task={task}
                            onToggle={handleToggleTask}
                            onDelete={handleDeleteTask}
                        />
                    ))
                )}
            </div>
        </div>
    )
}
