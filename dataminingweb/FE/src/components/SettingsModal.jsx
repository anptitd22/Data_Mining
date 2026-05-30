import React, { useState, useEffect } from 'react';
import api from '../services/api';

const SettingsModal = ({ show, onClose }) => {
  const [config, setConfig] = useState({ llm_mode: 'local', embed_mode: 'local' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (show) {
      loadSettings();
    }
  }, [show]);

  const loadSettings = async () => {
    try {
      const data = await api.getSettings();
      setConfig(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.updateSettings(config);
      onClose();
    } catch (e) {
      console.error(e);
      alert('Có lỗi xảy ra khi lưu cấu hình');
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          <div className="modal-header border-bottom-0 pb-0 mt-2 mx-2">
            <h5 className="modal-title fw-bold">Cấu hình AI Server</h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose}></button>
          </div>
          <div className="modal-body py-4 px-4">
            {/* LLM Config */}
            <div className="mb-4 p-3 bg-light rounded-3">
              <h6 className="fw-bold mb-3 text-primary">Mô hình ngôn ngữ (LLM)</h6>
              <div className="form-check mb-2">
                <input className="form-check-input cursor-pointer" type="radio" name="llm_mode" id="llmLocal" 
                  checked={config.llm_mode === 'local'}
                  onChange={() => setConfig({...config, llm_mode: 'local'})} />
                <label className="form-check-label cursor-pointer" htmlFor="llmLocal">
                  <strong>Local (Qwen)</strong> - Sử dụng tài nguyên GPU máy chủ
                </label>
              </div>
              <div className="form-check">
                <input className="form-check-input cursor-pointer" type="radio" name="llm_mode" id="llmGemini" 
                  checked={config.llm_mode === 'gemini'}
                  onChange={() => setConfig({...config, llm_mode: 'gemini'})} />
                <label className="form-check-label cursor-pointer" htmlFor="llmGemini">
                  <strong>Google Gemini API</strong> - Tốc độ nhanh, thông minh (Yêu cầu cấu hình API Key ở BE)
                </label>
              </div>
            </div>

            {/* Embed Config */}
            <div className="p-3 bg-light rounded-3">
              <h6 className="fw-bold mb-3 text-primary">Mô hình nhúng (Embedding)</h6>
              <div className="form-check mb-2">
                <input className="form-check-input cursor-pointer" type="radio" name="embed_mode" id="embedLocal" 
                  checked={true}
                  disabled />
                <label className="form-check-label text-muted" htmlFor="embedLocal">
                  <strong>Local (E5-Large)</strong> - Mặc định chạy thuật toán vector trên máy chủ để đảm bảo tính chính xác tuyệt đối.
                </label>
              </div>
            </div>
          </div>
          <div className="modal-footer border-top-0 pt-0 pb-3 mx-2">
            <button type="button" className="btn btn-light rounded-pill px-4 fw-medium" onClick={onClose} disabled={loading}>Đóng</button>
            <button type="button" className="btn btn-primary rounded-pill px-4 fw-medium" onClick={handleSave} disabled={loading}>
              {loading ? 'Đang áp dụng...' : 'Lưu cấu hình'}
            </button>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .cursor-pointer { cursor: pointer; }
      `}} />
    </div>
  );
};

export default SettingsModal;
