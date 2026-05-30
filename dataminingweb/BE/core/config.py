import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    # Model configs
    EMBEDDING_MODEL_NAME = "intfloat/multilingual-e5-large"
    LLM_MODEL_NAME = "Qwen/Qwen2.5-1.5B-Instruct"
    
    # API Keys
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    HF_API_KEY = os.getenv("HF_API_KEY", "")
    
    # Path configs
    SUMMARY_PARQUET_PATH = "C:/dataminingweb/BE/data/milvus_summary.parquet"
    CHUNKS_PARQUET_PATH = "C:/dataminingweb/BE/data/milvus_chunks.parquet"
    AI_CONFIG_PATH = "ai_config.json"
    
    # RAG configs
    TOP_K_CHUNKS = 5
    
    # SQLite
    DATABASE_URL = "sqlite:///./chat_history.db"

settings = Settings()
