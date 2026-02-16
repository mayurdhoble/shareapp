import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { HiOutlineArrowDownTray, HiOutlineArrowPath, HiOutlinePencilSquare, HiOutlineEnvelope, HiOutlinePhone, HiOutlineMapPin, HiOutlineClipboardDocument, HiOutlineCheck, HiOutlineChatBubbleLeftRight } from 'react-icons/hi2'
import { FaLinkedin, FaGithub } from 'react-icons/fa'
import toast from 'react-hot-toast'
import { getResumeDownloadUrl } from '../api'
import './ResumePreview.css'

export default function ResumePreview() {
    const [profile, setProfile] = useState(null)
    const [jdData, setJdData] = useState(null)
    const [content, setContent] = useState(null)
    const [coverLetter, setCoverLetter] = useState('')
    const [coldEmail, setColdEmail] = useState('')
    const [copied, setCopied] = useState('')
    const resumeId = localStorage.getItem('resumeforge_resume_id')

    useEffect(() => {
        const p = localStorage.getItem('resumeforge_profile')
        const j = localStorage.getItem('resumeforge_jd')
        const g = localStorage.getItem('resumeforge_generated')
        if (p) setProfile(JSON.parse(p))
        if (j) setJdData(JSON.parse(j))
        if (g) setContent(JSON.parse(g))
        setCoverLetter(localStorage.getItem('resumeforge_cover_letter') || '')
        setColdEmail(localStorage.getItem('resumeforge_cold_email') || '')
    }, [])

    const handleDownload = () => {
        if (resumeId) {
            window.open(getResumeDownloadUrl(resumeId), '_blank')
        } else {
            toast.error('Generate a resume first to download PDF')
        }
    }

    const handleCopy = (text, label) => {
        navigator.clipboard.writeText(text)
        setCopied(label)
        toast.success(`${label} copied to clipboard!`)
        setTimeout(() => setCopied(''), 2000)
    }

    const skills = profile?.skills?.split(',').filter(s => s.trim()).map(s => s.trim()) || []
    const atsScore = content?.ats_score || 0
    const matchedKeywords = content?.keywords_matched || skills.slice(0, 6)
    const experience = content?.experience || []
    const projects = content?.projects || []
    const profileSummary = content?.profile_summary || ''
    const genSkills = content?.skills || {}

    return (
        <div className="page preview-page">
            <div className="container preview-layout">
                {/* Toolbar */}
                <motion.div className="preview-toolbar" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="toolbar-left">
                        <h2>Resume Preview</h2>
                        {jdData?.company && <span className="toolbar-badge">Tailored for {jdData.company}</span>}
                    </div>
                    <div className="toolbar-actions">
                        <Link to="/generate" className="btn-secondary toolbar-btn"><HiOutlineArrowPath /> Regenerate</Link>
                        <button className="btn-primary toolbar-btn" onClick={handleDownload}><HiOutlineArrowDownTray /> Download PDF</button>
                    </div>
                </motion.div>

                <div className="preview-content">
                    {/* ATS Score sidebar */}
                    <motion.div className="preview-sidebar" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
                        <div className="glass-card score-card">
                            <h4>ATS Score</h4>
                            <div className="score-ring">
                                <svg viewBox="0 0 100 100" className="score-svg">
                                    <circle cx="50" cy="50" r="42" className="score-bg" />
                                    <circle cx="50" cy="50" r="42" className="score-fill" strokeDasharray="264" strokeDashoffset={264 - (264 * atsScore / 100)} />
                                </svg>
                                <span className="score-value">{atsScore}%</span>
                            </div>
                            <p className="score-label">{atsScore >= 80 ? 'Excellent Match' : atsScore >= 60 ? 'Good Match' : 'Needs Improvement'}</p>
                        </div>
                        <div className="glass-card sidebar-info">
                            <h4>Keywords Matched</h4>
                            <div className="keyword-list">
                                {matchedKeywords.map((s, i) => <span key={i} className="keyword matched">✓ {s}</span>)}
                            </div>
                        </div>
                        <div className="glass-card sidebar-info">
                            <h4>Quick Actions</h4>
                            <button className="sidebar-action"><HiOutlinePencilSquare /> Edit Content</button>
                            <button className="sidebar-action"><HiOutlineArrowPath /> Change Template</button>
                        </div>
                    </motion.div>

                    {/* Resume + Cover Letter + Cold Email */}
                    <motion.div className="resume-doc" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <div className="resume-paper">
                            <div className="resume-header">
                                <h1 className="resume-name">{profile?.fullName || 'Your Name'}</h1>
                                <div className="resume-contact">
                                    {profile?.email && <span><HiOutlineEnvelope /> {profile.email}</span>}
                                    {profile?.phone && <span><HiOutlinePhone /> {profile.phone}</span>}
                                    {profile?.location && <span><HiOutlineMapPin /> {profile.location}</span>}
                                    {profile?.github && <span><FaGithub /> {profile.github}</span>}
                                    {profile?.linkedin && <span><FaLinkedin /> LinkedIn</span>}
                                </div>
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Profile</h2>
                                <p className="resume-text">
                                    {profileSummary || `Results-driven ${jdData?.role || 'Software Engineer'} with expertise in ${skills.slice(0, 4).join(', ')}. Seeking to contribute to ${jdData?.company || 'a leading organization'}.`}
                                </p>
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Professional Experience</h2>
                                {experience.length > 0 ? experience.map((exp, i) => (
                                    <div key={i} className="resume-entry">
                                        <div className="resume-entry-header">
                                            <strong>{exp.position}, {exp.company}</strong>
                                            <span className="resume-date">{exp.start_date} – {exp.end_date || 'Present'}</span>
                                        </div>
                                        {exp.location && <p className="resume-company">{exp.location}</p>}
                                        {exp.bullets?.map((b, j) => <p key={j} className="resume-bullet">• {b}</p>)}
                                    </div>
                                )) : profile?.experience?.map((exp, i) => (
                                    <div key={i} className="resume-entry">
                                        <div className="resume-entry-header">
                                            <strong>{exp.position || 'Role'}, {exp.company || 'Company'}</strong>
                                            <span className="resume-date">{exp.startDate} — {exp.endDate || 'Present'}</span>
                                        </div>
                                        <p className="resume-text">{exp.description}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Projects</h2>
                                {projects.length > 0 ? projects.map((proj, i) => (
                                    <div key={i} className="resume-entry">
                                        <div className="resume-entry-header">
                                            <strong>{proj.name}</strong>
                                            {jdData?.company && <span className="resume-tag">Relevant to {jdData.company}</span>}
                                        </div>
                                        {proj.bullets?.map((b, j) => <p key={j} className="resume-bullet">• {b}</p>)}
                                    </div>
                                )) : <p className="resume-text placeholder-text">Projects will be generated by AI based on JD.</p>}
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Skills</h2>
                                {genSkills.technical ? (
                                    <>
                                        <p className="resume-text"><strong>Technical Skills:</strong> {genSkills.technical}</p>
                                        {genSkills.soft && <p className="resume-text"><strong>Soft Skills:</strong> {genSkills.soft}</p>}
                                    </>
                                ) : (
                                    <div className="resume-skills">{skills.map((s, i) => <span key={i} className="resume-skill">{s}</span>)}</div>
                                )}
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Education</h2>
                                {profile?.education?.map((edu, i) => (
                                    <div key={i} className="resume-entry">
                                        <div className="resume-entry-header">
                                            <strong>{edu.degree || 'Degree'}</strong>
                                            <span className="resume-date">{edu.startDate} — {edu.endDate}</span>
                                        </div>
                                        <p className="resume-company">{edu.university} {edu.cgpa && `| ${edu.cgpa}`}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="resume-section">
                                <h2 className="resume-section-title">Languages</h2>
                                <p className="resume-text">English, Hindi</p>
                            </div>
                        </div>

                        {/* Cover Letter */}
                        {coverLetter && (
                            <motion.div className="extra-doc glass-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                                <div className="extra-doc-header">
                                    <h3><HiOutlineEnvelope /> Cover Letter</h3>
                                    <button className="copy-btn" onClick={() => handleCopy(coverLetter, 'Cover Letter')}>
                                        {copied === 'Cover Letter' ? <><HiOutlineCheck /> Copied</> : <><HiOutlineClipboardDocument /> Copy</>}
                                    </button>
                                </div>
                                <div className="extra-doc-body">{coverLetter}</div>
                            </motion.div>
                        )}

                        {/* Cold Email */}
                        {coldEmail && (
                            <motion.div className="extra-doc glass-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                                <div className="extra-doc-header">
                                    <h3><HiOutlineChatBubbleLeftRight /> Cold Email / LinkedIn Message</h3>
                                    <button className="copy-btn" onClick={() => handleCopy(coldEmail, 'Cold Email')}>
                                        {copied === 'Cold Email' ? <><HiOutlineCheck /> Copied</> : <><HiOutlineClipboardDocument /> Copy</>}
                                    </button>
                                </div>
                                <div className="extra-doc-body">{coldEmail}</div>
                            </motion.div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    )
}
