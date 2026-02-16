/**
 * API client for ResumeForge backend
 */
import { supabase } from './supabaseClient'

const API_BASE = "http://localhost:8000/api";

async function getAuthHeaders() {
    const { data: { session } } = await supabase.auth.getSession()
    const headers = { "Content-Type": "application/json" }
    if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`
    }
    return headers
}

async function request(endpoint, options = {}) {
    const headers = await getAuthHeaders()
    const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: { ...headers, ...options.headers },
        ...options,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        const error = new Error(err.detail || "API request failed");
        error.status = res.status;
        throw error;
    }
    return res;
}

// --- Profile ---
export async function saveProfile(profileData) {
    const body = {
        full_name: profileData.fullName,
        email: profileData.email,
        phone: profileData.phone,
        location: profileData.location,
        linkedin: profileData.linkedin,
        github: profileData.github,
        portfolio: profileData.portfolio,
        education: profileData.education || [],
        experience: profileData.experience || [],
        projects: profileData.projects || [],
        skills: profileData.skills || "",
        languages: profileData.languages || "English",
    };
    const res = await request("/profile", { method: "POST", body: JSON.stringify(body) });
    return res.json();
}

export async function getProfile(profileId) {
    const res = await request(`/profile/${profileId}`);
    return res.json();
}

export async function getProfileByEmail(email) {
    const res = await request(`/profile/email/${encodeURIComponent(email)}`);
    return res.json();
}

export async function getMyProfile() {
    const res = await request("/me/profile");
    return res.json();
}

// --- Resume Generation ---
export async function generateResume(profileId, company, role, jdText, options = {}) {
    const res = await request("/generate", {
        method: "POST",
        body: JSON.stringify({
            profile_id: profileId, company, role, jd_text: jdText,
            include_cover_letter: options.coverLetter || false,
            include_cold_email: options.coldEmail || false,
        }),
    });
    return res.json();
}

// --- Resume List ---
export async function getResumes(profileId) {
    const res = await request(`/resumes/${profileId}`);
    return res.json();
}

export async function getResumeById(resumeId) {
    const res = await request(`/resume/${resumeId}`);
    return res.json();
}

// --- Status Update ---
export async function updateResumeStatus(resumeId, status) {
    const res = await request(`/resume/${resumeId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
    return res.json();
}

// --- PDF Download ---
export function getResumeDownloadUrl(resumeId) {
    return `${API_BASE}/resume/${resumeId}/pdf`;
}

// --- Usage & Payments ---
export async function getUsage(profileId) {
    const res = await request(`/usage/${profileId}`);
    return res.json();
}

export async function createPaymentOrder(profileId, plan) {
    const res = await request("/payment/create-order", {
        method: "POST",
        body: JSON.stringify({ profile_id: profileId, plan }),
    });
    return res.json();
}

export async function verifyPayment(data) {
    const res = await request("/payment/verify", {
        method: "POST",
        body: JSON.stringify(data),
    });
    return res.json();
}
