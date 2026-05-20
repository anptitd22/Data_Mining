# Wikipedia RAG Knowledge Portal

Hệ thống tra cứu tri thức theo phong cách Wikipedia, tích hợp Chatbot hỏi đáp sử dụng kỹ thuật Retrieval-Augmented Generation (RAG). Người dùng có thể tìm kiếm bài viết theo từ khóa hoặc ngữ nghĩa, đồng thời đặt câu hỏi trực tiếp và nhận câu trả lời có trích dẫn nguồn từ mô hình ngôn ngữ lớn.

---

## Tính năng chính

- Duyệt danh sách bài viết theo danh mục với phân trang.
- Tìm kiếm kết hợp: khớp từ khóa chính xác (Text Search) và tìm kiếm theo ngữ nghĩa (Semantic Vector Search).
- Chatbot RAG: hỏi đáp dựa trên nội dung bài viết, trả lời kèm tên bài viết nguồn.
- Quản lý lịch sử hội thoại theo phiên (session) lưu trong SQLite.
- Tự động đặt tiêu đề phiên chat từ câu hỏi đầu tiên của người dùng.

---

## Nguyên lý hoạt động: RAG Pipeline

Khi người dùng gửi câu hỏi, hệ thống xử lý qua các bước tuần tự sau:

```
[Câu hỏi người dùng]
        |
        v
[1. Query Rewriting]
   Nếu có lịch sử chat, LLM viết lại câu hỏi thành câu độc lập,
   thay thế đại từ (nó, cái đó...) bằng tên thực thể cụ thể.
        |
        v
[2. Embedding]
   Mô hình multilingual-e5-large chuyển câu hỏi thành vector số học.
        |
        v
[3. Retrieval (Faiss)]
   Tìm TOP_K_CHUNKS (mặc định = 5) đoạn văn bản gần nhất
   trong vector database (index được build từ file .parquet).
        |
        v
[4. Generation]
   LLM nhận ngữ cảnh retrieved + câu hỏi, sinh câu trả lời kèm tên bài viết nguồn.
   Hệ thống hỗ trợ hai chế độ LLM, chuyển đổi linh hoạt qua giao diện Settings:
     - local  : Qwen2.5-1.5B-Instruct chạy hoàn toàn trên máy (không cần internet)
     - gemini : Gọi Gemini 2.5 Flash qua API (cần GEMINI_API_KEY, chất lượng cao hơn)
        |
        v
[Câu trả lời + danh sách nguồn trích dẫn]
```

Lưu ý: Nếu không tìm được đoạn văn phù hợp, hệ thống trả về thông báo không có dữ liệu thay vì để LLM tự bịa thông tin.

---

## Công nghệ sử dụng

| Thành phần          | Công nghệ / Thư viện                                        |
|---------------------|-------------------------------------------------------------|
| Backend API         | Python, FastAPI, Uvicorn                                    |
| AI - Embedding      | sentence-transformers, multilingual-e5-large (chạy local)  |
| AI - LLM (local)    | Transformers, Qwen2.5-1.5B-Instruct                        |
| AI - LLM (API)      | Google Gemini 2.5 Flash (qua google-genai SDK)             |
| Vector Database     | Faiss (faiss-cpu)                                           |
| Relational DB       | SQLite, SQLAlchemy                                          |
| Dữ liệu nguồn      | Apache Parquet (PyArrow, Pandas)                            |
| Frontend            | React, Vite, Bootstrap, SCSS                                |

---

## Hướng dẫn cài đặt và khởi chạy

### Yêu cầu hệ thống

- Python 3.9 trở lên
- Node.js 18 trở lên
- RAM tối thiểu 8 GB (khuyến nghị 16 GB để chạy LLM)

### Bước 1: Chuẩn bị file dữ liệu

Đặt hai file Parquet vào thư mục `BE/data/`:

```
BE/data/milvus_summary.parquet   <- thông tin tóm tắt các bài viết
BE/data/milvus_chunks.parquet    <- nội dung đã chia nhỏ để retrieval
```

Nếu chưa có file, liên hệ người tạo index hoặc chạy lại pipeline xây dựng dữ liệu.

### Bước 2: Cấu hình biến môi trường

Tạo file `BE/.env` với nội dung sau:

```env
GEMINI_API_KEY=<your_gemini_api_key>
HF_API_KEY=<your_huggingface_api_key>
```

Hai key này dùng để gọi API ngoài nếu cần. Nếu chỉ chạy local với model tải về, có thể để trống.

### Bước 3: Khởi chạy Backend

```powershell
cd BE
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Lần chạy đầu tiên sẽ tải model AI về máy (khoảng 3-6 GB tùy model), cần kết nối internet.

### Bước 4: Khởi chạy Frontend

Mở terminal mới:

```powershell
cd FE
npm install
npm run dev
```

Truy cập ứng dụng tại: `http://localhost:5173`

---

## Cấu trúc thư mục

```
dataminingweb/
|
|-- BE/                         Backend (Python FastAPI)
|   |-- main.py                 Điểm khởi chạy ứng dụng, đăng ký các router
|   |-- requirements.txt        Danh sách thư viện Python cần cài
|   |-- .env                    Biến môi trường (API keys) - không commit lên git
|   |-- ai_config.json          Cấu hình chọn model AI đang dùng
|   |-- chat_history.db         File SQLite lưu lịch sử hội thoại (tự tạo khi chạy)
|   |
|   |-- core/
|   |   |-- config.py           Định nghĩa các hằng số cấu hình toàn hệ thống
|   |   |-- config_manager.py   Đọc/ghi ai_config.json (đổi model runtime)
|   |   |-- models_loader.py    Tải và quản lý model Embedding + LLM vào bộ nhớ
|   |
|   |-- services/
|   |   |-- rag_service.py      Toàn bộ logic RAG pipeline (rewrite, retrieve, generate)
|   |
|   |-- repositories/
|   |   |-- sqlite_repo.py      Thao tác với SQLite (lưu/lấy lịch sử chat, session)
|   |   |-- vector_db_repo.py   Build Faiss index từ Parquet và thực hiện tìm kiếm vector
|   |
|   |-- routers/
|   |   |-- chat_router.py      API endpoints cho chức năng chat (/chat/...)
|   |   |-- wiki_router.py      API endpoints cho chức năng wiki (/wiki/...)
|   |   |-- settings_router.py  API endpoints đổi cấu hình model (/settings/...)
|   |
|   |-- data/                   Chứa file .parquet (không commit lên git do dung lượng lớn)
|
|-- FE/                         Frontend (React + Vite)
|   |-- src/                    Mã nguồn React (components, pages, hooks)
|   |-- public/                 Tài nguyên tĩnh
|   |-- package.json            Cấu hình và danh sách thư viện Node.js
|   |-- vite.config.js          Cấu hình Vite (proxy API về port 8000)
```

---

## Lưu ý quan trọng

**File `.env`:** Không được commit file này lên git vì chứa API key. Mỗi thành viên tự tạo file theo hướng dẫn Bước 2.

**File dữ liệu Parquet:** Hai file trong `BE/data/` có dung lượng lớn, không lưu trên git. Liên hệ nhóm trưởng để lấy file hoặc đường dẫn tải.

**Lần chạy đầu tiên chậm:** Hệ thống cần tải model về máy (~3-6 GB) và build Faiss index từ Parquet. Các lần chạy sau sẽ nhanh hơn vì dùng cache.

**Chuyển đổi chế độ LLM:** Hệ thống nạp sẵn cả hai model (Qwen local và Gemini API) vào bộ nhớ khi khởi động. Có thể chuyển đổi giữa hai chế độ qua giao diện Settings trong ứng dụng mà không cần restart server. Trạng thái được lưu vào `ai_config.json`.

- Chế độ `local`: Không cần internet, phù hợp khi không có API key, nhưng tốc độ phụ thuộc vào phần cứng.
- Chế độ `gemini`: Cần `GEMINI_API_KEY` hợp lệ trong file `.env`, chất lượng câu trả lời cao hơn.

Cấu hình mặc định hiện tại: `llm_mode = gemini`, `embed_mode = local`.
