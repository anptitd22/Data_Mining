import React from 'react';
import { Home, Plus, Trash2, Search, Sparkles, Globe, BookOpen, Clock, Settings } from 'lucide-react';

const Sidebar = ({ 
  sessions, 
  currentSessionId, 
  onSelectSession, 
  onNewChat, 
  onGoToChat,
  onDeleteSession,
  onGoToWiki,
  onOpenSettings
}) => {
  return (
    <div className="sidebar h-100 p-3 d-flex flex-column" style={{ background: 'var(--sidebar-bg)' }}>
      {/* Brand Logo */}
      <div className="d-flex align-items-center mb-5 px-2 cursor-pointer" onClick={onGoToWiki}>
        <div className="p-2 bg-primary rounded-3 me-3 shadow-sm">
          <BookOpen className="text-white" size={20} />
        </div>
        <div>
          <h5 className="m-0 fw-bold text-dark" style={{ letterSpacing: '-0.02em', fontSize: '1.1rem' }}>WIKIMINI VN</h5>
          <span className="text-muted" style={{ fontSize: '0.6rem', fontWeight: '600', letterSpacing: '0.05em' }}>KHO TRI THỨC MỞ</span>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="mb-5">
        <button className="btn btn-link text-dark text-decoration-none w-100 mb-2 d-flex align-items-center p-2 rounded-3 hover-bg-light-blue transition-all" onClick={onGoToWiki}>
          <Home size={18} className="me-3 text-primary opacity-75" />
          <span className="fw-medium small">Trang chủ</span>
        </button>

        <button className="btn btn-link text-dark text-decoration-none w-100 mb-2 d-flex align-items-center p-2 rounded-3 hover-bg-light-blue transition-all" onClick={onGoToChat}>
          <Sparkles size={18} className="me-3 text-primary opacity-75" />
          <span className="fw-medium small">Trợ lý AI</span>
        </button>

        <button className="btn btn-link text-dark text-decoration-none w-100 mb-2 d-flex align-items-center p-2 rounded-3 hover-bg-light-blue transition-all" onClick={onNewChat}>
          <Plus size={18} className="me-3 text-primary opacity-75" />
          <span className="fw-medium small">Đoạn chat mới</span>
        </button>

        <button className="btn btn-link text-dark text-decoration-none w-100 mb-2 d-flex align-items-center p-2 rounded-3 hover-bg-light-blue transition-all" onClick={onOpenSettings}>
          <Settings size={18} className="me-3 text-primary opacity-75" />
          <span className="fw-medium small">Cấu hình AI</span>
        </button>
      </nav>

      {/* Search History Section */}
      <div className="flex-grow-1 overflow-auto pe-1 custom-scroll">
        <div className="d-flex align-items-center mb-3 px-2">
          <Clock size={12} className="text-muted me-2" />
          <h6 className="text-muted text-uppercase fw-bold m-0" style={{ fontSize: '0.6rem', letterSpacing: '0.15em' }}>
            LỊCH SỬ TRUY CẬP
          </h6>
        </div>

        {sessions.length === 0 ? (
          <div className="text-muted opacity-50 small italic px-2">Chưa có lịch sử</div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              className={`d-flex align-items-center justify-content-between p-2 rounded-3 mb-1 cursor-pointer transition-all ${currentSessionId === session.id ? 'bg-primary bg-opacity-10' : 'hover-bg-light'}`}
              onClick={() => onSelectSession(session.id)}
            >
              <div className="d-flex align-items-center overflow-hidden">
                <Search size={14} className={`me-3 flex-shrink-0 ${currentSessionId === session.id ? 'text-primary' : 'text-muted opacity-40'}`} />
                <span className={`text-truncate small ${currentSessionId === session.id ? 'fw-bold text-primary' : 'text-dark opacity-75'}`}>
                  {session.title || 'Đoạn chat mới'}
                </span>
              </div>
              <button
                className="btn btn-link text-danger opacity-0 hover-opacity-100 p-0 ms-2 transition-all"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSession(session.id);
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Meta */}
      <div className="mt-auto pt-4 border-top">
        <div className="d-flex align-items-center gap-2 text-muted opacity-50">
          <Globe size={14} />
          <span style={{ fontSize: '0.6rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>WIKIMINI OPEN DATA</span>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .hover-bg-light-blue:hover { background-color: rgba(0, 123, 255, 0.1); }
        .hover-bg-light:hover { background-color: rgba(0, 123, 255, 0.05); }
        .hover-opacity-100:hover { opacity: 1 !important; }
        .custom-scroll::-webkit-scrollbar { width: 4px; }
        .custom-scroll::-webkit-scrollbar-thumb { background: rgba(0, 123, 255, 0.2); border-radius: 10px; }
        .sidebar { border-right: 1px solid rgba(0, 123, 255, 0.1); }
      `}} />
    </div>
  );
};

export default Sidebar;
