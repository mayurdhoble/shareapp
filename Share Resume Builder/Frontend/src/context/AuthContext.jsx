import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { getMyProfile, getProfileByEmail } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [session, setSession] = useState(null)
    const [loading, setLoading] = useState(true)
    const [profileId, setProfileId] = useState(null)
    const [hasProfile, setHasProfile] = useState(false)

    const loadProfile = async (currentUser = null) => {
        const u = currentUser || user
        if (!u) return false

        // Try 1: JWT-based /api/me/profile (works if JWT secret is configured)
        try {
            const data = await getMyProfile()
            if (data && data.exists !== false && data.id) {
                _cacheProfile(data)
                return true
            }
        } catch {
            // JWT not configured — try email fallback
        }

        // Try 2: Email-based lookup (always works, no JWT needed)
        if (u.email) {
            try {
                const data = await getProfileByEmail(u.email)
                if (data && data.id) {
                    _cacheProfile(data)
                    return true
                }
            } catch {
                // No profile found by email either
            }
        }

        // Try 3: localStorage fallback
        const localId = localStorage.getItem('resumeforge_profile_id')
        const localProfile = localStorage.getItem('resumeforge_profile')
        if (localId && localProfile) {
            setProfileId(Number(localId))
            setHasProfile(true)
            return true
        }

        setProfileId(null)
        setHasProfile(false)
        return false
    }

    const _cacheProfile = (data) => {
        setProfileId(data.id)
        setHasProfile(true)
        localStorage.setItem('resumeforge_profile', JSON.stringify({
            fullName: data.full_name || '',
            email: data.email || '',
            phone: data.phone || '',
            location: data.location || '',
            linkedin: data.linkedin || '',
            github: data.github || '',
            portfolio: data.portfolio || '',
            education: data.education || [],
            experience: data.experience || [],
            projects: data.projects || [],
            skills: data.skills || '',
        }))
        localStorage.setItem('resumeforge_profile_id', data.id)
    }

    const setProfileDirect = (id) => {
        setProfileId(id)
        setHasProfile(true)
        localStorage.setItem('resumeforge_profile_id', id)
    }

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session)
            setUser(session?.user ?? null)
            setLoading(false)
        })

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session)
            setUser(session?.user ?? null)
        })

        return () => subscription.unsubscribe()
    }, [])

    // When user changes, load their profile
    useEffect(() => {
        if (user) {
            loadProfile(user)
        } else {
            setProfileId(null)
            setHasProfile(false)
        }
    }, [user])

    const signUp = async (email, password) => {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        return data
    }

    const signIn = async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        return data
    }

    const signInWithGoogle = async () => {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: window.location.origin + '/dashboard' }
        })
        if (error) throw error
        return data
    }

    const signOut = async () => {
        await supabase.auth.signOut()
        localStorage.removeItem('resumeforge_profile')
        localStorage.removeItem('resumeforge_profile_id')
        localStorage.removeItem('resumeforge_jd')
        localStorage.removeItem('resumeforge_generated')
        localStorage.removeItem('resumeforge_resume_id')
        localStorage.removeItem('resumeforge_cover_letter')
        localStorage.removeItem('resumeforge_cold_email')
        setProfileId(null)
        setHasProfile(false)
    }

    return (
        <AuthContext.Provider value={{
            user, session, loading,
            profileId, hasProfile, loadProfile, setProfileDirect,
            signUp, signIn, signInWithGoogle, signOut
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)
