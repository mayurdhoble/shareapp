import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { HiOutlineDocumentText, HiOutlinePlusCircle, HiOutlinePencilSquare, HiOutlineUser, HiOutlineAcademicCap, HiOutlineBriefcase, HiOutlineClock, HiOutlineBuildingOffice2, HiOutlineRocketLaunch, HiOutlineChevronDown } from 'react-icons/hi2'
import { getResumes, updateResumeStatus, getUsage } from '../api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Dashboard.css'

const STATUS_OPTIONS = [
    { value: 'not_applied', label: 'Not Applied', color: '#6b7280' },
    { value: 'applied', label: 'Applied', color: '#3b82f6' },
    { value: 'interview', label: 'Interview', color: '#f59e0b' },
    { value: 'rejected', label: 'Rejected', color: '#ef4444' },
    { value: 'offer', label: 'Offer 🎉', color: '#10b981' },
]

export default function Dashboard() {
    const { user, profileId, hasProfile } = useAuth()
    const [profile, setProfile] = useState(null)
    const [resumes, setResumes] = useState([])
    const [usage, setUsage] = useState(null)

    useEffect(() => {
        const p = localStorage.getItem('resumeforge_profile')
        if (p) setProfile(JSON.parse(p))

        if (profileId) {
            getResumes(profileId).then(setResumes).catch(() => { })
            getUsage(profileId).then(setUsage).catch(() => { })
        }
    }, [profileId])

    const handleStatusChange = async (resumeId, newStatus) => {
        try {
            await updateResumeStatus(resumeId, newStatus)
            setResumes(prev => prev.map(r => r.id === resumeId ? { ...r, status: newStatus } : r))
            toast.success('Status updated')
        } catch {
            toast.error('Failed to update status')
        }
    }

    const skills = profile?.skills?.split(',').filter(s => s.trim()).map(s => s.trim()) || []
    const projects = profile?.projects || []

    return (
        <div className="page dashboard-page">
            <div className="container">
                <motion.div className="dash-header" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <div>
                        <h1 className="dash-title">Welcome{profile?.fullName ? `, ${profile.fullName}` : ''}!</h1>
                        <p className="dash-sub">{user?.email} — Manage your profile and resumes</p>
                    </div>
                    <Link to="/generate" className="btn-primary dash-new-btn">
                        <HiOutlinePlusCircle /> New Resume
                    </Link>
                </motion.div>

                <div className="dash-grid">
                    {/* Profile Card */}
                    <motion.div className="glass-card dash-profile-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <div className="dash-card-header">
                            <h3><HiOutlineUser /> Your Profile</h3>
                            <Link to="/profile" className="edit-link"><HiOutlinePencilSquare /> Edit</Link>
                        </div>
                        {hasProfile && profile ? (
                            <div className="profile-summary">
                                <div className="profile-avatar">{profile.fullName?.[0] || '?'}</div>
                                <div className="profile-info">
                                    <h4>{profile.fullName || 'No name'}</h4>
                                    <p>{profile.email || ''}</p>
                                    <p>{profile.location || ''}</p>
                                </div>
                                <div className="profile-stats">
                                    <div className="p-stat"><HiOutlineAcademicCap /><span>{profile.education?.length || 0} Education</span></div>
                                    <div className="p-stat"><HiOutlineBriefcase /><span>{profile.experience?.length || 0} Experience</span></div>
                                    <div className="p-stat"><HiOutlineRocketLaunch /><span>{projects.length} Projects</span></div>
                                    <div className="p-stat"><span className="p-stat-num">{skills.length}</span><span>Skills</span></div>
                                    {usage && <div className="p-stat usage-stat"><HiOutlineDocumentText /><span>{usage.used}/{usage.limit} Resumes Used</span></div>}
                                </div>
                                <div className="profile-skills-preview">
                                    {skills.slice(0, 8).map((s, i) => (<span key={i} className="skill-tag small">{s}</span>))}
                                    {skills.length > 8 && <span className="skill-more">+{skills.length - 8}</span>}
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <p>No profile created yet. Build one to start generating resumes.</p>
                                <Link to="/profile" className="btn-primary">Build Your Profile</Link>
                            </div>
                        )}
                    </motion.div>

                    {/* Resume Tracker */}
                    <motion.div className="glass-card dash-resumes-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                        <div className="dash-card-header">
                            <h3><HiOutlineDocumentText /> Resume Tracker ({resumes.length})</h3>
                        </div>
                        {resumes.length > 0 ? (
                            <div className="resume-list">
                                {resumes.map((r) => {
                                    const statusObj = STATUS_OPTIONS.find(s => s.value === (r.status || 'not_applied')) || STATUS_OPTIONS[0]
                                    return (
                                        <div key={r.id} className="resume-list-item">
                                            <div className="resume-list-icon"><HiOutlineBuildingOffice2 /></div>
                                            <div className="resume-list-info">
                                                <h4>{r.role || 'Software Engineer'}</h4>
                                                <p>{r.company || 'General'}</p>
                                            </div>
                                            <div className="resume-list-meta">
                                                <span className="resume-ats">ATS: {r.ats_score || 0}%</span>
                                                <div className="resume-date">
                                                    <HiOutlineClock />
                                                    <span>{r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Just now'}</span>
                                                </div>
                                            </div>
                                            <div className="resume-status-wrapper">
                                                <select
                                                    className="resume-status-select"
                                                    value={r.status || 'not_applied'}
                                                    onChange={e => handleStatusChange(r.id, e.target.value)}
                                                    style={{ borderColor: statusObj.color, color: statusObj.color }}
                                                >
                                                    {STATUS_OPTIONS.map(opt => (
                                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                    ))}
                                                </select>
                                                <HiOutlineChevronDown className="select-arrow" />
                                            </div>
                                            <Link to={`/preview?id=${r.id}`} className="btn-secondary resume-view-btn">View</Link>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="empty-state">
                                <HiOutlineDocumentText className="empty-icon" />
                                <p>No resumes generated yet.</p>
                                <Link to="/generate" className="btn-primary">Generate Your First Resume</Link>
                            </div>
                        )}
                    </motion.div>

                    {/* Quick Actions */}
                    <motion.div className="glass-card dash-actions-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                        <h3>Quick Actions</h3>
                        <div className="action-list">
                            <Link to="/profile" className="action-item">
                                <HiOutlineUser className="action-icon" />
                                <div><h4>Edit Profile</h4><p>Update your info, experience & skills</p></div>
                            </Link>
                            <Link to="/generate" className="action-item">
                                <HiOutlineDocumentText className="action-icon" />
                                <div><h4>New Resume</h4><p>Generate for a new Job Description</p></div>
                            </Link>
                            <Link to="/preview" className="action-item">
                                <HiOutlinePencilSquare className="action-icon" />
                                <div><h4>View Last Resume</h4><p>Preview or download your latest resume</p></div>
                            </Link>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    )
}
