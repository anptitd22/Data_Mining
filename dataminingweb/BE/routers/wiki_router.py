from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from repositories.vector_db_repo import vector_db
from core.models_loader import models_loader

router = APIRouter()

@router.get("/articles")
def get_articles(skip: int = 0, limit: int = 12):
    """Danh sách bài viết tóm tắt với phân trang"""
    articles = vector_db.get_articles(skip, limit)
    total = vector_db.get_total_articles()
    return {
        "items": articles,
        "total": total,
        "skip": skip,
        "limit": limit
    }

@router.get("/articles/{slug}")
def get_article_detail(slug: str):
    """Nội dung bài viết đầy đủ theo slug"""
    article = vector_db.get_article_by_slug(slug)
    if not article:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài viết")
    return article

@router.get("/categories")
def get_categories():
    """Cây thư mục danh mục"""
    return vector_db.get_categories()

@router.get("/search")
def search_wiki(q: str = Query(..., min_length=1), skip: int = 0, limit: int = 10):
    """Tìm kiếm kết hợp Vector và Text với phân trang"""
    # 1. Text search trên tiêu đề (Dùng skip/limit)
    text_results, total_text = vector_db.text_search(q, skip=skip, limit=limit)
    
    # 2. Vector search (Chỉ lấy top_k nhỏ để bổ trợ)
    query_vec = models_loader.get_embedding(q)
    vector_results = vector_db.search(query_vec, top_k=5)
    
    vector_articles = []
    seen_ids = {a['id'] for a in text_results}
    
    for res in vector_results:
        parent_id = res['parent_id']
        if parent_id not in seen_ids:
            for art in vector_db.get_articles(limit=1000): # Tìm trong pool rộng
                if art['id'] == parent_id:
                    vector_articles.append(art)
                    seen_ids.add(parent_id)
                    break
                    
    return {
        "text_matches": text_results,
        "semantic_matches": vector_articles,
        "total_text": total_text
    }

@router.get("/semantic-search")
def semantic_search(q: str = Query(..., min_length=1), limit: int = 10):
    """Tìm kiếm ngữ nghĩa thuần túy, trả về top K kết quả với score và nội dung chunk"""
    query_vec = models_loader.get_embedding(q)
    vector_results = vector_db.search(query_vec, top_k=limit)
    
    results = []
    for res in vector_results:
        results.append({
            "id": res['parent_id'],
            "title": res['parent_title'],
            "content": res['content'], # Chi tiết cái chunk đấy
            "score": res['score'], # Khoảng cách L2
            "tags": ["Wikipedia", "Vietnam"] # Mặc định
        })
        
    return results

@router.get("/articles/{slug}/related")
def get_related(slug: str):
    """Các bài viết liên quan dựa trên độ tương đồng vector"""
    return vector_db.get_related_articles(slug)
