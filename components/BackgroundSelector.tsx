'use client'

import { useState, useRef } from 'react'
import { Image as ImageIcon, Upload, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { storage } from '@/lib/storage'

export const PRESETS = [
    { id: 'zen-1', url: 'https://images.unsplash.com/photo-1528353518132-131198f9a93e?q=80&w=2070&auto=format&fit=crop', name: 'Default' },
    { id: 'zen-2', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2073&auto=format&fit=crop', name: 'Calm Beach' },
    { id: 'zen-3', url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=2076&auto=format&fit=crop', name: 'Sakura Petals' },
    { id: 'zen-4', url: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?q=80&w=2070&auto=format&fit=crop', name: 'Morning Glow' },
]

interface BackgroundSelectorProps {
    currentBg: string | null
    onSelect: (type: 'preset' | 'custom', value: string) => void
}

export default function BackgroundSelector({ currentBg, onSelect }: BackgroundSelectorProps) {
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const reader = new FileReader()
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                onSelect('custom', reader.result)
                storage.updatePreferences({ bgType: 'custom', bgValue: reader.result })
            }
        }
        reader.readAsDataURL(file)
    }

    const handlePresetSelect = (preset: typeof PRESETS[0]) => {
        onSelect('preset', preset.url)
        storage.updatePreferences({ bgType: 'preset', bgValue: preset.url })
    }

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-medium mb-2">Choose Background</h3>

            <div className="grid grid-cols-2 gap-3">
                {PRESETS.map(preset => (
                    <button
                        key={preset.id}
                        onClick={() => handlePresetSelect(preset)}
                        className={cn(
                            "relative aspect-video rounded-lg overflow-hidden border-2 transition-all hover:opacity-90 group",
                            currentBg === preset.url ? "border-white/80 shadow-md scale-[1.02]" : "border-transparent opacity-80 hover:opacity-100"
                        )}
                    >
                        <img src={preset.url} alt={preset.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />

                        {/* Only show label for non-default options, or if hovered? 
                            User said: "remove the default text on the default image"
                            I will remove text for 'Default' specifically.
                        */}
                        {preset.name !== 'Default' && (
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                <span className="text-white text-xs font-bold shadow-sm">{preset.name}</span>
                            </div>
                        )}

                        {currentBg === preset.url && (
                            <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-0.5">
                                <Check className="w-3 h-3" />
                            </div>
                        )}
                    </button>
                ))}
            </div>

            <div className="mt-4">
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 p-3 border-2 border-dashed border-muted-foreground/30 rounded-lg hover:bg-secondary/20 transition-colors text-muted-foreground hover:text-foreground"
                >
                    <Upload className="w-4 h-4" />
                    <span>Upload Custom Image</span>
                </button>
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileUpload}
                />
            </div>
        </div>
    )
}
