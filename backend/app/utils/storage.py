import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile, status

from app.config import settings


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
FORM_FILE_EXTENSIONS = IMAGE_EXTENSIONS | {".pdf", ".doc", ".docx", ".txt"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_FORM_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


async def save_upload_file(
    upload: UploadFile,
    subfolder: str,
    allow_documents: bool = False,
) -> str:
    if not upload.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is missing a filename.",
        )

    ext = Path(upload.filename).suffix.lower()
    allowed = FORM_FILE_EXTENSIONS if allow_documents else IMAGE_EXTENSIONS
    if ext not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(allowed))}",
        )

    content = await upload.read()
    max_size = MAX_FORM_FILE_BYTES if allow_documents else MAX_IMAGE_BYTES
    if len(content) > max_size:
        limit_mb = max_size // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum size of {limit_mb} MB.",
        )

    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    target_dir = settings.UPLOAD_DIR / subfolder
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = target_dir / safe_name
    file_path.write_bytes(content)

    return f"/uploads/{subfolder}/{safe_name}"
