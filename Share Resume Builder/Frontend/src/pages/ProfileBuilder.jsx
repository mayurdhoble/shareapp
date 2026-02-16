import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { HiOutlineUser, HiOutlineAcademicCap, HiOutlineBriefcase, HiOutlineWrenchScrewdriver, HiOutlineCheckCircle, HiOutlinePlus, HiOutlineTrash, HiOutlineArrowRight, HiOutlineArrowLeft, HiOutlineRocketLaunch } from 'react-icons/hi2'
import { FaLinkedin, FaGithub } from 'react-icons/fa'
import toast from 'react-hot-toast'
import { saveProfile } from '../api'
import { useAuth } from '../context/AuthContext'
import './ProfileBuilder.css'

const STEPS = [
    { id: 0, label: 'Personal', icon: <HiOutlineUser /> },
    { id: 1, label: 'Education', icon: <HiOutlineAcademicCap /> },
    { id: 2, label: 'Experience', icon: <HiOutlineBriefcase /> },
    { id: 3, label: 'Projects', icon: <HiOutlineRocketLaunch /> },
    { id: 4, label: 'Skills', icon: <HiOutlineWrenchScrewdriver /> },
    { id: 5, label: 'Review', icon: <HiOutlineCheckCircle /> },
]

const emptyEdu = { degree: '', university: '', startDate: '', endDate: '', cgpa: '', present: false }
const emptyExp = { company: '', position: '', startDate: '', endDate: '', description: '', present: false }
const emptyProj = { name: '', description: '', techStack: '', link: '' }

export default function ProfileBuilder() {
    const navigate = useNavigate()
    const { user, setProfileDirect } = useAuth()
    const [step, setStep] = useState(0)
    const [saving, setSaving] = useState(false)

    const [profile, setProfile] = useState(() => {
        const saved = localStorage.getItem('resumeforge_profile')
        if (saved) {
            const p = JSON.parse(saved)
            if (!p.projects) p.projects = [{ ...emptyProj }]
            return p
        }
        return {
            fullName: '', email: user?.email || '', phone: '', location: '',
            linkedin: '', github: '', portfolio: '',
            education: [{ ...emptyEdu }],
            experience: [{ ...emptyExp }],
            projects: [{ ...emptyProj }],
            skills: '',
        }
    })

    const update = (field, value) => setProfile(p => ({ ...p, [field]: value }))
    const updateArr = (arr, idx, field, value) => {
        setProfile(p => {
            const copy = [...p[arr]]
            copy[idx] = { ...copy[idx], [field]: value }
            return { ...p, [arr]: copy }
        })
    }
    const addItem = (arr, template) => setProfile(p => ({ ...p, [arr]: [...p[arr], { ...template }] }))
    const removeItem = (arr, idx) => setProfile(p => ({ ...p, [arr]: p[arr].filter((_, i) => i !== idx) }))

    const next = () => { if (step < 5) setStep(step + 1) }
    const prev = () => { if (step > 0) setStep(step - 1) }

    const handleSave = async () => {
        if (!profile.fullName) { toast.error('Name is required'); return }
        if (!profile.email) { toast.error('Email is required'); return }
        setSaving(true)
        try {
            localStorage.setItem('resumeforge_profile', JSON.stringify(profile))
            const res = await saveProfile(profile)
            localStorage.setItem('resumeforge_profile_id', res.id)
            setProfileDirect(res.id)
            toast.success('Profile saved!')
            navigate('/generate')
        } catch (err) {
            const localId = localStorage.getItem('resumeforge_profile_id') || Date.now()
            localStorage.setItem('resumeforge_profile_id', localId)
            setProfileDirect(localId)
            toast.success('Profile saved locally!')
            navigate('/generate')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="page profile-page">
            <div className="container profile-layout">
                {/* Stepper */}
                <div className="stepper">
                    {STEPS.map((s) => (
                        <button key={s.id}
                            className={`stepper-item ${step === s.id ? 'active' : ''} ${step > s.id ? 'done' : ''}`}
                            onClick={() => setStep(s.id)}>
                            <span className="stepper-icon">{s.icon}</span>
                            <span className="stepper-label">{s.label}</span>
                        </button>
                    ))}
                </div>

                <div className="form-area glass-card">
                    <AnimatePresence mode="wait">
                        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>
                            {/* Step 0: Personal */}
                            {step === 0 && (
                                <div className="form-step">
                                    <h2>Personal Information</h2>
                                    <p className="form-desc">Let's start with your basic details and links.</p>
                                    <div className="form-grid">
                                        <div className="field"><label>Full Name *</label><input className="input-field" placeholder="John Doe" value={profile.fullName} onChange={e => update('fullName', e.target.value)} /></div>
                                        <div className="field"><label>Email *</label><input className="input-field" type="email" placeholder="john@example.com" value={profile.email} onChange={e => update('email', e.target.value)} /></div>
                                        <div className="field"><label>Phone</label><input className="input-field" placeholder="+91 9876543210" value={profile.phone} onChange={e => update('phone', e.target.value)} /></div>
                                        <div className="field"><label>Location</label><input className="input-field" placeholder="Mumbai, India" value={profile.location} onChange={e => update('location', e.target.value)} /></div>
                                    </div>
                                    <div className="form-grid mt-24">
                                        <div className="field link-field"><label><FaLinkedin className="link-icon linkedin" /> LinkedIn URL</label><input className="input-field" placeholder="https://linkedin.com/in/johndoe" value={profile.linkedin} onChange={e => update('linkedin', e.target.value)} /></div>
                                        <div className="field link-field"><label><FaGithub className="link-icon github" /> GitHub URL</label><input className="input-field" placeholder="https://github.com/johndoe" value={profile.github} onChange={e => update('github', e.target.value)} /></div>
                                        <div className="field full-width"><label>Portfolio / Website</label><input className="input-field" placeholder="https://johndoe.dev" value={profile.portfolio} onChange={e => update('portfolio', e.target.value)} /></div>
                                    </div>
                                </div>
                            )}

                            {/* Step 1: Education */}
                            {step === 1 && (
                                <div className="form-step">
                                    <h2>Education</h2>
                                    <p className="form-desc">Add your educational qualifications.</p>
                                    {profile.education.map((edu, i) => (
                                        <div key={i} className="entry-card">
                                            <div className="entry-header">
                                                <span className="entry-num">#{i + 1}</span>
                                                {profile.education.length > 1 && <button className="remove-btn" onClick={() => removeItem('education', i)}><HiOutlineTrash /> Remove</button>}
                                            </div>
                                            <div className="form-grid">
                                                <div className="field"><label>Degree *</label><input className="input-field" placeholder="B.Tech Computer Science" value={edu.degree} onChange={e => updateArr('education', i, 'degree', e.target.value)} /></div>
                                                <div className="field"><label>University / College *</label><input className="input-field" placeholder="IIT Bombay" value={edu.university} onChange={e => updateArr('education', i, 'university', e.target.value)} /></div>
                                                <div className="field"><label>Start Date</label><input className="input-field" type="month" value={edu.startDate} onChange={e => updateArr('education', i, 'startDate', e.target.value)} /></div>
                                                <div className="field">
                                                    <label>End Date</label>
                                                    <input className="input-field" type="month" value={edu.endDate} onChange={e => updateArr('education', i, 'endDate', e.target.value)} disabled={edu.present} />
                                                    <label className="toggle" style={{ marginTop: 8 }}>
                                                        <input type="checkbox" checked={edu.present || false} onChange={e => updateArr('education', i, 'present', e.target.checked)} />
                                                        <span className="toggle-track" />
                                                        <span className="toggle-label">Currently Pursuing</span>
                                                    </label>
                                                </div>
                                                <div className="field"><label>CGPA / Percentage</label><input className="input-field" placeholder="8.5 / 10" value={edu.cgpa} onChange={e => updateArr('education', i, 'cgpa', e.target.value)} /></div>
                                            </div>
                                        </div>
                                    ))}
                                    <button className="add-btn" onClick={() => addItem('education', emptyEdu)}><HiOutlinePlus /> Add Another Education</button>
                                </div>
                            )}

                            {/* Step 2: Experience */}
                            {step === 2 && (
                                <div className="form-step">
                                    <h2>Work Experience</h2>
                                    <p className="form-desc">Add your work experience. Freshers can skip this step.</p>
                                    {profile.experience.map((exp, i) => (
                                        <div key={i} className="entry-card">
                                            <div className="entry-header">
                                                <span className="entry-num">#{i + 1}</span>
                                                {profile.experience.length > 1 && <button className="remove-btn" onClick={() => removeItem('experience', i)}><HiOutlineTrash /> Remove</button>}
                                            </div>
                                            <div className="form-grid">
                                                <div className="field"><label>Company Name *</label><input className="input-field" placeholder="Google" value={exp.company} onChange={e => updateArr('experience', i, 'company', e.target.value)} /></div>
                                                <div className="field"><label>Position / Role *</label><input className="input-field" placeholder="Software Engineer" value={exp.position} onChange={e => updateArr('experience', i, 'position', e.target.value)} /></div>
                                                <div className="field"><label>Start Date</label><input className="input-field" type="month" value={exp.startDate} onChange={e => updateArr('experience', i, 'startDate', e.target.value)} /></div>
                                                <div className="field">
                                                    <label>End Date</label>
                                                    <input className="input-field" type="month" value={exp.endDate} onChange={e => updateArr('experience', i, 'endDate', e.target.value)} disabled={exp.present} />
                                                    <label className="toggle" style={{ marginTop: 8 }}>
                                                        <input type="checkbox" checked={exp.present || false} onChange={e => updateArr('experience', i, 'present', e.target.checked)} />
                                                        <span className="toggle-track" />
                                                        <span className="toggle-label">Currently Working Here</span>
                                                    </label>
                                                </div>
                                                <div className="field full-width"><label>What did you do here?</label><textarea className="input-field textarea" placeholder="Describe your responsibilities, achievements, tech stack used..." value={exp.description} onChange={e => updateArr('experience', i, 'description', e.target.value)} rows={4} /></div>
                                            </div>
                                        </div>
                                    ))}
                                    <button className="add-btn" onClick={() => addItem('experience', emptyExp)}><HiOutlinePlus /> Add Another Experience</button>
                                </div>
                            )}

                            {/* Step 3: Projects */}
                            {step === 3 && (
                                <div className="form-step">
                                    <h2>Projects</h2>
                                    <p className="form-desc">Add your best projects. Don't worry if they don't match the JD — AI will generate relevant ones too!</p>
                                    {profile.projects.map((proj, i) => (
                                        <div key={i} className="entry-card">
                                            <div className="entry-header">
                                                <span className="entry-num">#{i + 1}</span>
                                                {profile.projects.length > 1 && <button className="remove-btn" onClick={() => removeItem('projects', i)}><HiOutlineTrash /> Remove</button>}
                                            </div>
                                            <div className="form-grid">
                                                <div className="field"><label>Project Name *</label><input className="input-field" placeholder="E-Commerce Platform" value={proj.name} onChange={e => updateArr('projects', i, 'name', e.target.value)} /></div>
                                                <div className="field"><label>Tech Stack *</label><input className="input-field" placeholder="React, Node.js, MongoDB" value={proj.techStack} onChange={e => updateArr('projects', i, 'techStack', e.target.value)} /></div>
                                                <div className="field full-width"><label>Description</label><textarea className="input-field textarea" placeholder="What does it do? What problem does it solve? Any metrics?" value={proj.description} onChange={e => updateArr('projects', i, 'description', e.target.value)} rows={3} /></div>
                                                <div className="field full-width"><label>Link (GitHub / Live)</label><input className="input-field" placeholder="https://github.com/you/project" value={proj.link} onChange={e => updateArr('projects', i, 'link', e.target.value)} /></div>
                                            </div>
                                        </div>
                                    ))}
                                    <button className="add-btn" onClick={() => addItem('projects', emptyProj)}><HiOutlinePlus /> Add Another Project</button>
                                </div>
                            )}

                            {/* Step 4: Skills */}
                            {step === 4 && (
                                <div className="form-step">
                                    <h2>Skills & Technologies</h2>
                                    <p className="form-desc">List all your technical skills, tools, frameworks, and languages.</p>
                                    <div className="field full-width">
                                        <label>Skills (comma separated)</label>
                                        <textarea className="input-field textarea" placeholder="React, Node.js, Python, Django, PostgreSQL, Docker, AWS, Git, TypeScript..." value={profile.skills} onChange={e => update('skills', e.target.value)} rows={6} />
                                    </div>
                                    <div className="skills-preview">
                                        {profile.skills.split(',').filter(s => s.trim()).map((skill, i) => (
                                            <span key={i} className="skill-tag">{skill.trim()}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Step 5: Review */}
                            {step === 5 && (
                                <div className="form-step review-step">
                                    <h2>Review Your Profile</h2>
                                    <p className="form-desc">Check everything looks good before saving.</p>

                                    <div className="review-section">
                                        <h3><HiOutlineUser /> Personal Info</h3>
                                        <div className="review-grid">
                                            <div><strong>Name:</strong> {profile.fullName || '—'}</div>
                                            <div><strong>Email:</strong> {profile.email || '—'}</div>
                                            <div><strong>Phone:</strong> {profile.phone || '—'}</div>
                                            <div><strong>Location:</strong> {profile.location || '—'}</div>
                                        </div>
                                    </div>

                                    <div className="review-section">
                                        <h3><HiOutlineAcademicCap /> Education ({profile.education.length})</h3>
                                        {profile.education.map((edu, i) => (
                                            <div key={i} className="review-entry">
                                                <strong>{edu.degree || 'Degree'}</strong> — {edu.university || 'University'}
                                                <span className="review-date">{edu.startDate} → {edu.present ? 'Present' : edu.endDate} {edu.cgpa && `| ${edu.cgpa}`}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="review-section">
                                        <h3><HiOutlineBriefcase /> Experience ({profile.experience.length})</h3>
                                        {profile.experience.map((exp, i) => (
                                            <div key={i} className="review-entry">
                                                <strong>{exp.position || 'Role'}</strong> at {exp.company || 'Company'}
                                                <span className="review-date">{exp.startDate} → {exp.present ? 'Present' : exp.endDate}</span>
                                                {exp.description && <p className="review-desc">{exp.description}</p>}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="review-section">
                                        <h3><HiOutlineRocketLaunch /> Projects ({profile.projects.length})</h3>
                                        {profile.projects.map((proj, i) => (
                                            <div key={i} className="review-entry">
                                                <strong>{proj.name || 'Project'}</strong>
                                                {proj.techStack && <span className="review-tech"> | {proj.techStack}</span>}
                                                {proj.description && <p className="review-desc">{proj.description}</p>}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="review-section">
                                        <h3><HiOutlineWrenchScrewdriver /> Skills</h3>
                                        <div className="skills-preview">
                                            {profile.skills.split(',').filter(s => s.trim()).map((s, i) => (
                                                <span key={i} className="skill-tag">{s.trim()}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    <div className="form-nav">
                        {step > 0 && <button className="btn-secondary" onClick={prev}><HiOutlineArrowLeft /> Back</button>}
                        <div className="form-nav-right">
                            {step < 5 ? (
                                <button className="btn-primary" onClick={next}>Next <HiOutlineArrowRight /></button>
                            ) : (
                                <button className="btn-primary" onClick={handleSave} disabled={saving}>
                                    {saving ? 'Saving...' : 'Save & Generate Resume'} <HiOutlineArrowRight />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
