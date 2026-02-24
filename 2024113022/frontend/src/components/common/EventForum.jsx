import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const SOCKET_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace('/api', '');

const EventForum = ({ eventId }) => {
  const { role } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [accessError, setAccessError] = useState('');

  const socket = useMemo(() => io(SOCKET_URL, { autoConnect: false }), []);

  const fetchMessages = useCallback(async () => {
    try {
      const response = await api.get(`/events/${eventId}/forum`);
      setMessages(response.data.messages || []);
      setAccessError('');
    } catch (error) {
      if (error.response?.status === 403) {
        setAccessError(error.response?.data?.error || 'You do not have access to this forum');
      }
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (accessError) return;

    socket.connect();
    socket.emit('forum:join', { eventId });

    socket.on('forum:message:new', (message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on('forum:message:updated', (updated) => {
      setMessages((prev) => prev.map((message) => (message._id === updated._id ? updated : message)));
    });

    socket.on('forum:message:deleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((message) => message._id !== messageId));
    });

    return () => {
      socket.emit('forum:leave', { eventId });
      socket.disconnect();
      socket.off('forum:message:new');
      socket.off('forum:message:updated');
      socket.off('forum:message:deleted');
    };
  }, [socket, eventId, accessError]);

  const submitMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await api.post(`/events/${eventId}/forum`, {
        message: newMessage,
        parentMessageId: replyTo || null
      });
      setNewMessage('');
      setReplyTo(null);
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to post message');
    }
  };

  const toggleReaction = async (messageId, emoji) => {
    try {
      await api.patch(`/events/forum/${messageId}/reaction`, { emoji });
    } catch (error) {
      alert('Failed to update reaction');
    }
  };

  const togglePin = async (messageId) => {
    try {
      await api.patch(`/events/forum/${messageId}/pin`);
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to pin message');
    }
  };

  const deleteMessage = async (messageId) => {
    try {
      await api.delete(`/events/forum/${messageId}`);
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to delete message');
    }
  };

  // Organize messages into threads
  const organizeThreads = () => {
    const topLevel = [];
    const repliesMap = {};

    // Build replies map for all messages
    messages.forEach((message) => {
      if (!message.parentMessageId) {
        topLevel.push(message);
      } else {
        if (!repliesMap[message.parentMessageId]) {
          repliesMap[message.parentMessageId] = [];
        }
        repliesMap[message.parentMessageId].push(message);
      }
    });

    // Sort top-level messages (pinned first, then by date)
    topLevel.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return { topLevel, repliesMap };
  };

  const renderMessage = (message, depth = 0, repliesMap) => {
    const isReply = depth > 0;
    
    return (
      <div key={message._id} className="space-y-2">
        <div className={`border rounded p-3 ${isReply ? 'ml-8 border-l-4 border-blue-300' : ''} ${message.isPinned && !isReply ? 'bg-yellow-50 border-yellow-300' : 'bg-gray-50'}`}>
          <div className="flex justify-between items-start gap-4">
            <div>
              <p className="font-semibold">
                {message.authorName} <span className="text-xs text-gray-500">({message.authorRole})</span>
                {message.isPinned && !isReply && <span className="ml-2 text-xs text-yellow-700">📌 Pinned</span>}
                {isReply && <span className="ml-2 text-xs text-blue-600">↳ Reply</span>}
              </p>
              <p className="text-sm text-gray-500">{new Date(message.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex gap-2 text-sm">
              <button className="text-blue-600 hover:underline" onClick={() => setReplyTo(message._id)}>Reply</button>
              {role === 'organizer' && !isReply && (
                <button className="text-orange-600 hover:underline" onClick={() => togglePin(message._id)}>{message.isPinned ? 'Unpin' : 'Pin'}</button>
              )}
              <button className="text-red-600 hover:underline" onClick={() => deleteMessage(message._id)}>Delete</button>
            </div>
          </div>

          <p className="mt-2">{message.message}</p>

          <div className="mt-2 flex gap-2">
            {['👍', '❤️', '🔥'].map((emoji) => {
              const reaction = (message.reactions || []).find((item) => item.emoji === emoji);
              return (
                <button
                  key={emoji}
                  className="text-sm px-2 py-1 border rounded hover:bg-gray-100"
                  onClick={() => toggleReaction(message._id, emoji)}
                >
                  {emoji} {reaction?.users?.length || 0}
                </button>
              );
            })}
          </div>
        </div>

        {/* Recursively render nested replies */}
        {repliesMap[message._id] && repliesMap[message._id].length > 0 && (
          <div className="space-y-2">
            {repliesMap[message._id]
              .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
              .map((reply) => renderMessage(reply, depth + 1, repliesMap))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return <div className="bg-white rounded-lg shadow p-6">Loading forum...</div>;
  }

  if (accessError) {
    return (
      <div className="bg-white rounded-lg shadow p-6 mt-6">
        <h3 className="text-xl font-bold mb-2">Discussion Forum</h3>
        <p className="text-sm text-gray-600">{accessError}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 mt-6">
      <h3 className="text-xl font-bold mb-4">Discussion Forum</h3>

      <form onSubmit={submitMessage} className="mb-4">
        {replyTo && (
          <div className="bg-blue-50 border border-blue-200 rounded p-2 mb-2 flex justify-between items-center">
            <p className="text-sm text-blue-800">
              💬 Replying to: <span className="font-semibold">{messages.find(m => m._id === replyTo)?.authorName || 'message'}</span>
            </p>
            <button type="button" className="text-blue-600 hover:underline text-sm" onClick={() => setReplyTo(null)}>
              ✕ Cancel
            </button>
          </div>
        )}
        <textarea
          className="w-full border rounded p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          rows="3"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={replyTo ? "Write your reply..." : "Ask a question or post an update"}
        />
        <button className="mt-2 bg-primary text-white px-4 py-2 rounded hover:bg-blue-600 transition font-semibold">
          {replyTo ? '↩️ Post Reply' : '📤 Post Message'}
        </button>
      </form>

      <div className="space-y-4 max-h-[500px] overflow-y-auto">
        {messages.length === 0 ? (
          <p className="text-gray-600 text-center py-8">No messages yet. Be the first to start a discussion!</p>
        ) : (
          (() => {
            const { topLevel, repliesMap } = organizeThreads();
            return topLevel.map((message) => renderMessage(message, 0, repliesMap));
          })()
        )}
      </div>
    </div>
  );
};

export default EventForum;
