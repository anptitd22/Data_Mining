from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import chat_router, wiki_router, settings_router
from core.models_loader import models_loader
from core.config import settings
from repositories.sqlite_repo import init_db
import warnings

# Tắt cảnh báo thừa từ Transformers về generation flags
warnings.filterwarnings("ignore", category=UserWarning, module="transformers.generation.utils")
from repositories.vector_db_repo import vector_db
import logging

# Cấu hình logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="RAG Conversational API")

# Cấu hình CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Cho phép React gọi (có thể fix thành cấu hình localhost:5173 trên prod)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    logger.info("Khởi động ứng dụng...")
    
    # 1. Khởi tạo SQLite
    init_db()
    
    # 2. Nạp dữ liệu Vector (Chunks & Summary)
    success = vector_db.load_data(
        settings.CHUNKS_PARQUET_PATH, 
        settings.SUMMARY_PARQUET_PATH
    )
    
    # 3. Load Model E5 và Qwen vào VRAM
    models_loader.load_models()
    
    logger.info("Hệ thống đã sẵn sàng!")

# Đăng ký routes
app.include_router(chat_router.router, prefix="/api", tags=["chat"])
app.include_router(wiki_router.router, prefix="/api/wiki", tags=["wiki"])
app.include_router(settings_router.router, prefix="/api", tags=["settings"])

@app.get("/")
def read_root():
    return {"message": "RAG API is running"}
