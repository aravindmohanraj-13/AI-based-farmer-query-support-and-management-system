import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { MessageSquare, ThumbsUp, Send, CheckCircle2, Award, User, Sparkles } from 'lucide-react';
import Translate from '../components/Translate';

export default function Forum() {
  const { user, token } = useAuth();
  const { t } = useI18n();
  
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // New thread inputs
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Comments inputs per thread
  const [activeReplyPostId, setActiveReplyPostId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const fetchPosts = async () => {
    if (!token) return;
    try {
      const res = await api.getForumPosts(token);
      if (res.success) {
        setPosts(res.data);
      }
    } catch (error) {
      console.error('Error fetching forum posts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchPosts();
    }
  }, [token]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    try {
      const res = await api.addForumPost({ title, content }, token);
      if (res.success) {
        setTitle('');
        setContent('');
        setShowAddForm(false);
        fetchPosts();
      }
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const handlePostReply = async (e, postId) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    try {
      const res = await api.addForumReply(postId, replyText, token);
      if (res.success) {
        setReplyText('');
        setActiveReplyPostId(null);
        fetchPosts();
      }
    } catch (error) {
      console.error('Error adding reply:', error);
    }
  };

  const handleUpvoteReply = async (postId, replyId) => {
    try {
      const res = await api.upvoteForumReply(postId, replyId);
      if (res.success) {
        fetchPosts();
      }
    } catch (error) {
      console.error('Error upvoting reply:', error);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this forum post?')) return;
    try {
      const res = await api.deleteForumPost(postId, token);
      if (res.success) {
        fetchPosts();
      } else {
        alert(res.message || 'Failed to delete post.');
      }
    } catch (error) {
      console.error('Error deleting post:', error);
    }
  };

  const handleDeleteReply = async (postId, replyId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      const res = await api.deleteForumReply(postId, replyId, token);
      if (res.success) {
        fetchPosts();
      } else {
        alert(res.message || 'Failed to delete comment.');
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
      
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-emerald-400" />
          <span>{t('forum.title')}</span>
        </h1>
        <p className="text-slate-400 text-sm">{t('forum.desc')}</p>
      </div>

      {/* Write Post / Form control */}
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
            Discussions Board
          </span>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 rounded-xl btn-primary text-slate-100 text-xs font-semibold cursor-pointer"
          >
            {showAddForm ? t('forum.cancelForm') : t('forum.createBtn')}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreatePost} className="glass-panel rounded-3xl p-6 flex flex-col gap-4 text-xs font-semibold">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">{t('forum.postTitle')}</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('forum.postTitlePlaceholder')}
                className="w-full p-2.5 rounded-lg input-field text-slate-200"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-mono text-slate-400 font-bold">{t('forum.postContent')}</label>
              <textarea
                required
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t('forum.placeholder')}
                className="w-full p-2.5 rounded-lg input-field text-slate-200 resize-none"
              />
            </div>
            <button type="submit" className="self-end px-6 py-2 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer">
              Publish Thread
            </button>
          </form>
        )}
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="text-center py-8 text-slate-400 text-sm">{t('common.loading')}</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-12 text-slate-500 text-xs">No active discussions. Create a thread!</div>
      ) : (
        <div className="flex flex-col gap-6">
          {posts.map(p => (
            <div key={p.id} className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-emerald-950/20">
              
              {/* Post Header */}
              <div className="flex flex-col gap-1.5 border-b border-emerald-950/15 pb-3 text-xs">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-emerald-400" /> {p.authorName}</span>
                  <div className="flex items-center gap-3">
                    <span>{new Date(p.createdAt || Date.now()).toLocaleDateString()}</span>
                    {user && (p.author_id === user.id || user.role === 'admin') && (
                      <button
                        onClick={() => handleDeletePost(p.id)}
                        className="text-red-400 hover:text-red-600 transition font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-200 mt-1"><Translate>{p.title}</Translate></h3>
                <p className="text-slate-300 leading-relaxed whitespace-pre-line font-medium"><Translate>{p.content}</Translate></p>
              </div>

              {/* Replies/Comments list */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  {p.replies.length} {t('forum.comments')}
                </span>

                <div className="flex flex-col gap-2.5 pl-4 border-l border-emerald-500/10">
                  {p.replies.map(r => (
                    <div key={r.id} className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 flex flex-col gap-2 relative">
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-200">{r.authorName}</span>
                          {r.isExpert && (
                            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-950/50 border border-cyan-500/30 text-[9px] text-cyan-400 font-mono tracking-wider font-extrabold uppercase animate-pulse">
                              <Award className="w-3 h-3 text-cyan-400" />
                              <span>{t('forum.verifiedExpert')}</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[9px] text-slate-500 font-mono">{new Date(r.createdAt || Date.now()).toLocaleTimeString()}</span>
                          {user && (r.author_id === user.id || user.role === 'admin') && (
                            <button
                              onClick={() => handleDeleteReply(p.id, r.id)}
                              className="text-red-400 hover:text-red-600 transition font-bold cursor-pointer text-[10px]"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-slate-300 leading-relaxed whitespace-pre-line"><Translate>{r.content}</Translate></p>

                      <div className="flex items-center gap-4 mt-1">
                        <button
                          onClick={() => handleUpvoteReply(p.id, r.id)}
                          className="flex items-center gap-1.5 text-slate-500 hover:text-emerald-400 transition cursor-pointer text-[10px]"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{r.upvotes || 0}</span>
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              </div>

              {/* Write Comment Form */}
              {activeReplyPostId === p.id ? (
                <form onSubmit={(e) => handlePostReply(e, p.id)} className="flex flex-col gap-2 mt-2">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={t('forum.writeReply')}
                    required
                    rows={2}
                    className="w-full p-3 rounded-xl input-field text-xs text-slate-200 resize-none"
                  />
                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer"
                    >
                      {t('forum.sendReply')}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setActiveReplyPostId(null); setReplyText(''); }}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-400 font-semibold cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => { setActiveReplyPostId(p.id); setReplyText(''); }}
                  className="self-start text-xs text-emerald-400 font-semibold hover:underline flex items-center gap-1.5 cursor-pointer mt-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t('forum.replyToThread')}</span>
                </button>
              )}

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
