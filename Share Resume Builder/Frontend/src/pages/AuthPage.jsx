import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { HiOutlineEnvelope, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeSlash } from 'react-icons/hi2'
import { FcGoogle } from 'react-icons/fc'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import './AuthPage.css'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPage() {
    const navigate = useNavigate()
    const { signUp, signIn, signInWithGoogle } = useAuth()
    const [isLogin, setIsLogin] = useState(true)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPw, setShowPw] = useState(false)
    const [showCpw, setShowCpw] = useState(false)
    const [loading, setLoading] = useState(false)
    const [errors, setErrors] = useState({})

    const validate = () => {
        const e = {}
        if (!email.trim()) e.email = 'Email is required'
        else if (!emailRegex.test(email)) e.email = 'Invalid email format'
        if (!password) e.password = 'Password is required'
        else if (password.length < 6) e.password = 'At least 6 characters'
        if (!isLogin) {
            if (!confirmPassword) e.confirm = 'Confirm your password'
            else if (password !== confirmPassword) e.confirm = 'Passwords do not match'
        }
        setErrors(e)
        return Object.keys(e).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!validate()) return
        setLoading(true)
        try {
            if (isLogin) {
                await signIn(email, password)
                toast.success('Welcome back!')
                navigate('/dashboard')
            } else {
                await signUp(email, password)
                toast.success('Account created! Check your email to verify.')
            }
        } catch (err) {
            const msg = err.message || 'Authentication failed'
            if (msg.includes('Invalid login')) setErrors({ password: 'Wrong email or password' })
            else if (msg.includes('already registered')) setErrors({ email: 'Email already registered' })
            else toast.error(msg)
        } finally { setLoading(false) }
    }

    const handleGoogle = async () => {
        try { await signInWithGoogle() }
        catch (err) { toast.error(err.message || 'Google sign-in failed') }
    }

    const toggleMode = () => { setIsLogin(!isLogin); setConfirmPassword(''); setErrors({}) }

    return (
        <div className="page auth-page">
            <motion.div className="auth-card glass-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <h2 className="auth-title">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
                <p className="auth-subtitle">{isLogin ? 'Log in to access your resumes' : 'Sign up to start building resumes'}</p>

                <button className="google-btn" onClick={handleGoogle} type="button">
                    <FcGoogle size={22} />
                    <span>Continue with Google</span>
                </button>

                <div className="auth-divider"><span>or</span></div>

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    <div className={`field ${errors.email ? 'has-error' : ''}`}>
                        <label><HiOutlineEnvelope /> Email</label>
                        <input className="input-field" type="email" placeholder="you@example.com" value={email} onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })) }} />
                        {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>

                    <div className={`field ${errors.password ? 'has-error' : ''}`}>
                        <label><HiOutlineLockClosed /> Password</label>
                        <div className="pw-wrapper">
                            <input className="input-field" type={showPw ? 'text' : 'password'} placeholder="••••••••" value={password} onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })) }} />
                            <button type="button" className="pw-eye" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
                                {showPw ? <HiOutlineEyeSlash /> : <HiOutlineEye />}
                            </button>
                        </div>
                        {errors.password && <span className="field-error">{errors.password}</span>}
                    </div>

                    {!isLogin && (
                        <motion.div className={`field ${errors.confirm ? 'has-error' : ''}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                            <label><HiOutlineLockClosed /> Confirm Password</label>
                            <div className="pw-wrapper">
                                <input className="input-field" type={showCpw ? 'text' : 'password'} placeholder="••••••••" value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setErrors(p => ({ ...p, confirm: '' })) }} />
                                <button type="button" className="pw-eye" onClick={() => setShowCpw(!showCpw)} tabIndex={-1}>
                                    {showCpw ? <HiOutlineEyeSlash /> : <HiOutlineEye />}
                                </button>
                            </div>
                            {errors.confirm && <span className="field-error">{errors.confirm}</span>}
                        </motion.div>
                    )}

                    <button className="btn-primary auth-submit" type="submit" disabled={loading}>
                        {loading ? <span className="spinner" /> : isLogin ? 'Log In' : 'Sign Up'}
                    </button>
                </form>

                <p className="auth-toggle">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={toggleMode}>{isLogin ? 'Sign Up' : 'Log In'}</button>
                </p>
            </motion.div>
        </div>
    )
}
