import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { HiOutlineDocumentText, HiOutlineBuildingOffice2, HiOutlineSparkles, HiOutlineBolt, HiOutlineEnvelope, HiOutlineChatBubbleLeftRight, HiOutlineLockClosed, HiOutlineCheckCircle, HiOutlineXMark } from 'react-icons/hi2'
import toast from 'react-hot-toast'
import { generateResume, getUsage, createPaymentOrder, verifyPayment } from '../api'
import { useAuth } from '../context/AuthContext'
import './JDInput.css'

export default function JDInput() {
    const navigate = useNavigate()
    const { profileId, hasProfile } = useAuth()
    const [company, setCompany] = useState('')
    const [role, setRole] = useState('')
    const [jd, setJd] = useState('')
    const [coverLetter, setCoverLetter] = useState(false)
    const [coldEmail, setColdEmail] = useState(false)
    const [processing, setProcessing] = useState(false)
    const [usage, setUsage] = useState(null)
    const [showPaywall, setShowPaywall] = useState(false)
    const [paying, setPaying] = useState(false)

    // Load usage on mount
    useEffect(() => {
        if (profileId) {
            getUsage(profileId).then(setUsage).catch(() => { })
        }
    }, [profileId])

    const handleGenerate = async () => {
        if (!jd.trim()) { toast.error('Please paste a Job Description'); return }
        if (!hasProfile || !profileId) {
            toast.error('Please create your profile first')
            navigate('/profile')
            return
        }

        // Check usage limit
        if (usage && !usage.can_generate) {
            setShowPaywall(true)
            return
        }

        localStorage.setItem('resumeforge_jd', JSON.stringify({ company, role, jd }))
        setProcessing(true)

        try {
            const res = await generateResume(profileId, company, role, jd, { coverLetter, coldEmail })
            localStorage.setItem('resumeforge_resume_id', res.resume_id)
            localStorage.setItem('resumeforge_generated', JSON.stringify(res.content))
            if (res.cover_letter) localStorage.setItem('resumeforge_cover_letter', res.cover_letter)
            if (res.cold_email) localStorage.setItem('resumeforge_cold_email', res.cold_email)
            toast.success('AI resume generated!')
            navigate('/preview')
        } catch (err) {
            if (err.status === 402) {
                // Refresh usage and show paywall
                const u = await getUsage(profileId)
                setUsage(u)
                setShowPaywall(true)
            } else {
                toast.error(err.message || 'Generation failed. Check backend & API key.')
            }
            setProcessing(false)
        }
    }

    const handlePayment = async (plan) => {
        setPaying(true)
        try {
            const order = await createPaymentOrder(profileId, plan)
            const options = {
                key: order.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: 'ResumeForge',
                description: order.label,
                order_id: order.order_id,
                handler: async (response) => {
                    try {
                        await verifyPayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        })
                        toast.success('Payment successful! Credits added.')
                        const u = await getUsage(profileId)
                        setUsage(u)
                        setShowPaywall(false)
                    } catch (e) {
                        toast.error('Payment verification failed. Contact support.')
                    }
                    setPaying(false)
                },
                modal: { ondismiss: () => setPaying(false) },
                prefill: {},
                theme: { color: '#6366f1' },
            }
            const rzp = new window.Razorpay(options)
            rzp.open()
        } catch (err) {
            toast.error(err.message || 'Could not initiate payment')
            setPaying(false)
        }
    }

    return (
        <div className="page jd-page">
            <div className="container jd-layout">
                <motion.div className="jd-header" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                    <h1 className="section-title">Generate Your Resume</h1>
                    <p className="section-subtitle">Paste the Job Description and let AI craft the perfect resume for you.</p>
                    {usage && (
                        <div className="usage-badge">
                            <span className={usage.remaining <= 0 ? 'usage-zero' : ''}>{usage.remaining}</span> / {usage.limit} resumes remaining
                        </div>
                    )}
                </motion.div>

                <motion.div className="jd-form glass-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
                    <div className="jd-form-grid">
                        <div className="field">
                            <label><HiOutlineBuildingOffice2 /> Target Company</label>
                            <input className="input-field" placeholder="e.g. Zomato, Google, Razorpay..." value={company} onChange={e => setCompany(e.target.value)} />
                        </div>
                        <div className="field">
                            <label><HiOutlineBolt /> Role / Position</label>
                            <input className="input-field" placeholder="e.g. Backend Engineer, SDE-2..." value={role} onChange={e => setRole(e.target.value)} />
                        </div>
                    </div>

                    <div className="field jd-textarea-wrapper">
                        <label><HiOutlineDocumentText /> Job Description *</label>
                        <textarea className="input-field jd-textarea"
                            placeholder={"Paste the complete Job Description here...\n\nInclude responsibilities, requirements, tech stack, qualifications — the more detail, the better your resume will be."}
                            value={jd} onChange={e => setJd(e.target.value)} rows={14} />
                        <span className="char-count">{jd.length} characters</span>
                    </div>

                    {/* Optional extras */}
                    <div className="jd-extras">
                        <label className="extras-toggle">
                            <input type="checkbox" checked={coverLetter} onChange={e => setCoverLetter(e.target.checked)} />
                            <span className="toggle-track" />
                            <HiOutlineEnvelope className="extras-icon" />
                            <div>
                                <span className="extras-title">Generate Cover Letter</span>
                                <span className="extras-desc">AI-crafted cover letter tailored to this JD</span>
                            </div>
                        </label>
                        <label className="extras-toggle">
                            <input type="checkbox" checked={coldEmail} onChange={e => setColdEmail(e.target.checked)} />
                            <span className="toggle-track" />
                            <HiOutlineChatBubbleLeftRight className="extras-icon" />
                            <div>
                                <span className="extras-title">Generate Cold Email / LinkedIn Message</span>
                                <span className="extras-desc">Recruiter outreach message for this company</span>
                            </div>
                        </label>
                    </div>

                    <button className={`btn-primary generate-btn ${processing ? 'loading' : ''}`} onClick={handleGenerate} disabled={processing}>
                        {processing ? (<><span className="spinner" /> AI is Processing...</>) : (<><HiOutlineSparkles /> Generate ATS Resume</>)}
                    </button>
                </motion.div>

                <motion.div className="jd-tips glass-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
                    <h3>💡 Tips for Best Results</h3>
                    <ul>
                        <li>Paste the <strong>complete JD</strong> including requirements and responsibilities</li>
                        <li>Mention the <strong>company name</strong> to tailor your projects and tone</li>
                        <li>Make sure your <strong>profile</strong> is filled out — the AI uses it to match your experience</li>
                        <li>JDs with <strong>specific tech stacks</strong> produce the most targeted resumes</li>
                        <li>Enable <strong>cover letter</strong> for a ready-to-send application package</li>
                    </ul>
                </motion.div>
            </div>

            {/* Paywall Modal */}
            <AnimatePresence>
                {showPaywall && (
                    <motion.div className="paywall-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <motion.div className="paywall-modal glass-card" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
                            <button className="paywall-close" onClick={() => setShowPaywall(false)}><HiOutlineXMark /></button>
                            <div className="paywall-header">
                                <HiOutlineLockClosed className="paywall-icon" />
                                <h2>Resume Limit Reached</h2>
                                <p>You've used all {usage?.limit || 3} free resumes. Upgrade to keep generating!</p>
                            </div>
                            <div className="paywall-plans">
                                {usage?.plans && Object.entries(usage.plans).map(([key, plan]) => (
                                    <div key={key} className={`plan-card ${key === 'pro' ? 'plan-popular' : ''}`}>
                                        {key === 'pro' && <span className="plan-badge">Best Value</span>}
                                        <h3>{plan.label}</h3>
                                        <div className="plan-price">₹{plan.amount}</div>
                                        <ul className="plan-features">
                                            <li><HiOutlineCheckCircle /> {plan.resumes} resume generations</li>
                                            <li><HiOutlineCheckCircle /> Cover letter & cold email</li>
                                            <li><HiOutlineCheckCircle /> PDF download</li>
                                        </ul>
                                        <button
                                            className={`btn-primary plan-btn ${key === 'pro' ? '' : 'plan-btn-secondary'}`}
                                            onClick={() => handlePayment(key)}
                                            disabled={paying}
                                        >
                                            {paying ? 'Processing...' : `Buy Now — ₹${plan.amount}`}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
