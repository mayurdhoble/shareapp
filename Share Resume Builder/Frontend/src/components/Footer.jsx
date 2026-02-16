import { Link } from 'react-router-dom'
import { HiOutlineSparkles } from 'react-icons/hi2'
import { FaGithub, FaLinkedin, FaTwitter } from 'react-icons/fa'
import './Footer.css'

export default function Footer() {
    return (
        <footer className="footer">
            <div className="container footer-inner">
                <div className="footer-brand">
                    <div className="footer-logo">
                        <HiOutlineSparkles className="logo-icon" />
                        <span>ResumeForge</span>
                        <span className="logo-ai">AI</span>
                    </div>
                    <p className="footer-desc">AI-powered resumes that get you shortlisted.</p>
                </div>
                <div className="footer-links">
                    <div className="footer-col">
                        <h4>Product</h4>
                        <Link to="/profile">Build Profile</Link>
                        <Link to="/generate">Generate Resume</Link>
                        <Link to="/dashboard">Dashboard</Link>
                    </div>
                    <div className="footer-col">
                        <h4>Connect</h4>
                        <a href="#" aria-label="GitHub"><FaGithub /> GitHub</a>
                        <a href="#" aria-label="LinkedIn"><FaLinkedin /> LinkedIn</a>
                        <a href="#" aria-label="Twitter"><FaTwitter /> Twitter</a>
                    </div>
                </div>
            </div>
            <div className="footer-bottom container">
                <span>© 2026 ResumeForge AI. All rights reserved.</span>
            </div>
        </footer>
    )
}
