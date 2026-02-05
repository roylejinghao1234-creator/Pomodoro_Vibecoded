'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

export default function AuthForm() {
    const [loading, setLoading] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            if (mode === 'signup') {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                        },
                    },
                })
                if (error) throw error
                alert('Check your email for the confirmation link!')
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                })
                if (error) throw error
                router.push('/')
                router.refresh()
            }
        } catch (error) {
            // @ts-expect-error - Error type is unknown in catch block
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="w-full max-w-md p-8 bg-card rounded-lg shadow-lg border border-border">
            <h2 className="text-2xl font-semibold text-center mb-6 text-primary">
                {mode === 'login' ? 'Welcome Back' : 'Join Zen Focus'}
            </h2>

            <form onSubmit={handleAuth} className="space-y-4">
                {mode === 'signup' && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Full Name</label>
                        <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="w-full p-2 rounded-md bg-secondary/20 border border-input focus:ring-2 focus:ring-ring outline-none transition-all"
                            required
                        />
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full p-2 rounded-md bg-secondary/20 border border-input focus:ring-2 focus:ring-ring outline-none transition-all"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Password</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full p-2 rounded-md bg-secondary/20 border border-input focus:ring-2 focus:ring-ring outline-none transition-all"
                        required
                        minLength={6}
                    />
                </div>

                {error && (
                    <div className="text-destructive text-sm text-center bg-destructive/10 p-2 rounded">
                        {error}
                    </div>
                )}

                <button
                    disabled={loading}
                    className={cn(
                        "w-full py-2 px-4 rounded-md text-white font-medium transition-all",
                        "bg-primary hover:bg-primary/90 active:scale-95",
                        loading && "opacity-50 cursor-not-allowed"
                    )}
                >
                    {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
                </button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
                {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
                <button
                    onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                    className="text-primary hover:underline font-medium"
                >
                    {mode === 'login' ? 'Sign Up' : 'Sign In'}
                </button>
            </div>
        </div>
    )
}
