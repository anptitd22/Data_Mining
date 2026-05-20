from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from core.config_manager import config_manager
from core.models_loader import models_loader
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class SettingsUpdate(BaseModel):
    llm_mode: Optional[str] = None
    embed_mode: Optional[str] = None

@router.get("/settings")
def get_settings():
    """Lấy cấu hình hiện tại của hệ thống"""
    config = config_manager.get_config()
    return config

@router.post("/settings")
def update_settings(data: SettingsUpdate):
    """Cập nhật cấu hình và nạp lại model"""
    new_config = {}
    if data.llm_mode is not None:
        new_config["llm_mode"] = data.llm_mode
    if data.embed_mode is not None:
        new_config["embed_mode"] = data.embed_mode
        
    # Ghi cấu hình xuống file
    config_manager.update_config(new_config)
    
    # Reload lại model
    try:
        models_loader.reload_models()
        return {"message": "Cập nhật cấu hình thành công", "config": config_manager.get_config()}
    except Exception as e:
        logger.error(f"Lỗi khi reload models: {e}")
        return {"message": "Cập nhật cấu hình thành công nhưng có lỗi khi reload model", "error": str(e)}, 500
