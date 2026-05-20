import json
import os
import threading
from typing import Dict, Any
import logging

from core.config import settings

logger = logging.getLogger(__name__)

class ConfigManager:
    """
    Quản lý cấu hình AI động. Lớp này được thiết kế theo mẫu Singleton
    và đảm bảo an toàn đa luồng (Thread-safe) khi đọc/ghi file config.
    """
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(ConfigManager, cls).__new__(cls)
                cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
            
        self.config_path = settings.AI_CONFIG_PATH
        self.config: Dict[str, str] = self._load_default_config()
        self._load_from_file()
        self._initialized = True

    def _load_default_config(self) -> Dict[str, str]:
        return {
            "llm_mode": "local",      # 'local' hoặc 'gemini'
            "embed_mode": "local"     # 'local' hoặc 'huggingface'
        }

    def _load_from_file(self) -> None:
        """Đọc cấu hình từ file JSON."""
        with self._lock:
            if os.path.exists(self.config_path):
                try:
                    with open(self.config_path, "r", encoding="utf-8") as f:
                        saved_config = json.load(f)
                        self.config.update(saved_config)
                        logger.info("Đã nạp cấu hình AI từ file.")
                except Exception as e:
                    logger.error(f"Lỗi khi đọc file config: {e}")
            else:
                self._save_to_file_unsafe()

    def _save_to_file_unsafe(self) -> None:
        """Lưu cấu hình xuống file (không lock, chỉ dùng trong context đã lock)."""
        try:
            with open(self.config_path, "w", encoding="utf-8") as f:
                json.dump(self.config, f, indent=4)
        except Exception as e:
            logger.error(f"Lỗi khi lưu file config: {e}")

    def get_config(self) -> Dict[str, str]:
        """Trả về bản sao của cấu hình hiện tại để tránh bị sửa đổi trực tiếp."""
        with self._lock:
            return self.config.copy()

    def update_config(self, new_config: Dict[str, Any]) -> None:
        """Cập nhật cấu hình và lưu xuống file."""
        with self._lock:
            if "llm_mode" in new_config:
                self.config["llm_mode"] = new_config["llm_mode"]
            if "embed_mode" in new_config:
                self.config["embed_mode"] = new_config["embed_mode"]
            self._save_to_file_unsafe()
            logger.info("Đã cập nhật cấu hình AI.")

config_manager = ConfigManager()
