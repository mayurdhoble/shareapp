import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { HiOutlineSparkles, HiOutlineDocumentText, HiOutlineBriefcase, HiOutlineRocketLaunch, HiOutlineCpuChip, HiOutlineArrowRight } from 'react-icons/hi2'
import './LandingPage.css'

const features = [
    { icon: <HiOutlineCpuChip />, title: 'AI-Powered Generation', desc: 'LLM processes your profile & JD to craft the perfect resume with relevant keywords.' },
    { icon: <HiOutlineDocumentText />, title: 'ATS Optimized', desc: 'Resumes built to pass Applicant Tracking Systems and land on the recruiter\'s desk.' },
    { icon: <HiOutlineBriefcase />, title: 'Company-Specific', desc: 'Tailored for each company — Zomato, Google, startups. Right tech stack, right projects.' },
    { icon: <HiOutlineRocketLaunch />, title: 'Smart Projects', desc: 'Auto-generates relevant projects matching your experience level and the target role.' },
]

const steps = [
    { num: '01', title: 'Build Your Profile', desc: 'Add your education, experience, skills, LinkedIn & GitHub links.' },
    { num: '02', title: 'Paste the Job Description', desc: 'Drop in the JD for the role you want. Our AI extracts every key requirement.' },
    { num: '03', title: 'Download & Apply', desc: 'Get your ATS-optimized, company-tailored resume. Download and apply with confidence.' },
]

export default function LandingPage() {
    return (
        <div className="page landing">
            {/* Hero */}
            <section className="hero">
                <div className="hero-bg-glow" />
                <div className="container hero-content">
                    <motion.div
                        className="hero-badge"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <HiOutlineSparkles /> AI-Powered Resume Builder
                    </motion.div>
                    <motion.h1
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                    >
                        Build Resumes That<br />
                        <span className="gradient-text">Get You Shortlisted</span>
                    </motion.h1>
                    <motion.p
                        className="hero-sub"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                    >
                        Paste any Job Description. Our AI crafts an ATS-free, company-specific resume
                        from your profile — with the right skills, projects, and keywords to stand out.
                    </motion.p>
                    <motion.div
                        className="hero-actions"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                    >
                        <Link to="/profile" className="btn-primary hero-btn">
                            Start Building <HiOutlineArrowRight />
                        </Link>
                        <Link to="/generate" className="btn-secondary hero-btn">
                            Try with a JD
                        </Link>
                    </motion.div>
                    <motion.div
                        className="hero-stats"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.8, delay: 0.5 }}
                    >
                        <div className="stat"><span className="stat-num">10K+</span><span className="stat-label">Resumes Generated</span></div>
                        <div className="stat-divider" />
                        <div className="stat"><span className="stat-num">95%</span><span className="stat-label">ATS Pass Rate</span></div>
                        <div className="stat-divider" />
                        <div className="stat"><span className="stat-num">500+</span><span className="stat-label">Companies Targeted</span></div>
                    </motion.div>
                </div>
            </section>

            {/* Features */}
            <section className="section container">
                <div className="section-header">
                    <h2 className="section-title">Why ResumeForge?</h2>
                    <p className="section-subtitle">Every feature designed to maximize your chances of getting shortlisted.</p>
                </div>
                <div className="features-grid">
                    {features.map((f, i) => (
                        <motion.div
                            key={i}
                            className="glass-card feature-card"
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: i * 0.1 }}
                        >
                            <div className="feature-icon">{f.icon}</div>
                            <h3>{f.title}</h3>
                            <p>{f.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* How It Works */}
            <section className="section container">
                <div className="section-header">
                    <h2 className="section-title">How It Works</h2>
                    <p className="section-subtitle">Three simple steps to your dream resume.</p>
                </div>
                <div className="steps-grid">
                    {steps.map((s, i) => (
                        <motion.div
                            key={i}
                            className="step-card"
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: i * 0.15 }}
                        >
                            <span className="step-num">{s.num}</span>
                            <div>
                                <h3>{s.title}</h3>
                                <p>{s.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className="cta-section container">
                <motion.div
                    className="cta-card glass-card"
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                >
                    <h2>Ready to Land Your Dream Job?</h2>
                    <p>Create your first AI-powered resume in under 5 minutes.</p>
                    <Link to="/profile" className="btn-primary hero-btn">
                        Get Started Free <HiOutlineArrowRight />
                    </Link>
                </motion.div>
            </section>
        </div>
    )
}
