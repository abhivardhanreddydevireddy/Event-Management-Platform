from fastapi import APIRouter, Depends, File, Query, UploadFile

from app.models import Organization
from app.security import get_current_organization
from app.utils.storage import save_upload_file


router = APIRouter(prefix="/api/uploads", tags=["Uploads"])


@router.post("/public-logo")
async def upload_org_logo_during_signup(file: UploadFile = File(...)):
    url = await save_upload_file(file, subfolder="org_logos", allow_documents=False)
    return {"url": url}


@router.post("/org")
async def upload_org_or_event_image(
    file: UploadFile = File(...),
    folder: str = Query(default="event_media", pattern="^(org_logos|event_media)$"),
    _current_org: Organization = Depends(get_current_organization),
):
    url = await save_upload_file(file, subfolder=folder, allow_documents=False)
    return {"url": url}


@router.post("/form-file")
async def upload_participant_form_file(file: UploadFile = File(...)):
    url = await save_upload_file(file, subfolder="form_files", allow_documents=True)
    return {"url": url, "filename": file.filename}
