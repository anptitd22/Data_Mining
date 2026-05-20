import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import WikiView from './components/WikiView';
import WikiDetail from './components/WikiDetail';
import SettingsModal from './components/SettingsModal';
import api from './services/api';
import './styles/main.scss';

function App() {
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(localStorage.getItem('wikimini_session_id'));
  const [currentView, setCurrentView] = useState('wiki'); // 'wiki', 'wiki-detail', 'chat'
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  // Sync session_id to localStorage
  useEffect(() => {
    if (currentSessionId) {
      localStorage.setItem('wikimini_session_id', currentSessionId);
    } else {
      localStorage.removeItem('wikimini_session_id');
    }
  }, [currentSessionId]);

  const fetchSessions = async () => {
    try {
      const data = await api.getSessions();
      setSessions(data);
      
      // Nếu không có session nào đang chọn và danh sách có session, tự động chọn session mới nhất
      if (data.length > 0 && !currentSessionId) {
        setCurrentSessionId(data[0].id);
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách session:", error);
    }
  };

  const ensureSession = async () => {
    if (currentSessionId && currentSessionId !== 'null') return currentSessionId;
    // Không tạo session tự động nữa, gán là 'new' để ChatArea xử lý lazy creation
    setCurrentSessionId('new');
    return 'new';
  };

  const handleNewChat = async () => {
    // Không gọi API tạo session ngay, chỉ set ID là 'new'
    setCurrentSessionId('new');
    setCurrentView('chat');
  };

  const handleGoToChat = () => {
    // Nếu đang ở session 'new' (chưa chat gì) và có session cũ, thì ưu tiên dùng session cũ
    if (currentSessionId === 'new' && sessions.length > 0) {
      const validSession = sessions.find(s => s.id !== 'new');
      if (validSession) {
        setCurrentSessionId(validSession.id);
      }
    }
    setCurrentView('chat');
  };

  const handleSelectSession = (id) => {
    setCurrentSessionId(id);
    setCurrentView('chat');
  };

  const handleDeleteSession = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa cuộc trò chuyện này?")) {
      try {
        await api.deleteSession(id);
        const updatedSessions = sessions.filter(s => s.id !== id);
        setSessions(updatedSessions);
        if (currentSessionId === id) {
          setCurrentSessionId(null);
        }
      } catch (error) {
        console.error("Lỗi khi xóa session:", error);
      }
    }
  };

  const handleSelectArticle = async (slug) => {
    setSelectedSlug(slug);
    setCurrentView('wiki-detail');
    await ensureSession();
  };

  const handleGoToWiki = () => {
    setCurrentView('wiki');
    setSelectedSlug(null);
  };

  return (
    <div className="d-flex vh-100 bg-light app-container">
      {/* Sidebar */}
      <Sidebar 
        sessions={sessions} 
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onGoToChat={handleGoToChat}
        onGoToWiki={handleGoToWiki}
        onDeleteSession={handleDeleteSession}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* Main Content Area */}
      <main className="flex-grow-1 overflow-hidden main-content shadow-sm m-2 rounded-3 border bg-white">
        {currentView === 'wiki' && (
          <WikiView onSelectArticle={handleSelectArticle} />
        )}
        
        {currentView === 'wiki-detail' && (
          <WikiDetail 
            slug={selectedSlug} 
            onBack={handleGoToWiki}
            onSelectArticle={handleSelectArticle}
            currentSessionId={currentSessionId}
            onSetSession={setCurrentSessionId}
            onRefreshSessions={fetchSessions}
          />
        )}

        {currentView === 'chat' && (
          <ChatArea 
            currentSessionId={currentSessionId} 
            onGoToWiki={handleGoToWiki}
            onSelectArticle={handleSelectArticle}
            onRefreshSessions={fetchSessions}
          />
        )}
      </main>

      <SettingsModal show={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
}

export default App;
