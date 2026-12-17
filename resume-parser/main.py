from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import fitz  # PyMuPDF
import pytesseract
from PIL import Image, UnidentifiedImageError
import tempfile
import zipfile
import xml.etree.ElementTree as ET
import os
import re

app = FastAPI(title="Job Portal Resume Parser")

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:4000,http://localhost:5173"
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Unified canonical skill taxonomy (matches backend/utils/skillMatcher.js)
SKILL_KEYWORDS = [
    "python", "javascript", "typescript", "java", "c++", "c#", "kotlin", "swift", "golang", "rust", "php",
    "react", "react native", "next.js", "vue", "angular", "html", "css", "tailwind", "bootstrap",
    "redux", "node.js", "express", "django", "flask", "fastapi", "spring boot",
    "mongodb", "mysql", "postgresql", "sql", "nosql", "redis", "firebase", "graphql", "rest api",
    "aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "github actions", "linux", "git", "github",
    "machine learning", "deep learning", "data science", "nlp", "natural language processing",
    "artificial intelligence", "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
    "power bi", "tableau", "excel", "salesforce",
    "flutter", "android", "ios", "expo", "jest", "cypress", "playwright",
    "photoshop", "illustrator", "figma", "ui/ux", "agile", "scrum", "project management", "financial analysis"
]

# Synced aliases with backend/utils/skillMatcher.js
SAFE_LOWER_ALIASES = {
    "nodejs": "node.js",
    "expressjs": "express",
    "express.js": "express",
    "nextjs": "next.js",
    "reactjs": "react",
    "react.js": "react",
    "reactnative": "react native",
    "tailwindcss": "tailwind",
    "tailwind css": "tailwind",
    "rest apis": "rest api",
    "restful": "rest api",
    "restful api": "rest api",
    "postgres": "postgresql",
    "mongo": "mongodb",
    "amazon web services": "aws",
    "google cloud": "gcp",
    "google cloud platform": "gcp",
    "microsoft azure": "azure",
    "k8s": "kubernetes",
}


def extract_skills(text: str):
    """Extract canonical skills using whole-token boundaries to avoid false positives."""
    if not text:
        return []
    text_lower = text.lower()
    matched = set()

    for kw in SKILL_KEYWORDS:
        pattern = r"(?<![a-z0-9+#.])" + re.escape(kw) + r"(?![a-z0-9+#])"
        if re.search(pattern, text_lower):
            matched.add(kw)

    for alias, canonical in SAFE_LOWER_ALIASES.items():
        pattern = r"(?<![a-z0-9+#.])" + re.escape(alias) + r"(?![a-z0-9+#])"
        if re.search(pattern, text_lower):
            matched.add(canonical)

    # Case-sensitive checks for short uppercase acronyms/languages
    if re.search(r"\bGo\b", text):
        matched.add("golang")
    if re.search(r"\bAI\b", text):
        matched.add("artificial intelligence")
    if re.search(r"\bML\b", text):
        matched.add("machine learning")

    return sorted(matched)


def extract_docx_text(file_path: str) -> str:
    """Extract paragraph, table, header, and footer text from a .docx file using stdlib."""
    parts = []
    with zipfile.ZipFile(file_path, "r") as zf:
        names = zf.namelist()
        if "word/document.xml" not in names:
            raise ValueError("Invalid DOCX archive: missing word/document.xml")
        targets = ["word/document.xml"] + sorted(
            n for n in names if re.match(r"^word/(header|footer)\d*\.xml$", n, re.IGNORECASE)
        )
        for name in targets:
            xml_bytes = zf.read(name)
            root = ET.fromstring(xml_bytes)
            for elem in root.iter():
                if elem.text and elem.text.strip():
                    parts.append(elem.text.strip())
    return " ".join(parts)


def extract_text_and_skills(file_path: str, suffix: str):
    text = ""
    ext = suffix.lower()
    try:
        if ext in [".jpg", ".jpeg", ".png", ".webp"]:
            with Image.open(file_path) as image:
                try:
                    text = pytesseract.image_to_string(image)
                except pytesseract.TesseractNotFoundError:
                    raise ValueError(
                        "Tesseract OCR binary is not installed on the server. Please upload a PDF or DOCX resume."
                    )
        elif ext == ".pdf":
            with fitz.open(file_path) as doc:
                text = "\n".join(page.get_text() for page in doc)
        elif ext == ".docx":
            text = extract_docx_text(file_path)
        else:
            raise ValueError("Unsupported file type. Upload PDF, DOCX, PNG, JPG, or WEBP.")
    except UnidentifiedImageError:
        raise ValueError("Could not read image content.")
    except ValueError:
        raise
    except Exception as e:
        raise ValueError(f"Parsing error: {str(e)}")

    skills = extract_skills(text)
    return {
        "text": text[:500],
        "skills": skills,
    }


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/upload-resume/")
async def upload_resume(file: UploadFile = File(...)):
    tmp_path = None
    try:
        suffix = os.path.splitext(file.filename or "")[1]
        if not suffix:
            return {"success": False, "error": "File has no extension"}

        contents = await file.read()
        if not contents:
            return {"success": False, "error": "Empty file upload detected."}
        if len(contents) > MAX_FILE_SIZE_BYTES:
            return {"success": False, "error": "File size exceeds 5MB limit."}

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(contents)
            tmp_path = tmp.name

        result = extract_text_and_skills(tmp_path, suffix)
        return {"success": True, "data": result}

    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
