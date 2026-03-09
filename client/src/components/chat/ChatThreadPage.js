import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Send, ChevronLeft, Smile, Sticker, MoreVertical, Check, CheckCheck } from 'lucide-react';
import { getMessages, sendMessage, getStickers, reactToMessage } from '../../utils/api';
import { getProfile } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../hooks/useWebSocket';
import { Avatar, Spinner } from '../ui';
import './chat.css';

const QUICK_EMOJIS = ['❤️', '😂', '🔥', '👏', '😮', '😢', '🎉', '💯'];

export default function ChatThreadPage() {
  const { userId } = useParams();
  const { user: me } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [partner, setPartner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [stickers, setStickers] = useState([]);
  const [showStickers, setShowStickers] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [typing, setTyping] = useState(false);
  const [reactionTarget, setReactionTarget] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    Promise.all([
      getMessages(userId),
      getProfile(userId).catch(() => null),
      getStickers(),
    ]).then(([msgRes, profileRes, stickerRes]) => {
      setMessages(msgRes.data.messages);
      setPartner(profileRes?.data?.user || null);
      setStickers(stickerRes.data.stickers);
    }).catch(() => toast.error('Could not load chat'))
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const { send: wsSend } = useWebSocket(useCallback((data) => {
    if (data.type === 'new_message' && data.message) {
      const msg = data.message;
      if (
        (msg.sender_id === userId && msg.receiver_id === me._id) ||
        (msg.sender_id === me._id && msg.receiver_id === userId)
      ) {
        setMessages(prev => [...prev, msg]);
      }
    }
    if (data.type === 'typing' && data.from === userId) {
      setTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 2000);
    }
  }, [userId, me._id]));

  const handleInputChange = (e) => {
    setText(e.target.value);
    wsSend({ type: 'typing', to: userId });
  };

  const handleSend = async (msgText, stickerId = null) => {
    if (!msgText?.trim() && !stickerId) return;
    setSending(true);
    const optimistic = {
      _id: `tmp-${Date.now()}`,
      sender_id: me._id,
      receiver_id: userId,
      text: msgText || '',
      sticker_id: stickerId,
      created_at: new Date().toISOString(),
      optimistic: true,
    };
    setMessages(prev => [...prev, optimistic]);
    setText('');
    setShowStickers(false);
    setShowEmojis(false);

    try {
      const res = await sendMessage(userId, { text: msgText, sticker_id: stickerId });
      setMessages(prev => prev.map(m => m._id === optimistic._id ? res.data.message : m));
    } catch (err) {
      setMessages(prev => prev.filter(m => m._id !== optimistic._id));
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (msgId, emoji) => {
    try {
      const res = await reactToMessage(msgId, emoji);
      setMessages(prev => prev.map(m => m._id === msgId ? res.data.message : m));
    } catch (_) {}
    setReactionTarget(null);
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <Spinner size={36} />
    </div>
  );

  return (
    <div className="chat-thread">
      {/* Header */}
      <div className="chat-header">
        <button className="page-header__back" onClick={() => navigate('/messages')}>
          <ChevronLeft size={20} />
        </button>
        <Avatar src={partner?.avatar_url} name={partner?.name} size={36} />
        <div className="chat-header__info" onClick={() => navigate(`/u/${partner?.username}`)}>
          <span className="chat-header__name">{partner?.name || 'User'}</span>
          <span className="chat-header__sub">@{partner?.username || userId}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="messages-area">
        {messages.length === 0 && (
          <div className="chat-empty">
            <Avatar src={partner?.avatar_url} name={partner?.name} size={64} />
            <p className="chat-empty__name">{partner?.name}</p>
            <p className="chat-empty__hint">No messages yet — say hi! 👋</p>
          </div>
        )}

        {messages.map((msg, i) => {
          const isMine = msg.sender_id?.toString() === me._id?.toString() ||
                         msg.sender_id === me._id;
          const prev = messages[i - 1];
          const showDate = !prev || 
            new Date(msg.created_at).toDateString() !== new Date(prev.created_at).toDateString();

          return (
            <div key={msg._id}>
              {showDate && (
                <div className="msg-date">
                  {format(new Date(msg.created_at), 'MMMM d, yyyy')}
                </div>
              )}
              <div
                className={`msg-row${isMine ? ' msg-row--mine' : ''}`}
                onDoubleClick={() => setReactionTarget(reactionTarget === msg._id ? null : msg._id)}
              >
                {!isMine && (
                  <Avatar src={partner?.avatar_url} name={partner?.name} size={28} />
                )}
                <div className={`bubble${isMine ? ' bubble--mine' : ''}${msg.optimistic ? ' bubble--sending' : ''}`}>
                  {msg.sticker_id ? (
                    <span className="sticker-bubble">
                      {stickers.find(s => s.id === msg.sticker_id)?.emoji || '🎭'}
                    </span>
                  ) : (
                    <span className="bubble__text">{msg.text}</span>
                  )}

                  {msg.emoji_reactions?.length > 0 && (
                    <div className="bubble__reactions">
                      {Object.entries(
                        msg.emoji_reactions.reduce((acc, r) => {
                          acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                          return acc;
                        }, {})
                      ).map(([emoji, count]) => (
                        <span key={emoji} className="reaction" onClick={() => handleReact(msg._id, emoji)}>
                          {emoji}{count > 1 && <span>{count}</span>}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="bubble__meta">
                    <span className="bubble__time">{format(new Date(msg.created_at), 'HH:mm')}</span>
                    {isMine && (
                      msg.read_at
                        ? <CheckCheck size={12} color="var(--primary)" />
                        : <Check size={12} color="var(--text-muted)" />
                    )}
                  </div>
                </div>

                {/* Reaction picker */}
                {reactionTarget === msg._id && (
                  <div className="reaction-picker animate-scale-in">
                    {QUICK_EMOJIS.map(e => (
                      <button key={e} onClick={() => handleReact(msg._id, e)}>{e}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="typing-indicator">
            <span /><span /><span />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Sticker picker */}
      {showStickers && (
        <div className="sticker-picker animate-slide-up">
          <p className="sticker-picker__title">Stickers</p>
          <div className="sticker-grid">
            {stickers.map(s => (
              <button key={s.id} className="sticker-item" onClick={() => handleSend('', s.id)}>
                <span>{s.emoji}</span>
                <span className="sticker-item__label">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Emoji quick-pick */}
      {showEmojis && (
        <div className="emoji-quick animate-slide-up">
          {QUICK_EMOJIS.map(e => (
            <button key={e} onClick={() => setText(t => t + e)}>{e}</button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="chat-input-wrap">
        <button
          className={`chat-input-btn${showStickers ? ' active' : ''}`}
          onClick={() => { setShowStickers(v => !v); setShowEmojis(false); }}
          title="Stickers"
        >
          <Sticker size={22} />
        </button>
        <button
          className={`chat-input-btn${showEmojis ? ' active' : ''}`}
          onClick={() => { setShowEmojis(v => !v); setShowStickers(false); }}
          title="Emoji"
        >
          <Smile size={22} />
        </button>
        <input
          ref={inputRef}
          className="chat-input"
          placeholder="Message…"
          value={text}
          onChange={handleInputChange}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(text);
            }
          }}
        />
        <button
          className={`chat-send-btn${text.trim() ? ' active' : ''}`}
          onClick={() => handleSend(text)}
          disabled={!text.trim() && !sending}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
