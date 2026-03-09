import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle } from 'lucide-react';
import { getConversations } from '../../utils/api';
import { Avatar, Empty, Spinner } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../hooks/useWebSocket';
import './chat.css';

export default function ChatListPage() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchConversations = async () => {
    try {
      const res = await getConversations();
      setConversations(res.data.conversations);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => { fetchConversations(); }, []);

  useWebSocket((data) => {
    if (data.type === 'new_message') {
      fetchConversations(); // refresh on new message
    }
  });

  return (
    <div className="chat-list-page">
      <div className="page-header">
        <h1 className="page-header__title">Messages</h1>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <Spinner size={32} />
        </div>
      ) : conversations.length === 0 ? (
        <Empty
          icon="💬"
          title="No messages yet"
          description="Discover people and say hi 👋"
          action={
            <button className="btn btn--primary btn--md" onClick={() => navigate('/discover')}>
              Discover People
            </button>
          }
        />
      ) : (
        <div className="conv-list">
          {conversations.map((conv) => {
            const isMine = conv.sender_id?.toString() === user?._id?.toString();
            const preview = conv.sticker_id ? '🎭 Sticker' : conv.text;
            return (
              <div
                key={conv._id}
                className={`conv-item${conv.unread_count > 0 && !isMine ? ' conv-item--unread' : ''}`}
                onClick={() => navigate(`/messages/${conv.partner?._id}`)}
              >
                <Avatar src={conv.partner?.avatar_url} name={conv.partner?.name} size={50} />
                <div className="conv-item__info">
                  <div className="conv-item__top">
                    <span className="conv-item__name">{conv.partner?.name || 'Unknown'}</span>
                    <span className="conv-item__time">
                      {conv.created_at ? formatDistanceToNow(new Date(conv.created_at), { addSuffix: false }) : ''}
                    </span>
                  </div>
                  <div className="conv-item__bottom">
                    <span className="conv-item__preview">
                      {isMine && 'You: '}{preview}
                    </span>
                    {conv.unread_count > 0 && !isMine && (
                      <span className="badge badge--count">{conv.unread_count}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
