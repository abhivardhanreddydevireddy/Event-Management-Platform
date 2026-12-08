import re
from datetime import datetime
from typing import Any


EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
PHONE_ALLOWED_REGEX = re.compile(r"^[0-9+\-\s().]+$")


def validate_dynamic_answers(
    form_schema: list[dict[str, Any]],
    submitted_answers: dict[str, Any],
) -> tuple[dict[str, Any], dict[str, str]]:
    """
    Validates submitted registration answers against the event's dynamic form schema.
    Returns (cleaned_answers, field_errors).
    """
    cleaned: dict[str, Any] = {}
    errors: dict[str, str] = {}

    for field in form_schema:
        field_id = field.get("id")
        if not field_id:
            continue

        label = field.get("label") or field_id
        ftype = field.get("type", "short_text")
        required = bool(field.get("required", False))
        options = field.get("options") or []
        rules = field.get("rules") or {}

        raw_value = submitted_answers.get(field_id)

        # Normalize empty values
        is_empty = (
            raw_value is None
            or (isinstance(raw_value, str) and raw_value.strip() == "")
            or (isinstance(raw_value, list) and len(raw_value) == 0)
        )

        if ftype == "checkbox" and not options:
            # Single boolean agreement checkbox
            bool_val = bool(raw_value)
            if required and not bool_val:
                errors[field_id] = f"{label} is required."
                continue
            cleaned[field_id] = bool_val
            continue

        if is_empty:
            if required:
                errors[field_id] = f"{label} is required."
            else:
                cleaned[field_id] = [] if ftype == "checkbox" else ""
            continue

        if ftype in ("short_text", "long_text"):
            val = str(raw_value).strip()
            min_len = rules.get("minLength")
            max_len = rules.get("maxLength")
            if min_len is not None and len(val) < int(min_len):
                errors[field_id] = f"{label} must be at least {min_len} characters."
                continue
            if max_len is not None and len(val) > int(max_len):
                errors[field_id] = f"{label} must be at most {max_len} characters."
                continue
            cleaned[field_id] = val

        elif ftype == "email":
            val = str(raw_value).strip()
            if not EMAIL_REGEX.match(val):
                errors[field_id] = f"Enter a valid email address for {label}."
                continue
            cleaned[field_id] = val.lower()

        elif ftype == "phone":
            val = str(raw_value).strip()
            digits = re.sub(r"\D", "", val)
            if not PHONE_ALLOWED_REGEX.match(val) or not (7 <= len(digits) <= 15):
                errors[field_id] = f"Enter a valid phone number for {label}."
                continue
            cleaned[field_id] = val

        elif ftype == "number":
            try:
                num = float(raw_value)
                if num.is_integer():
                    num = int(num)
            except (TypeError, ValueError):
                errors[field_id] = f"{label} must be a valid number."
                continue
            min_val = rules.get("minValue")
            max_val = rules.get("maxValue")
            if min_val is not None and num < float(min_val):
                errors[field_id] = f"{label} must be at least {min_val}."
                continue
            if max_val is not None and num > float(max_val):
                errors[field_id] = f"{label} must be at most {max_val}."
                continue
            cleaned[field_id] = num

        elif ftype in ("dropdown", "radio"):
            val = str(raw_value).strip()
            if options and val not in options:
                errors[field_id] = f"Invalid selection for {label}."
                continue
            cleaned[field_id] = val

        elif ftype == "checkbox":
            if not isinstance(raw_value, list):
                errors[field_id] = f"{label} must be a list of selections."
                continue
            selected = [str(item).strip() for item in raw_value if str(item).strip()]
            if required and len(selected) == 0:
                errors[field_id] = f"Select at least one option for {label}."
                continue
            if options and any(item not in options for item in selected):
                errors[field_id] = f"Invalid option selected for {label}."
                continue
            cleaned[field_id] = selected

        elif ftype == "date":
            val = str(raw_value).strip()
            try:
                datetime.strptime(val, "%Y-%m-%d")
            except ValueError:
                errors[field_id] = f"{label} must be a valid date (YYYY-MM-DD)."
                continue
            cleaned[field_id] = val

        elif ftype == "file_upload":
            val = str(raw_value).strip()
            cleaned[field_id] = val

        else:
            cleaned[field_id] = raw_value

    return cleaned, errors


def extract_participant_summary(
    form_schema: list[dict[str, Any]],
    cleaned_answers: dict[str, Any],
) -> tuple[str | None, str | None, str | None]:
    """Extracts primary name, email, and phone from dynamic form answers for indexing/search."""
    name: str | None = None
    email: str | None = None
    phone: str | None = None

    for field in form_schema:
        fid = field.get("id", "")
        ftype = field.get("type", "")
        label = (field.get("label") or "").lower()
        val = cleaned_answers.get(fid)
        if not val or not isinstance(val, str):
            continue

        if email is None and (ftype == "email" or "email" in label or "email" in fid):
            email = val
        elif phone is None and (ftype == "phone" or "phone" in label or "mobile" in label or "phone" in fid):
            phone = val
        elif name is None and ("name" in label or "name" in fid):
            name = val

    # Fallback: use first short_text field as name if no label contained 'name'
    if name is None:
        for field in form_schema:
            fid = field.get("id", "")
            if field.get("type") == "short_text" and isinstance(cleaned_answers.get(fid), str):
                candidate = cleaned_answers[fid].strip()
                if candidate:
                    name = candidate
                    break

    return name, email, phone
