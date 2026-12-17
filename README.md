# CareerConnect — Skill-Based Job Portal (MERN + FastAPI)

A full-stack job portal built with the **MERN stack** and a **Python FastAPI** resume-parsing microservice. Employers post jobs with required skills (or auto-extracted skills from job descriptions), while job seekers browse, bookmark, apply, and rank open roles by exact skill overlap.

## Screenshots

| Home & Live Skill Analysis | Resume Skill Matcher |
| :---: | :---: |
| ![Home Hero & Live Stats](docs/screenshots/01-home-hero.png) | ![Resume Skill Matcher](docs/screenshots/02-resume-match.png) |

| Public Job Directory | Employer Applicants Workspace |
| :---: | :---: |
| ![Public Job Directory](docs/screenshots/03-all-jobs.png) | ![Employer Applicants Workspace](docs/screenshots/04-employer-applicants.png) |

> *Note: The images above are rendered UI previews of the upgraded interface using seeded sample data.*

## Key Features
- **1-Click Recruiter Demo Accounts:** Instant **Demo Job Seeker** and **Demo Employer** login buttons on `/login` that auto-seed 8 sample tech roles, a pre-parsed PDF resume (`23` extracted skills with realistic match spreads from `50%` to `100%`), and 1 pending sample applicant for immediate employer evaluation.
- **Unified Skill-Matching Engine:** Shared **76-skill taxonomy** and synced alias normalizer across FastAPI and Express (`round(matchedRequiredSkills / totalRequiredSkills * 100)`), showing **Extracted Skills**, **Matched Skills**, and **Missing Skills** per role.
- **Multi-Format Resume Parsing (`.pdf`, `.docx`, Images):** FastAPI extracts text via `PyMuPDF` (PDF), stdlib OOXML parsing (DOCX body, headers, and footers), and `Tesseract OCR` (images), with a resilient Node.js Central Directory DOCX and PDF fallback if the Python service is offline.
- **Automatic JD Skill Extraction & Profile Studio:** Automatically extracts required skills from job titles/descriptions when an employer leaves skill tags blank, validates 5 MB upload limits across avatars/resumes, and includes a dark/light theme switcher with role-gated navigation.
- **Duplicate Application Protection & Role Workflows:** Prevents duplicate applications per user/job, keeps public job browsing open without a login wall, displays candidate fit scores for both Job Seekers and Employers, and supports status updates (`Pending` / `Accepted` / `Rejected`).

## Tech Stack
- **Frontend:** React 18, Vite, React Router, Axios, React Hot Toast, React Icons
- **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT (`httpOnly` cookies), bcrypt, Cloudinary (optional), express-fileupload
- **Resume Parser:** Python, FastAPI, Uvicorn, PyMuPDF (`fitz`), Pillow, Tesseract OCR (`pytesseract`)

## Local Setup

### 1. Backend (`backend/`)
```bash
cd backend
cp .env.example .env   # Fill in DB_URL and JWT_SECRET_KEY (Cloudinary keys optional)
npm install
npm run seed           # (Optional) Seeds demo accounts, 8 sample jobs & 1 sample applicant
npm run dev            # Runs on http://localhost:4000
```

### 2. Resume Parser (`resume-parser/`)
```bash
cd resume-parser
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env   # Defaults to VITE_API_URL=http://localhost:4000
npm install
npm run dev            # Opens at http://localhost:5173
```

## Production Build Check
```bash
cd frontend
npm run build
npm run preview
```

## Author
**Nimesh Shetty** — [LinkedIn](https://linkedin.com/in/nimesh-shetty07) · [GitHub](https://github.com/Nimesh-sh07)
