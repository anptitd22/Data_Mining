from core.models_loader import models_loader
from core.config import settings
from repositories.sqlite_repo import sqlite_repo
from repositories.vector_db_repo import vector_db
import numpy as np
import faiss

SYSTEM_INSTRUCTION = """You are a helpful and precise assistant. 
Your task is to answer the user's question based ONLY on the provided context.
Answer in English. If the information is not in the context, say "The current data does not mention this detail."
"""

REWRITE_PROMPT = """Given the following conversation history and a follow-up question, rephrase the follow-up question to be a standalone question. 
Ensure the standalone question includes the subject/entity mentioned in the history (e.g. replacing 'it', 'this city', 'he' with the actual name).
Do NOT answer the question, just return the standalone question.

Chat History:
{history}
Follow-up Question: {question}
Standalone Question:"""

TITLE_PROMPT = """Summarize the following question into a short title (2-5 words). 
Do not use punctuation. Do not add "Title:". Return only the title content.

Question: {question}
Title:"""

class RAGService:
    def _format_history_for_rewrite(self, messages):
        history_text = ""
        # Chỉ lấy 4 tin nhắn gần nhất để làm ngữ cảnh
        recent_msgs = messages[-4:] if len(messages) > 4 else messages
        for msg in recent_msgs:
            role = "User" if msg.role == "user" else "Assistant"
            history_text += f"{role}: {msg.content}\n"
        return history_text

    def rewrite_query(self, query: str, history) -> str:
        if not history:
            return query
            
        try:
            history_text = self._format_history_for_rewrite(history)
            prompt = REWRITE_PROMPT.format(history=history_text, question=query)
            
            rewritten_query = models_loader.get_llm_response("You are a helpful assistant.", prompt, max_new_tokens=100)
            return rewritten_query
        except Exception as e:
            print(f"Lỗi khi rewrite query: {e}")
            return query

    def generate_title(self, user_query: str) -> str:
        """Lấy tin nhắn đầu tiên làm tiêu đề (giới hạn 25 ký tự)"""
        title = user_query.strip()
        if len(title) > 25:
            title = title[:25] + "..."
        return title if title else "Cuộc trò chuyện mới"

    def process_chat(self, session_id: str, user_query: str):
        try:
            # 1. Lấy lịch sử chat
            history = sqlite_repo.get_history(session_id)
            
            # 2. Rewrite Query (Nhớ ngữ cảnh)
            standalone_query = self.rewrite_query(user_query, history)
            
            # 3. Lưu câu hỏi của User vào DB
            sqlite_repo.save_message(session_id, "user", user_query)
            
            # 4. Tự động đặt tên cho session nếu là tin nhắn đầu tiên
            history_len = len(history)
            if history_len == 0:
                new_title = self.generate_title(user_query)
                sqlite_repo.update_session_title(session_id, new_title)
            
            # 5. Retrieval (E5 + Faiss)
            query_vec = models_loader.get_embedding(standalone_query)
            search_results = vector_db.search(query_vec, top_k=settings.TOP_K_CHUNKS)
            
            if not search_results:
                answer = "Hệ thống tri thức hiện chưa có thông tin chi tiết về nội dung này."
                sqlite_repo.save_message(session_id, "assistant", answer)
                return {"answer": answer, "standalone_query": standalone_query, "sources": []}
                
            # Tạo ngữ cảnh và danh sách nguồn
            context_parts = []
            sources = set()
            for res in search_results:
                context_parts.append(res['content'])
                sources.add(res['parent_title'])
                
            context = "\n\n".join(context_parts)
            source_list = ", ".join(list(sources))

            # 6. Generate Answer with LLM
            system_prompt = f"""You are a professional Wikipedia knowledge assistant. 
    Use the provided context below to answer the user's question accurately.
    - If the answer is not contained within the context, state that you do not know. 
    - Do not make up information.
    - Explicitly mention the sources (article names) provided if they are relevant to the answer.
    - Answer in English.

    CONTEXT:
    {context}

    SOURCES: {source_list}
    """
            answer = models_loader.get_llm_response(system_prompt, f"Question: {standalone_query}", max_new_tokens=512)
            
            # 7. Lưu kết quả của Bot
            sqlite_repo.save_message(session_id, "assistant", answer)
            
            return {
                "answer": answer,
                "standalone_query": standalone_query,
                "sources": list(sources)
            }
        except Exception as e:
            print(f"Lỗi hệ thống trong process_chat: {e}")
            error_msg = "Wikimini AI đang tạm thời quá tải hoặc gặp lỗi kết nối. Bạn vui lòng thử lại sau giây lát."
            return {
                "answer": error_msg,
                "standalone_query": user_query,
                "sources": []
            }

rag_service = RAGService()
