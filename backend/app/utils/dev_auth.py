"""
TESTING ONLY: built-in dev users used when AUTH_DISABLED=true.

A dev doctor and a dev patient (linked to that doctor) are created on first
use. Their passwords are random and never shown, so they cannot be used to
log in normally.
"""
import secrets

from sqlalchemy.orm import Session

from app.models.user import Doctor, Patient

DEV_DOCTOR_EMAIL = "dev.doctor@glucotwin.local"
DEV_PATIENT_EMAIL = "dev.patient@glucotwin.local"


def _unusable_password_hash() -> str:
    from app.utils.auth import hash_password  # avoid import cycle
    return hash_password(secrets.token_urlsafe(32))


def get_dev_doctor(db: Session) -> Doctor:
    doctor = db.query(Doctor).filter(Doctor.email == DEV_DOCTOR_EMAIL).first()
    if doctor is None:
        doctor = Doctor(
            email=DEV_DOCTOR_EMAIL,
            full_name="Dev Doctor",
            hashed_password=_unusable_password_hash(),
        )
        db.add(doctor)
        db.commit()
        db.refresh(doctor)
    return doctor


def get_dev_patient(db: Session) -> Patient:
    patient = db.query(Patient).filter(Patient.email == DEV_PATIENT_EMAIL).first()
    if patient is None:
        doctor = get_dev_doctor(db)
        patient = Patient(
            email=DEV_PATIENT_EMAIL,
            full_name="Dev Patient",
            hashed_password=_unusable_password_hash(),
            diabetes_type="type1",
            doctor_id=doctor.id,
        )
        db.add(patient)
        db.commit()
        db.refresh(patient)
    return patient


def get_dev_user(db: Session, role: str):
    return get_dev_doctor(db) if role == "doctor" else get_dev_patient(db)
