from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import CodeSnippet, User

router = APIRouter(prefix="/api/snippets", tags=["Code Snippets"])


class SnippetCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    language: str = Field(default="Python", max_length=50)
    tags: Optional[List[str]] = Field(default_factory=list)
    code: str = Field(min_length=1)


class SnippetUpdate(BaseModel):
    title: Optional[str] = None
    language: Optional[str] = None
    tags: Optional[List[str]] = None
    code: Optional[str] = None
    favorite: Optional[bool] = None


@router.get("")
def list_snippets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippets: List[Any] = (
        db.query(CodeSnippet)
        .filter(CodeSnippet.user_id == current_user.id)
        .order_by(CodeSnippet.created_at.desc())
        .all()
    )
    return {
        "snippets": [
            {
                "id": s.id,
                "title": s.title,
                "language": s.language,
                "tags": s.tags or [],
                "code": s.code,
                "favorite": bool(s.favorite),
                "created_at": s.created_at.isoformat() if getattr(s, "created_at", None) else None,
            }
            for s in snippets
        ]
    }


@router.post("")
def create_snippet(
    payload: SnippetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet = CodeSnippet(
        user_id=current_user.id,
        title=payload.title.strip(),
        language=payload.language.strip(),
        tags=payload.tags or [],
        code=payload.code,
        favorite=0,
    )
    db.add(snippet)
    db.commit()
    db.refresh(snippet)
    s: Any = snippet
    return {
        "id": s.id,
        "title": s.title,
        "language": s.language,
        "tags": s.tags or [],
        "code": s.code,
        "favorite": bool(s.favorite),
        "created_at": s.created_at.isoformat() if getattr(s, "created_at", None) else None,
    }


@router.patch("/{snippet_id}")
def update_snippet(
    snippet_id: int,
    payload: SnippetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet: Any = (
        db.query(CodeSnippet)
        .filter(CodeSnippet.id == snippet_id, CodeSnippet.user_id == current_user.id)
        .first()
    )
    if not snippet:
        raise HTTPException(status_code=404, detail="Snippet not found")

    if payload.title is not None:
        setattr(snippet, "title", payload.title.strip())
    if payload.language is not None:
        setattr(snippet, "language", payload.language.strip())
    if payload.tags is not None:
        setattr(snippet, "tags", payload.tags)
    if payload.code is not None:
        setattr(snippet, "code", payload.code)
    if payload.favorite is not None:
        setattr(snippet, "favorite", 1 if payload.favorite else 0)

    db.commit()
    db.refresh(snippet)
    return {
        "id": snippet.id,
        "title": snippet.title,
        "language": snippet.language,
        "tags": snippet.tags or [],
        "code": snippet.code,
        "favorite": bool(snippet.favorite),
        "created_at": snippet.created_at.isoformat() if getattr(snippet, "created_at", None) else None,
    }


@router.delete("/{snippet_id}")
def delete_snippet(
    snippet_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    snippet = (
        db.query(CodeSnippet)
        .filter(CodeSnippet.id == snippet_id, CodeSnippet.user_id == current_user.id)
        .first()
    )
    if not snippet:
        raise HTTPException(status_code=404, detail="Snippet not found")

    db.delete(snippet)
    db.commit()
    return {"message": "Snippet deleted successfully"}
