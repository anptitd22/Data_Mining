import os
import torch
import numpy as np
import requests
from google import genai
from transformers import AutoModelForCausalLM, AutoTokenizer
from sentence_transformers import SentenceTransformer
import logging

from core.config import settings
from core.config_manager import config_manager

logger = logging.getLogger(__name__)

class ModelsLoader:
    """
    Lớp tải và quản lý các model AI (Local và API).
    Sử dụng mẫu thiết kế Singleton.
    """
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ModelsLoader, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
            
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Hệ thống đang chạy trên: {self.device}")
        
        self.encoder = None
        self.tokenizer = None
        self.llm = None
        self.gemini_model = None
        
        self._initialized = True

    def _clear_vram(self):
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            logger.info("Đã dọn dẹp VRAM.")

    def load_models(self):
        """Khởi tạo và nạp tất cả models (Local & API) vào VRAM để chuyển đổi tức thì."""
        # 1. Luôn nạp Local Embedding (E5)
        if self.encoder is None:
            logger.info("Đang nạp Model E5-Large (Embedding) vào VRAM...")
            os.environ["TRANSFORMERS_OFFLINE"] = "1"
            os.environ["HF_HUB_OFFLINE"] = "1"
            self.encoder = SentenceTransformer(
                settings.EMBEDDING_MODEL_NAME, 
                device=self.device,
                local_files_only=True
            )

        # 2. Luôn nạp Local LLM (Qwen)
        if self.llm is None or self.tokenizer is None:
            logger.info("Đang nạp Model Qwen (LLM) vào VRAM...")
            os.environ["TRANSFORMERS_OFFLINE"] = "1"
            os.environ["HF_HUB_OFFLINE"] = "1"
            self.tokenizer = AutoTokenizer.from_pretrained(
                settings.LLM_MODEL_NAME,
                local_files_only=True
            )
            self.llm = AutoModelForCausalLM.from_pretrained(
                settings.LLM_MODEL_NAME,
                torch_dtype="auto",
                device_map="auto",
                local_files_only=True
            )

        # 3. Cấu hình sẵn Gemini API
        if settings.GEMINI_API_KEY:
            self.gemini_model = genai.Client(api_key=settings.GEMINI_API_KEY)
            logger.info("Đã cấu hình Gemini API (google.genai).")
        else:
            logger.warning("Chưa có GEMINI_API_KEY.")
            
        logger.info("Toàn bộ models (Local + API) đã sẵn sàng! Có thể chuyển đổi không độ trễ.")

    def reload_models(self):
        """Được gọi khi cấu hình bị thay đổi."""
        logger.info("Nhận tín hiệu thay đổi cấu hình. Đang reload models...")
        self.load_models()

    def get_embedding(self, text: str) -> np.ndarray:
        if self.encoder is None:
            raise Exception("Local encoder model not loaded")
        # E5 yêu cầu tiền tố "query: " cho các câu hỏi
        return self.encoder.encode([f"query: {text}"], convert_to_numpy=True).astype('float32')

    def get_llm_response(self, system_prompt: str, user_query: str, max_new_tokens: int = 512) -> str:
        config = config_manager.get_config()
        llm_mode = config.get("llm_mode", "local")
        
        if llm_mode == "local":
            if self.llm is None or self.tokenizer is None:
                raise Exception("Local LLM model not loaded")
                
            final_prompt = f"<|im_start|>system\n{system_prompt}<|im_end|>\n<|im_start|>user\n{user_query}<|im_end|>\n<|im_start|>assistant\n"
            
            with torch.no_grad():
                model_inputs = self.tokenizer([final_prompt], return_tensors="pt").to(self.device)
                generated_ids = self.llm.generate(
                    **model_inputs,
                    max_new_tokens=max_new_tokens,
                    do_sample=False,
                    pad_token_id=self.tokenizer.eos_token_id
                )
                
                response_ids = [
                    output_ids[len(input_ids):] for input_ids, output_ids in zip(model_inputs.input_ids, generated_ids)
                ]
                
                answer = self.tokenizer.batch_decode(response_ids, skip_special_tokens=True)[0]
                
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()
                    
                return answer.strip()
        else:
            if self.gemini_model is None:
                raise Exception("Gemini model chưa được cấu hình. Hãy kiểm tra API Key.")
            
            # Khởi tạo prompt cho Gemini
            prompt = f"System Instruction:\n{system_prompt}\n\nUser Question:\n{user_query}"
            response = self.gemini_model.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt
            )
            return response.text.strip()

models_loader = ModelsLoader()
