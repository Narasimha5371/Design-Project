from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from routes.auth import get_current_user
from workers.generator_worker import generate_content
from workers.translation_worker import translate_content

router = APIRouter()


class GeneratePayload(BaseModel):
    input_text: str


class TranslatePayload(BaseModel):
    content: dict
    target_language: str


@router.post("/generate")
def generate(payload: GeneratePayload, current_user=Depends(get_current_user)):
    try:
        result = generate_content(payload.input_text)
        return {"data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/translate")
def translate(payload: TranslatePayload, current_user=Depends(get_current_user)):
    try:
        translated = translate_content(payload.content, payload.target_language)
        return {"data": translated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
