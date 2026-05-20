import pandas as pd
import faiss
import numpy as np
import os
import re
from typing import List, Dict

def slugify(text):
    text = text.lower()
    text = re.sub(r'[áàảãạăắằẳẵặâấầẩẫậ]', 'a', text)
    text = re.sub(r'[éèẻẽẹêếềểễệ]', 'e', text)
    text = re.sub(r'[íìỉĩị]', 'i', text)
    text = re.sub(r'[óòỏõọôốồổỗộơớờởỡợ]', 'o', text)
    text = re.sub(r'[úùủũụưứừửữự]', 'u', text)
    text = re.sub(r'[ýỳỷỹỵ]', 'y', text)
    text = re.sub(r'[đ]', 'd', text)
    text = re.sub(r'[^a-z0-9\s-]', '', text)
    text = re.sub(r'\s+', '-', text).strip('-')
    return text

class VectorDBRepository:
    def __init__(self):
        self.index = None
        self.df_chunks = None
        self.df_summary = None
        self.summary_index = None 
        self.article_map = {} 
        self.sorted_articles = [] # Danh sách đã sắp xếp để phân trang nhanh

    def load_data(self, chunks_path: str, summary_path: str):
        if not os.path.exists(chunks_path) or not os.path.exists(summary_path):
            print(f"Lỗi: Không tìm thấy file dữ liệu tại {chunks_path} hoặc {summary_path}")
            return False

        print("Loading Wiki data...")
        self.df_chunks = pd.read_parquet(chunks_path)
        self.df_summary = pd.read_parquet(summary_path)

        # Thêm cột chuẩn hóa tiêu đề (không dấu) để tìm kiếm tốt hơn
        self.df_summary['title_norm'] = self.df_summary['title'].apply(lambda x: slugify(x).replace('-', ' '))

        # Build a temporary map for summaries from the first chunk of each article
        print("Extracting summaries from chunks...")
        # Lấy chunk đầu tiên của mỗi bài viết để làm summary
        summaries_df = self.df_chunks.sort_values('chunk_id').drop_duplicates('parent_id')
        summary_lookup = {str(row['parent_id']): row['content'] for _, row in summaries_df.iterrows()}

        # Build Article Map
        for _, row in self.df_summary.iterrows():
            pid_str = str(row['id'])
            slug = slugify(row['title'])
            
            # Lấy content từ chunk đầu tiên làm tóm tắt (cắt ngắn 250 ký tự)
            raw_summary = summary_lookup.get(pid_str, "")
            clean_summary = raw_summary[:250] + "..." if len(raw_summary) > 250 else raw_summary

            self.article_map[slug] = {
                "id": pid_str,
                "title": row['title'],
                "slug": slug,
                "summary": clean_summary,
                "category": "Địa danh" if any(x in row['title'] for x in ["Bình", "Bến", "Sơn", "Hòa", "Thành", "Quận", "Huyện"]) else "Chung",
                "tags": ["Wikipedia", "Vietnam"]
            }

        # Build Faiss Index cho Chunks (RAG)
        dim = len(self.df_chunks['vector'].iloc[0])
        self.index = faiss.IndexFlatL2(dim)
        vectors = np.stack(self.df_chunks['vector'].values).astype('float32')
        self.index.add(vectors)

        # Build Faiss Index cho Summary (Related Articles Search)
        s_dim = len(self.df_summary['vector'].iloc[0])
        self.summary_index = faiss.IndexFlatL2(s_dim)
        s_vectors = np.stack(self.df_summary['vector'].values).astype('float32')
        self.summary_index.add(s_vectors)

        # Pre-calculate sorted list for pagination
        self.sorted_articles = sorted(list(self.article_map.values()), key=lambda x: x['title'])

        print(f"Loaded {len(self.df_chunks)} chunks and {len(self.df_summary)} articles.")
        return True

    def get_articles(self, skip: int = 0, limit: int = 10) -> List[Dict]:
        return self.sorted_articles[skip : skip + limit]

    def get_total_articles(self) -> int:
        return len(self.article_map)

    def get_article_by_slug(self, slug: str) -> Dict:
        article = self.article_map.get(slug)
        if not article:
            return None
        
        # Gom tất cả chunks của bài này lại
        parent_id = int(article['id'])
        chunks = self.df_chunks[self.df_chunks['parent_id'] == parent_id]
        # Sắp xếp theo chunk_id để nội dung liền mạch (nếu có hậu tố _0, _1...)
        chunks = chunks.sort_values(by='chunk_id')
        full_content = "\n\n".join(chunks['content'].values)
        
        return {
            **article,
            "content": full_content
        }

    def search(self, query_vec: np.ndarray, top_k=5) -> List[Dict]:
        # Vector Search trên chunks
        D, I = self.index.search(query_vec, top_k)
        results = []
        for i in range(len(I[0])):
            idx = I[0][i]
            if idx != -1:
                row = self.df_chunks.iloc[idx]
                # Lấy title từ summary thông qua parent_id
                parent_title = "Unknown"
                if self.df_summary is not None:
                    parent_row = self.df_summary[self.df_summary['id'] == row['parent_id']]
                    if not parent_row.empty:
                        parent_title = parent_row['title'].iloc[0]
                
                results.append({
                    "content": row['content'],
                    "parent_id": str(row['parent_id']),
                    "parent_title": parent_title,
                    "score": float(D[0][i])
                })
        return results

    def text_search(self, query: str, skip: int = 0, limit: int = 10) -> List[Dict]:
        # Chuẩn hóa query để tìm kiếm không dấu
        q_norm = slugify(query).replace('-', ' ')
        mask = (self.df_summary['title'].str.contains(query, case=False, na=False)) | \
               (self.df_summary['title_norm'].str.contains(q_norm, case=False, na=False))
        matched = self.df_summary[mask]
        
        results = []
        seen_slugs = set()
        # Duyệt và phân trang thủ công trên kết quả match
        count = 0
        for _, row in matched.iterrows():
            slug = slugify(row['title'])
            if slug not in seen_slugs:
                if count >= skip:
                    results.append(self.article_map[slug])
                seen_slugs.add(slug)
                count += 1
                if len(results) >= limit: break
        return results, len(matched)

    def get_related_articles(self, slug: str, top_k=5) -> List[Dict]:
        article = self.article_map.get(slug)
        if not article: return []
        
        # Tìm vector của bài này trong summary
        target_row = self.df_summary[self.df_summary['id'] == int(article['id'])]
        if target_row.empty: return []
        
        query_vec = np.array([target_row['vector'].iloc[0]]).astype('float32')
        D, I = self.summary_index.search(query_vec, top_k + 1) # +1 vì nó sẽ tìm thấy chính nó
        
        related = []
        seen_slugs = set([slug]) # Bỏ qua chính nó
        for i in range(len(I[0])):
            idx = I[0][i]
            if idx != -1:
                row = self.df_summary.iloc[idx]
                r_slug = slugify(row['title'])
                if r_slug not in seen_slugs:
                    related.append(self.article_map[r_slug])
                    seen_slugs.add(r_slug)
                    if len(related) >= top_k: break
        return related

    def get_categories(self) -> List[Dict]:
        # Gom nhóm theo category
        cats = {}
        for art in self.article_map.values():
            c = art['category']
            if c not in cats:
                cats[c] = []
            cats[c].append({"title": art['title'], "slug": art['slug']})
        
        return [{"name": name, "articles": articles} for name, articles in cats.items()]

vector_db = VectorDBRepository()
