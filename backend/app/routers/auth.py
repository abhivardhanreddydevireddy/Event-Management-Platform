from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Organization
from app.schemas import (
    AuthTokenOut,
    OrganizationLogin,
    OrganizationOut,
    OrganizationSignup,
    OrganizationUpdate,
)
from app.security import (
    create_access_token,
    get_current_organization,
    hash_password,
    verify_password,
)


router = APIRouter(prefix="/api/auth", tags=["Organization Auth"])


@router.post("/signup", response_model=AuthTokenOut, status_code=status.HTTP_201_CREATED)
def signup_organization(payload: OrganizationSignup, db: Session = Depends(get_db)):
    normalized_email = payload.email.lower().strip()
    existing = db.query(Organization).filter(Organization.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An organization with this email already exists.",
        )

    org = Organization(
        name=payload.name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        logo_url=payload.logo_url,
        description=payload.description.strip() if payload.description else None,
        is_active=True,
    )
    db.add(org)
    db.commit()
    db.refresh(org)

    token = create_access_token(str(org.id), role="organization", extra={"email": org.email})
    return AuthTokenOut(access_token=token, organization=OrganizationOut.model_validate(org))


@router.post("/login", response_model=AuthTokenOut)
def login_organization(payload: OrganizationLogin, db: Session = Depends(get_db)):
    normalized_email = payload.email.lower().strip()
    org = db.query(Organization).filter(Organization.email == normalized_email).first()
    if not org or not verify_password(payload.password, org.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not org.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This organization account has been deactivated by the platform admin.",
        )

    token = create_access_token(str(org.id), role="organization", extra={"email": org.email})
    return AuthTokenOut(access_token=token, organization=OrganizationOut.model_validate(org))


@router.get("/me", response_model=OrganizationOut)
def get_me(current_org: Organization = Depends(get_current_organization)):
    return current_org


@router.put("/me", response_model=OrganizationOut)
def update_me(
    payload: OrganizationUpdate,
    current_org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
):
    if payload.name is not None:
        current_org.name = payload.name.strip()
    if payload.phone is not None:
        current_org.phone = payload.phone.strip()
    if payload.logo_url is not None:
        current_org.logo_url = payload.logo_url
    if payload.description is not None:
        current_org.description = payload.description.strip()

    db.commit()
    db.refresh(current_org)
    return current_org
