import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Search, Folder, FileText, ChevronRight, RefreshCw, Compass, BookOpen, Globe, Layout, Info, Sparkles } from 'lucide-react';

const WikiView = ({ onSelectArticle }) => {
    const [articles, setArticles] = useState([]);
    const [total, setTotal] = useState(0);
    const [skip, setSkip] = useState(0);
    const [limit] = useState(12);
    
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState(null);
    const [semanticResults, setSemanticResults] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const artData = await api.getArticles(0, limit);
            setArticles(artData?.items || []);
            setTotal(artData?.total || 0);
            setSkip(limit);
        } catch (error) {
            console.error("Lỗi khi tải dữ liệu Wiki:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLoadMore = async () => {
        if (loadingMore) return;
        setLoadingMore(true);
        try {
            const data = await api.getArticles(skip, limit);
            if (data && data.items) {
                setArticles(prev => [...prev, ...data.items]);
                setSkip(prev => prev + limit);
            }
        } catch (error) {
            console.error("Lỗi khi tải thêm bài viết:", error);
        } finally {
            setLoadingMore(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) {
            setSearchResults(null);
            return;
        }
        setLoading(true);
        try {
            const data = await api.searchWiki(searchQuery);
            setSearchResults(data);
        } catch (error) {
            console.error("Lỗi khi tìm kiếm:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSemanticSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        setLoading(true);
        try {
            const data = await api.semanticSearch(searchQuery);
            setSemanticResults(data);
            setSearchResults(null); // Xóa kết quả tìm kiếm thường
        } catch (error) {
            console.error("Lỗi khi tìm kiếm ngữ nghĩa:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading && articles.length === 0) return (
        <div className="d-flex flex-column align-items-center justify-content-center h-100 bg-white">
            <div className="spinner-border text-primary opacity-25 mb-3" role="status"></div>
            <p className="text-muted small">Đang kết nối kho tri thức...</p>
        </div>
    );

    return (
        <div className="h-100 overflow-hidden bg-white">
            {/* Content Area - Full Width */}
            <div className="h-100 overflow-auto p-4 p-xl-5">
                <div className="mx-auto" style={{ maxWidth: '1200px' }}>
                    {/* Minimal Header */}
                    <div className="mb-5">
                        <div className="d-flex align-items-center gap-3 mb-2">
                            <div className="p-2 bg-primary bg-opacity-10 rounded-3">
                                <Globe size={24} className="text-primary" />
                            </div>
                            <h2 className="fw-bold m-0" style={{ letterSpacing: '-0.02em' }}>Khám phá tri thức</h2>
                        </div>
                        
                        <form onSubmit={handleSearch} className="mt-4" style={{ maxWidth: '800px' }}>
                            <div className="input-group shadow-sm border rounded-3 overflow-hidden bg-white px-3 py-1">
                                <span className="input-group-text bg-transparent border-0 pe-0">
                                    <Search size={20} className="text-muted opacity-50" />
                                </span>
                                <input 
                                    type="text" 
                                    className="form-control border-0 shadow-none ps-3 py-3" 
                                    placeholder="Tìm kiếm địa danh, cộng đồng, tri thức..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                <div className="vr my-2 mx-2"></div>
                                <button type="submit" className="btn btn-link text-primary text-decoration-none fw-bold px-2">Tìm kiếm</button>
                                <div className="vr my-2 mx-1"></div>
                                <button type="button" className="btn btn-link text-secondary text-decoration-none fw-bold px-2" onClick={handleSemanticSearch}>
                                    <Sparkles size={16} className="me-1" />
                                    Tìm bằng AI
                                </button>
                            </div>
                        </form>
                    </div>

                    {semanticResults ? (
                        <div className="search-results animate-in">
                            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                                <h6 className="m-0 text-muted">Tìm kiếm ngữ nghĩa (AI) cho: <span className="text-dark fw-bold">"{searchQuery}"</span></h6>
                                <button className="btn btn-light btn-sm rounded-pill px-3" onClick={() => {setSemanticResults(null); setSearchQuery("");}}>Hủy bộ lọc</button>
                            </div>
                            
                            <div className="row g-4">
                                {semanticResults.map((res, idx) => (
                                    <div className="col-12" key={`${res.id}-${idx}`}>
                                        <div className="card h-100 border-0 shadow-sm admin-card">
                                            <div className="card-body">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <div>
                                                        <h5 className="card-title mb-1">{res.title}</h5>
                                                        <div className="text-muted small">ID: {res.id} | Độ tương đồng: {res.score.toFixed(4)}</div>
                                                    </div>
                                                    <div className="d-flex gap-1">
                                                        {res.tags.map((tag, tIdx) => (
                                                            <span key={tIdx} className="badge bg-light text-secondary rounded-pill">{tag}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div className="p-3 bg-light rounded-3 mt-3" style={{ fontSize: '0.9rem', borderLeft: '4px solid #0d6efd' }}>
                                                    <p className="mb-0 text-dark" style={{ whiteSpace: 'pre-wrap' }}>{res.content}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : searchResults ? (
                        <div className="search-results animate-in">
                            <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                                <h6 className="m-0 text-muted">Kết quả cho: <span className="text-dark fw-bold">"{searchQuery}"</span></h6>
                                <button className="btn btn-light btn-sm rounded-pill px-3" onClick={() => {setSearchResults(null); setSearchQuery("");}}>Hủy bộ lọc</button>
                            </div>
                            
                            {(() => {
                                // Gộp và lọc để mỗi bài viết (slug) chỉ xuất hiện 1 lần
                                const allMatches = [...searchResults.text_matches, ...searchResults.semantic_matches];
                                const uniqueArticles = Array.from(new Map(allMatches.map(art => [art.slug, art])).values());

                                return uniqueArticles.length > 0 ? (
                                    <div className="row g-4">
                                        {uniqueArticles.map((art, idx) => (
                                            <div className="col-12 col-md-6 col-xl-4" key={`${art.slug}-${idx}`}>
                                                <div className="card h-100 border-0 shadow-sm admin-card cursor-pointer" onClick={() => onSelectArticle(art.slug)}>
                                                    <div className="card-body">
                                                        <div className="card-icon-container">
                                                            {/* Kiểm tra xem bài viết này có thuộc nhóm semantic match hay không để hiển thị icon phù hợp */}
                                                            {searchResults.semantic_matches.some(s => s.slug === art.slug) ? <Sparkles size={20} /> : <FileText size={20} />}
                                                        </div>
                                                        <h5 className="card-title">{art.title}</h5>
                                                        <p className="card-text line-clamp-3">
                                                            {art?.summary 
                                                                ? (art.summary.length > 140 ? art.summary.substring(0, 140) + "..." : art.summary)
                                                                : (art?.content ? (art.content.substring(0, 140) + (art.content.length > 140 ? "..." : "")) : `Khám phá tri thức chi tiết về ${art?.title || 'địa danh'} trong kho lưu trữ Wikimini.`)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-5">
                                        <Info size={40} className="text-muted opacity-10 mb-3" />
                                        <p className="text-muted small">Không tìm thấy kết quả phù hợp.</p>
                                    </div>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="featured-section">
                            <div className="d-flex align-items-center justify-content-between mb-4">
                                <h6 className="fw-bold m-0 opacity-50 text-uppercase" style={{ letterSpacing: '0.15em', fontSize: '0.65rem' }}>BÀI VIẾT MỚI NHẤT</h6>
                                <div className="vr d-none d-md-block" style={{ height: '1px', flexGrow: 1, margin: '0 20px', opacity: 0.1 }}></div>
                            </div>
                            
                            <div className="row g-4">
                                {articles.map((article, idx) => (
                                    <div className="col-12 col-md-6 col-xl-4 col-xxl-3" key={`${article.slug}-${idx}`}>
                                        <div className="card h-100 border-0 shadow-sm admin-card cursor-pointer" onClick={() => onSelectArticle(article.slug)}>
                                            <div className="card-body">
                                                <div className="card-icon-container">
                                                    <BookOpen size={20} />
                                                </div>
                                                <h5 className="card-title">{article?.title}</h5>
                                                <p className="card-text line-clamp-3">
                                                    {article?.summary 
                                                        ? (article.summary.length > 140 ? article.summary.substring(0, 140) + "..." : article.summary)
                                                        : (article?.content ? (article.content.substring(0, 140) + (article.content.length > 140 ? "..." : "")) : `Tổng hợp tri thức đa chiều và đặc điểm đặc trưng về ${article?.title || 'địa danh'}.`)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {articles.length < total && (
                                <div className="text-center mt-5 mb-5 pt-4">
                                    <button 
                                        className="btn btn-outline-primary px-5 py-3 border-0 bg-primary bg-opacity-10 text-primary fw-bold rounded-pill"
                                        onClick={handleLoadMore}
                                        disabled={loadingMore}
                                        style={{ transition: 'all 0.3s ease' }}
                                    >
                                        {loadingMore ? (
                                            <span className="spinner-border spinner-border-sm" role="status"></span>
                                        ) : (
                                            "XEM THÊM NỘI DUNG"
                                        )}
                                    </button>
                                    <p className="text-muted small mt-4 italic opacity-30">Kho tri thức đang lưu trữ {total} bài viết</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WikiView;
