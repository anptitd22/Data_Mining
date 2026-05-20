import React, { useState, useEffect } from 'react';
import api from '../services/api';
import ChatArea from './ChatArea';
import { ArrowLeft, BookOpen, List, MessageCircle, ExternalLink, Tag, Map, Sparkles, Globe, Share2 } from 'lucide-react';

const WikiDetail = ({ slug, onBack, onSelectArticle, currentSessionId, onSetSession, onRefreshSessions }) => {
    const [article, setArticle] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showChat, setShowChat] = useState(true);

    useEffect(() => {
        const fetchDetail = async () => {
            setLoading(true);
            try {
                const [detail, relatedData] = await Promise.all([
                    api.getArticleDetail(slug),
                    api.getRelatedArticles(slug)
                ]);
                setArticle(detail);
                setRelated(relatedData);
            } catch (error) {
                console.error("Lỗi khi tải bài viết:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [slug]);

    if (loading) return (
        <div className="d-flex flex-column align-items-center justify-content-center h-100 bg-white">
            <div className="spinner-border text-primary opacity-25 mb-3" role="status"></div>
            <p className="text-muted small">Đang mở bài viết...</p>
        </div>
    );

    if (!article) return (
        <div className="p-5 text-center">
            <h4 className="fw-bold">Nội dung không tồn tại</h4>
            <button className="btn btn-primary mt-3" onClick={onBack}>Quay lại trang chủ</button>
        </div>
    );

    return (
        <div className="d-flex h-100 overflow-hidden bg-white animate-in">
            {/* Article Reader Area */}
            <div className={`flex-grow-1 overflow-auto article-reader ${showChat ? 'border-end' : ''}`}>
                {/* Minimal Header Nav */}
                <div className="sticky-top bg-white bg-opacity-75 backdrop-blur px-4 py-3 border-bottom d-flex align-items-center justify-content-between" style={{ zIndex: 100 }}>
                    <nav className="d-flex align-items-center text-muted small">
                        <button className="btn btn-link btn-sm p-0 me-3 text-decoration-none text-dark fw-bold d-flex align-items-center" onClick={onBack}>
                            <ArrowLeft size={16} className="me-1" /> TRANG CHỦ
                        </button>
                        <div className="vr mx-3 opacity-25" style={{ height: '15px' }}></div>
                        <span className="text-uppercase fw-bold text-muted" style={{ letterSpacing: '0.05em', fontSize: '0.7rem' }}>{article.category}</span>
                    </nav>
                    <div className="d-flex gap-2">
                        {!showChat && (
                            <button className="btn btn-primary btn-sm px-3 d-flex align-items-center" onClick={() => setShowChat(true)} style={{ borderRadius: '6px' }}>
                                <MessageCircle size={14} className="me-2" /> TRỢ LÝ AI
                            </button>
                        )}
                        <button className="btn btn-light btn-sm px-3"><Share2 size={14} /></button>
                    </div>
                </div>

                <article className="p-4 p-xl-5 mx-auto" style={{ maxWidth: '900px' }}>
                    <div className="mb-5">
                        <div className="d-flex align-items-center gap-2 mb-2 opacity-50">
                            <BookOpen size={16} />
                            <span className="fw-bold small text-uppercase" style={{ letterSpacing: '0.1em', fontSize: '0.65rem' }}>BÀI VIẾT</span>
                        </div>
                        <h1 className="fw-bold display-5 mb-4" style={{ letterSpacing: '-0.03em' }}>{article.title}</h1>
                        
                        <div className="d-flex flex-wrap gap-4 mb-5 pb-4 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                                <Tag size={14} className="text-muted" />
                                <div className="d-flex gap-1">
                                    {article.tags.map(tag => (
                                        <span key={tag} className="text-muted small">#{tag}</span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-light rounded-3 mb-5 border-0">
                            <p className="text-muted m-0 italic" style={{ fontSize: '0.95rem', lineHeight: '1.6' }}>
                                {article.summary || `Bài viết này cung cấp cái nhìn tổng quan về ${article.title}, bao gồm các đặc điểm quan trọng và thông tin cộng đồng được lưu trữ trong kho dữ liệu Wikimini.`}
                            </p>
                        </div>
                    </div>

                    <div className="article-body mb-5" style={{ fontSize: '1.05rem', lineHeight: '1.9', color: '#334155' }}>
                        {article.content}
                    </div>

                    {/* Related Section */}
                    <div className="mt-5 pt-5 border-top">
                        <div className="d-flex align-items-center mb-4 opacity-50">
                            <List size={18} className="me-2" />
                            <h6 className="fw-bold m-0 text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.1em' }}>NỘI DUNG LIÊN QUAN</h6>
                        </div>
                        <div className="row g-3">
                            {related.map(rel => (
                                <div className="col-12 col-md-6" key={rel.slug}>
                                    <div 
                                        className="card h-100 border-0 bg-light admin-card cursor-pointer"
                                        onClick={() => onSelectArticle(rel.slug)}
                                    >
                                        <div className="card-body p-3">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <h6 className="fw-bold m-0" style={{ fontSize: '0.9rem' }}>{rel.title}</h6>
                                                <span className="badge bg-white text-muted fw-normal">{rel.category}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    
                    <footer className="mt-5 pt-5 text-center text-muted small opacity-50">
                        <p className="mb-0">WIKIMINI VN ARCHIVE</p>
                    </footer>
                </article>
            </div>

            {/* Sidebar Chat Area */}
            {showChat && (
                <div className="d-flex flex-column animate-slide-in shadow-lg" style={{ width: '400px', zIndex: 50, borderLeft: '1px solid #f1f5f9' }}>
                    <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-white">
                        <div className="d-flex align-items-center gap-2">
                            <div className="p-1 bg-primary bg-opacity-10 rounded">
                                <Sparkles size={16} className="text-primary" />
                            </div>
                            <h6 className="mb-0 fw-bold">Trợ lý tri thức</h6>
                        </div>
                        <button className="btn btn-sm btn-light border-0 rounded-circle" onClick={() => setShowChat(false)}>✕</button>
                    </div>
                    <div className="flex-grow-1 overflow-hidden bg-white">
                        <ChatArea 
                            currentSessionId={currentSessionId} 
                            isMini={true} 
                            onSelectArticle={onSelectArticle}
                            onRefreshSessions={onRefreshSessions}
                            onSetSession={onSetSession}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default WikiDetail;
