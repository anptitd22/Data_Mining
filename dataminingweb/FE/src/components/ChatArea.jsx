import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { Send, User, Sparkles, Search, MapPin, ExternalLink, ChevronRight, FileText, BookOpen, Globe } from 'lucide-react';

const ChatArea = ({ currentSessionId, isMini = false, onSelectArticle, onRefreshSessions, onSetSession }) => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (currentSessionId && currentSessionId !== 'new') {
            setMessages([]); // Xóa sạch tin nhắn cũ ngay lập tức để tránh bị "lẫn"
            loadMessages();
        } else {
            setMessages([]);
        }
    }, [currentSessionId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const loadMessages = async () => {
        try {
            const history = await api.getSessionHistory(currentSessionId);
            setMessages(history);
            
            // Nếu tin nhắn cuối cùng là của người dùng, chứng tỏ AI chưa trả lời xong
            if (history.length > 0 && history[history.length - 1].role === 'user') {
                setLoading(true);
            } else {
                setLoading(false);
            }
        } catch (error) {
            console.error("Lỗi khi tải lịch sử chat:", error);
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || loading || !currentSessionId) return;

        const userMsg = { role: "user", content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            let sessionId = currentSessionId;
            // Lazy creation: nếu là session 'new', tạo session mới trên DB trước
            if (sessionId === 'new') {
                try {
                    const newSession = await api.createSession();
                    sessionId = newSession.id;
                    if (onSetSession) onSetSession(sessionId);
                } catch (err) {
                    console.error("Lỗi khi tạo session mới:", err);
                    setMessages(prev => [...prev, { 
                        role: "assistant", 
                        content: "Xin lỗi, không thể khởi tạo cuộc trò chuyện mới." 
                    }]);
                    setLoading(false);
                    return;
                }
            }

            const response = await api.sendMessage(sessionId, input);
            setMessages(prev => [...prev, { 
                role: "assistant", 
                content: response.answer,
                citations: response.citations 
            }]);
            if (onRefreshSessions) onRefreshSessions();
        } catch (error) {
            console.error("Lỗi khi gửi tin nhắn:", error);
            setMessages(prev => [...prev, { 
                role: "assistant", 
                content: "Xin lỗi, Wikimini đang gặp chút vấn đề khi kết nối tri thức. Bạn thử lại sau nhé." 
            }]);
        } finally {
            setLoading(false);
        }
    };

    const renderCitations = (citations) => {
        if (!citations || citations.length === 0) return null;
        return (
            <div className="mt-3 pt-3 border-top" style={{ borderStyle: 'dashed !important', borderColor: '#e2e8f0 !important' }}>
                <div className="d-flex align-items-center gap-2 mb-2 opacity-50">
                    <BookOpen size={12} className="text-primary" />
                    <span className="small fw-bold text-uppercase" style={{ fontSize: '0.6rem', letterSpacing: '0.1em' }}>NGUỒN TRÍ THỨC</span>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    {citations.map((cite, idx) => (
                        <button 
                            key={idx}
                            onClick={() => onSelectArticle(cite.slug)}
                            className="btn btn-sm btn-light border-0 d-flex align-items-center gap-2 py-1 px-2 hover-bg-primary hover-bg-opacity-10 transition-all"
                            style={{ fontSize: '0.75rem', borderRadius: '6px', background: '#f1f5f9' }}
                        >
                            <span className="fw-medium text-dark">{cite.title}</span>
                            <ChevronRight size={10} className="opacity-30" />
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className={`chat-area d-flex flex-column h-100 ${isMini ? 'mini-mode' : ''}`}>
            {/* Header for Standalone Chat */}
            {!isMini && (
                <div className="p-3 border-bottom bg-white d-flex align-items-center justify-content-between shadow-sm sticky-top" style={{ zIndex: 10 }}>
                    <div className="d-flex align-items-center">
                        <div className="avatar assistant me-3">WM</div>
                        <div>
                            <h6 className="m-0 fw-bold" style={{ fontSize: '1rem' }}>Trợ lý tri thức Wikimini</h6>
                            <p className="small text-muted m-0" style={{ fontSize: '0.65rem' }}>Khám phá lịch sử, địa lý & cộng đồng</p>
                        </div>
                    </div>
                    <Sparkles className="text-primary" size={20} />
                </div>
            )}

            {/* Messages Container */}
            <div className="message-list flex-grow-1 overflow-auto p-3 p-md-4 bg-white">
                {messages.length === 0 ? (
                    <div className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-4">
                        <div className="bg-primary bg-opacity-10 p-3 rounded-circle mb-3">
                            <BookOpen size={32} className="text-primary" />
                        </div>
                        <h5 className="fw-bold text-dark">Bắt đầu khám phá</h5>
                        <p className="text-muted small mx-auto" style={{ maxWidth: '300px' }}>
                            Hãy đặt câu hỏi về bất cứ địa danh hay khu vực nào tại Việt Nam để Wikimini hỗ trợ bạn.
                        </p>
                    </div>
                ) : (
                    messages.map((msg, idx) => (
                        <div key={idx} className={`message-row ${msg.role}`}>
                            <div className={`avatar ${msg.role}`}>
                                {msg.role === 'user' ? <User size={14} /> : <Sparkles size={14} />}
                            </div>
                            <div className="text border-0" style={{ boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                                <div className="message-text" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{msg.content}</div>
                                {msg.role === 'assistant' && renderCitations(msg.citations)}
                            </div>
                        </div>
                    ))
                )}
                {loading && (
                    <div className="message-row assistant">
                        <div className="avatar assistant">
                            <Sparkles size={14} className="spinning" />
                        </div>
                        <div className="text bg-light border-0">
                            <div className="d-flex gap-1">
                                <span className="dot">.</span>
                                <span className="dot">.</span>
                                <span className="dot">.</span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <div className="p-3 bg-white border-top shadow-sm">
                <form onSubmit={handleSend} className="input-group gap-2 mx-auto" style={{ maxWidth: '850px' }}>
                    <input 
                        type="text" 
                        className="form-control border rounded-pill px-4 py-2 shadow-none" 
                        placeholder={currentSessionId ? "Hỏi Wikimini về bất cứ điều gì..." : "Chọn một cuộc hội thoại..."}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={loading || !currentSessionId}
                        style={{ backgroundColor: '#f8fafc' }}
                    />
                    <button 
                        type="submit" 
                        className="btn btn-primary rounded-circle d-flex align-items-center justify-content-center"
                        disabled={loading || !input.trim() || !currentSessionId}
                        style={{ width: '45px', height: '45px', padding: 0 }}
                    >
                        <Send size={18} />
                    </button>
                </form>
                <div className="mt-2 text-center opacity-50">
                    <span className="text-muted" style={{ fontSize: '0.6rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>
                        WIKIMINI AI • KHO TRI THỨC MỞ
                    </span>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                .spinning { animation: spin 2s linear infinite; }
                .dot { animation: pulse 1.4s infinite; opacity: 0; }
                .dot:nth-child(2) { animation-delay: 0.2s; }
                .dot:nth-child(3) { animation-delay: 0.4s; }
                @keyframes pulse { 0%, 100% { opacity: 0; } 50% { opacity: 1; } }
                .mini-mode .text { max-width: 90%; font-size: 0.9rem; }
                .message-row.user .text { background: #1a1a1a; color: white; }
                .message-row.assistant .text { background: #f8fafc; border: 1px solid #f1f5f9; }
            `}} />
        </div>
    );
};

export default ChatArea;
