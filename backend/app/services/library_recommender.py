"""Algorithm 7: Smart Library Book Recommendation (TF-IDF Content + Borrowing History Filtering)."""

import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Book, BookIssue, Student, Subject

GENERIC_ACADEMIC_STOPWORDS = {
    "engineering", "systems", "system", "science", "sciences", "technology", "technologies",
    "fundamentals", "introduction", "principles", "applications", "application", "design",
    "analysis", "management", "theory", "concepts", "concept", "advanced", "modern",
    "basics", "basic", "practical", "computing", "computer", "programming", "lab",
}


def _specific_tokens(text: str) -> set[str]:
    return {
        tok for tok in re.findall(r"[a-z0-9\+\.#]+", text.lower())
        if len(tok) > 2 and tok not in GENERIC_ACADEMIC_STOPWORDS
    }


def _phrase_in_text(phrase: str, text: str) -> bool:
    p = phrase.strip().lower()
    if not p:
        return False
    return bool(re.search(rf"(?<!\w){re.escape(p)}(?!\w)", text.lower()))


def recommend_books_for_student(db: Session, student: Student, top_n: int = 6) -> dict:
    books = list(db.scalars(select(Book).order_by(Book.id)).all())
    if not books:
        return {"registerNo": student.register_no, "recommendations": []}

    issues = list(db.scalars(select(BookIssue).where(BookIssue.student_reg_no == student.register_no)).all())
    # Exclude all books already borrowed (both actively issued and previously returned) to keep recommendations novel.
    past_book_ids = {i.book_id for i in issues}

    # Gather enrolled & weak subjects
    dept_subjects = list(db.scalars(select(Subject).where(Subject.department_code == student.department_code)).all())
    current_subjects = [s for s in dept_subjects if s.semester == student.semester] or dept_subjects[:4]

    weak_subjects: list[str] = []
    for sem in (student.semester_results or []):
        for sub in sem.get("subjects", []):
            if sub.get("result") == "FAIL" or sub.get("total", 100) < 65:
                weak_subjects.append(sub.get("name", ""))

    # Build rich student query text
    skills = list(student.skills or [])
    projects_txt = " ".join(p.get("title", "") + " " + p.get("description", "") for p in (student.projects or []))
    past_books_txt = " ".join(
        f"{b.title} {b.category} {' '.join(b.tags or [])}"
        for b in books if b.id in past_book_ids
    )
    query_parts = [
        student.department_name,
        " ".join(skills * 2),
        " ".join([s.name for s in current_subjects] * 2),
        " ".join(weak_subjects * 3),
        projects_txt,
        past_books_txt,
    ]
    student_profile_doc = " ".join(p for p in query_parts if p).strip() or student.department_name

    # Build book documents
    book_docs = [
        f"{b.title} {b.title} {b.category} {b.author} {' '.join(b.tags or [])}"
        for b in books
    ]

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    tfidf = vectorizer.fit_transform([student_profile_doc] + book_docs)
    sims = cosine_similarity(tfidf[0:1], tfidf[1:]).flatten()

    # Co-borrowing boost from peers in same department
    peer_regs = [
        s.register_no for s in db.scalars(select(Student).where(Student.department_code == student.department_code)).all()
        if s.register_no != student.register_no
    ]
    peer_issues = list(db.scalars(select(BookIssue).where(BookIssue.student_reg_no.in_(peer_regs))).all()) if peer_regs else []
    peer_counts: dict[str, int] = {}
    for pi in peer_issues:
        peer_counts[pi.book_id] = peer_counts.get(pi.book_id, 0) + 1
    max_peer = max(peer_counts.values()) if peer_counts else 1

    scored: list[dict] = []
    past_cats = {b.category for b in books if b.id in past_book_ids}
    subj_token_map = [(s.name, _specific_tokens(s.name)) for s in current_subjects]
    weak_token_map = [(w, _specific_tokens(w)) for w in weak_subjects if w]

    for idx, b in enumerate(books):
        if b.id in past_book_ids:
            continue
        content_score = float(sims[idx])
        collab_score = peer_counts.get(b.id, 0) / max_peer
        avail_bonus = 0.05 if b.available > 0 else -0.15
        combined = 0.78 * content_score + 0.17 * collab_score + avail_bonus
        match_pct = max(5, min(99, round(combined * 130)))

        reasons: list[str] = []
        b_full_text = f"{b.title} {b.category} {' '.join(b.tags or [])}".lower()
        b_title_tags_tokens = _specific_tokens(f"{b.title} {' '.join(b.tags or [])}")

        matched_skills = [sk for sk in skills if _phrase_in_text(sk, b_full_text)]
        if matched_skills:
            reasons.append(f"Aligns with your skill: {matched_skills[0]}")

        matched_weak = [w for w, toks in weak_token_map if toks and (toks & b_title_tags_tokens)]
        if matched_weak:
            reasons.append(f"Reinforces course area: {matched_weak[0].title()}")
        else:
            matched_subjs = [sname for sname, toks in subj_token_map if toks and (toks & b_title_tags_tokens)]
            if matched_subjs:
                reasons.append(f"Supports {student.department_code} course: {matched_subjs[0]}")

        if b.category in past_cats:
            reasons.append(f"Matches your borrowing interest in {b.category}")
        if peer_counts.get(b.id, 0) > 0 and len(reasons) < 2:
            reasons.append(f"Popular among {student.department_code} peers")
        if not reasons:
            reasons.append(f"Relevant {b.category} reference for {student.department_code}")

        scored.append({
            "bookId": b.id,
            "title": b.title,
            "author": b.author,
            "category": b.category,
            "shelf": b.shelf,
            "available": b.available,
            "copies": b.copies,
            "matchScore": match_pct,
            "reasons": reasons[:2],
        })

    scored.sort(key=lambda x: (x["matchScore"], x["available"] > 0), reverse=True)
    return {
        "registerNo": student.register_no,
        "studentName": student.name,
        "departmentCode": student.department_code,
        "profileSignals": {
            "skills": skills,
            "activeCourses": [s.name for s in current_subjects],
            "borrowedHistoryCount": len(past_book_ids),
        },
        "recommendations": scored[:top_n],
    }
