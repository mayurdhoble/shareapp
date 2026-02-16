"""PDF Resume Generator — matches the provided resume template layout."""
import io
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable, Table, TableStyle


BLACK = HexColor("#1a1a2e")
DARK = HexColor("#333333")
MUTED = HexColor("#555555")
ACCENT = HexColor("#2563eb")
DIVIDER = HexColor("#cccccc")

MARGIN = 18 * mm


def _styles():
    """Create paragraph styles matching the resume template."""
    ss = getSampleStyleSheet()
    styles = {
        "name": ParagraphStyle("Name", parent=ss["Title"], fontSize=20, leading=24,
                               textColor=BLACK, alignment=TA_CENTER, spaceAfter=2, fontName="Helvetica-Bold"),
        "contact": ParagraphStyle("Contact", parent=ss["Normal"], fontSize=8.5, leading=12,
                                  textColor=MUTED, alignment=TA_CENTER, spaceAfter=6),
        "section_title": ParagraphStyle("SectionTitle", parent=ss["Heading2"], fontSize=11, leading=14,
                                        textColor=BLACK, fontName="Helvetica-Bold", spaceAfter=4, spaceBefore=10,
                                        textTransform="uppercase"),
        "body": ParagraphStyle("Body", parent=ss["Normal"], fontSize=9, leading=13,
                               textColor=DARK, alignment=TA_JUSTIFY, fontName="Helvetica"),
        "bullet": ParagraphStyle("Bullet", parent=ss["Normal"], fontSize=9, leading=13,
                                 textColor=DARK, fontName="Helvetica", leftIndent=12, bulletIndent=0,
                                 spaceBefore=1, spaceAfter=1),
        "entry_title": ParagraphStyle("EntryTitle", parent=ss["Normal"], fontSize=10, leading=13,
                                      textColor=BLACK, fontName="Helvetica-Bold"),
        "entry_sub": ParagraphStyle("EntrySub", parent=ss["Normal"], fontSize=8.5, leading=11,
                                    textColor=MUTED, fontName="Helvetica"),
        "small": ParagraphStyle("Small", parent=ss["Normal"], fontSize=8, leading=10,
                                textColor=MUTED, fontName="Helvetica"),
    }
    return styles


def generate_pdf(profile: dict, content: dict) -> bytes:
    """Generate a PDF resume matching the template layout. Returns PDF bytes."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
                            leftMargin=MARGIN, rightMargin=MARGIN,
                            topMargin=14 * mm, bottomMargin=14 * mm)
    s = _styles()
    story = []

    # --- HEADER ---
    name = profile.get("full_name", "Your Name")
    story.append(Paragraph(name, s["name"]))

    contact_parts = []
    if profile.get("email"): contact_parts.append(profile["email"])
    if profile.get("phone"): contact_parts.append(profile["phone"])
    if profile.get("location"): contact_parts.append(profile["location"])
    if profile.get("github"): contact_parts.append(profile["github"])
    if profile.get("linkedin"): contact_parts.append(profile["linkedin"])
    if contact_parts:
        story.append(Paragraph(" &nbsp;|&nbsp; ".join(contact_parts), s["contact"]))

    story.append(HRFlowable(width="100%", thickness=1, color=DIVIDER, spaceAfter=6))

    # --- PROFILE / SUMMARY ---
    summary = content.get("profile_summary", "")
    if summary:
        story.append(Paragraph("PROFILE", s["section_title"]))
        story.append(Paragraph(summary, s["body"]))
        story.append(Spacer(1, 4))

    # --- PROFESSIONAL EXPERIENCE ---
    experiences = content.get("experience", [])
    if experiences:
        story.append(Paragraph("PROFESSIONAL EXPERIENCE", s["section_title"]))
        story.append(HRFlowable(width="100%", thickness=0.5, color=DIVIDER, spaceAfter=4))
        for exp in experiences:
            title_line = f"<b>{exp.get('position', '')}</b>, {exp.get('company', '')}"
            date_line = f"{exp.get('start_date', '')} – {exp.get('end_date', '')}"
            loc = exp.get("location", "")

            # Two-column: title left, date right
            title_data = [[Paragraph(title_line, s["entry_title"]),
                           Paragraph(date_line, s["entry_sub"])]]
            t = Table(title_data, colWidths=["75%", "25%"])
            t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"),
                                   ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                                   ("LEFTPADDING", (0, 0), (-1, -1), 0),
                                   ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                                   ("TOPPADDING", (0, 0), (-1, -1), 0),
                                   ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
            story.append(t)
            if loc:
                story.append(Paragraph(loc, s["entry_sub"]))

            for bullet in exp.get("bullets", []):
                story.append(Paragraph(f"• {bullet}", s["bullet"]))
            story.append(Spacer(1, 4))

    # --- PROJECTS ---
    projects = content.get("projects", [])
    if projects:
        story.append(Paragraph("PROJECTS", s["section_title"]))
        story.append(HRFlowable(width="100%", thickness=0.5, color=DIVIDER, spaceAfter=4))
        for proj in projects:
            story.append(Paragraph(f"<b>{proj.get('name', '')}</b>", s["entry_title"]))
            for bullet in proj.get("bullets", []):
                story.append(Paragraph(f"• {bullet}", s["bullet"]))
            story.append(Spacer(1, 3))

    # --- SKILLS ---
    skills = content.get("skills", {})
    if skills:
        story.append(Paragraph("SKILLS", s["section_title"]))
        story.append(HRFlowable(width="100%", thickness=0.5, color=DIVIDER, spaceAfter=4))
        tech = skills.get("technical", "")
        soft = skills.get("soft", "")
        if tech:
            story.append(Paragraph(f"<b>Technical Skills:</b> {tech}", s["body"]))
        if soft:
            story.append(Paragraph(f"<b>Soft Skills:</b> {soft}", s["body"]))
        story.append(Spacer(1, 4))

    # --- EDUCATION ---
    education = profile.get("education", [])
    if education:
        story.append(Paragraph("EDUCATION", s["section_title"]))
        story.append(HRFlowable(width="100%", thickness=0.5, color=DIVIDER, spaceAfter=4))
        for edu in education:
            degree = edu.get("degree", "")
            uni = edu.get("university", "")
            dates = f"{edu.get('startDate', '')} – {edu.get('endDate', '')}"
            cgpa = edu.get("cgpa", "")

            edu_data = [[Paragraph(f"<b>{degree}</b>, {uni}", s["entry_title"]),
                         Paragraph(dates, s["entry_sub"])]]
            t = Table(edu_data, colWidths=["75%", "25%"])
            t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"),
                                   ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                                   ("LEFTPADDING", (0, 0), (-1, -1), 0),
                                   ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                                   ("TOPPADDING", (0, 0), (-1, -1), 0),
                                   ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
            story.append(t)
            if cgpa:
                story.append(Paragraph(f"GPA/Percentage: {cgpa}", s["entry_sub"]))
            story.append(Spacer(1, 3))

    # --- LANGUAGES ---
    langs = profile.get("languages", "")
    if langs:
        story.append(Paragraph("LANGUAGES", s["section_title"]))
        story.append(HRFlowable(width="100%", thickness=0.5, color=DIVIDER, spaceAfter=4))
        story.append(Paragraph(langs if isinstance(langs, str) else ", ".join(langs), s["body"]))

    doc.build(story)
    return buf.getvalue()
