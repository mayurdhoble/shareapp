import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HiOutlineBars3, HiOutlineXMark, HiOutlineArrowRightOnRectangle } from 'react-icons/hi2'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
    const [open, setOpen] = useState(false)
    const { user, signOut } = useAuth()
    const navigate = useNavigate()

    const handleLogout = async () => {
        await signOut()
        navigate('/')
    }

    return (
        <motion.nav
            className="navbar glass-card"
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
        >
            <div className="container nav-container">
                <NavLink to="/" className="nav-logo">⚡ ResumeForge</NavLink>

                <div className={`nav-links ${open ? 'open' : ''}`}>
                    <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
                    {user ? (
                        <>
                            <NavLink to="/dashboard" onClick={() => setOpen(false)}>Dashboard</NavLink>
                            <NavLink to="/profile" onClick={() => setOpen(false)}>Profile</NavLink>
                            <NavLink to="/generate" onClick={() => setOpen(false)}>Generate</NavLink>
                            <button className="nav-logout" onClick={() => { handleLogout(); setOpen(false) }}>
                                <HiOutlineArrowRightOnRectangle /> Logout
                            </button>
                        </>
                    ) : (
                        <NavLink to="/auth" className="btn-primary nav-cta" onClick={() => setOpen(false)}>
                            Get Started
                        </NavLink>
                    )}
                </div>

                <button className="nav-toggle" onClick={() => setOpen(!open)}>
                    {open ? <HiOutlineXMark /> : <HiOutlineBars3 />}
                </button>
            </div>
        </motion.nav>
    )
}
