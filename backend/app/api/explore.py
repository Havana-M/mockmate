from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import CodeSnippet, DSAQuestion, Feedback, QuestionBankItem, User, UserCodingPreference

router = APIRouter(prefix="/api/explore", tags=["Explore Hub"])

ALL_DSA_TOPICS = [
    {"name": "Arrays", "category": "DSA", "description": "Master array operations, two-pointers, sliding window, and prefix sums."},
    {"name": "Strings", "category": "DSA", "description": "Practice pattern matching, string manipulation, and string parsing algorithms."},
    {"name": "Linked Lists", "category": "DSA", "description": "Pointers, reversals, cycle detection, and linked list node manipulation."},
    {"name": "Trees", "category": "DSA", "description": "Binary trees, BST traversals, depth-first search, and tree recursion."},
    {"name": "Graphs", "category": "DSA", "description": "BFS, DFS, shortest path, topological sort, and connected components."},
    {"name": "Dynamic Programming", "category": "DSA", "description": "Knapsack, memoization, tabular DP, and optimization problems."},
    {"name": "Sorting", "category": "DSA", "description": "Merge sort, quicksort, counting sort, and sorting applications."},
    {"name": "Searching", "category": "DSA", "description": "Binary search, search spaces, and lower/upper bound algorithms."}
]


@router.get("/summary")
def get_explore_summary(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
):

    # 1. Fetch DSA question count by topic from DB
    dsa_counts = (
        db.query(DSAQuestion.topic, func.count(DSAQuestion.id))
        .group_by(DSAQuestion.topic)
        .all()
    )
    dsa_map = {topic: count for topic, count in dsa_counts}

    # 2. Fetch Question Bank item count by topic from DB
    qb_counts = (
        db.query(QuestionBankItem.topic, func.count(QuestionBankItem.id))
        .group_by(QuestionBankItem.topic)
        .all()
    )
    qb_map = {topic: count for topic, count in qb_counts}

    # 3. Combine topics dynamically
    topics_list = []
    for topic_info in ALL_DSA_TOPICS:
        t_name = topic_info["name"]
        dsa_cnt = dsa_map.get(t_name, 0)
        qb_cnt = qb_map.get(t_name, 0)
        topics_list.append({
            "name": t_name,
            "category": topic_info["category"],
            "description": topic_info["description"],
            "dsa_questions_count": dsa_cnt,
            "question_bank_count": qb_cnt,
            "total_questions": dsa_cnt + qb_cnt,
        })

    # 4. User specific stats
    user_snippets_count = 0
    saved_pref = None
    if current_user:
        user_snippets_count = (
            db.query(CodeSnippet)
            .filter(CodeSnippet.user_id == current_user.id)
            .count()
        )
        pref_row = (
            db.query(UserCodingPreference)
            .filter(UserCodingPreference.user_id == current_user.id)
            .first()
        )
        if pref_row:
            saved_pref = {
                "difficulty": pref_row.difficulty,
                "topics": pref_row.topics or [],
            }

    # 5. Total count metrics across entire DB
    total_dsa_q = db.query(DSAQuestion).count()
    total_qb_q = db.query(QuestionBankItem).count()

    return {
        "topics": topics_list,
        "total_dsa_questions": total_dsa_q,
        "total_question_bank_items": total_qb_q,
        "user_snippets_count": user_snippets_count,
        "user_preferences": saved_pref or {"difficulty": "Medium", "topics": ["Arrays", "Strings"]},
        "recommended_tracks": [
            {
                "title": "DSA Coding Assessment",
                "description": "Practice standard LeetCode-style DSA questions tailored to your target difficulty and topics.",
                "action": "Start Coding Round",
                "href": "/coding-round",
                "icon": "Code2",
            },
            {
                "title": "Question Bank Practice",
                "description": "Browse and complete 50+ interview questions generated for specific technical roles.",
                "action": "Explore Questions",
                "href": "/question-bank",
                "icon": "CircleHelp",
            },
            {
                "title": "Code Snippets Library",
                "description": "Review and reuse your submitted solutions and saved problem snippets.",
                "action": "My Snippets",
                "href": "/code-snippets",
                "icon": "CodeXml",
            },
        ],
    }
