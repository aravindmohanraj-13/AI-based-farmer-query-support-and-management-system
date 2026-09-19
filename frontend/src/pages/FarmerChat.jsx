import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  UserCheck, MessageSquare, Send, Search, Sparkles, 
  ArrowRight, ShieldAlert, Leaf, HelpCircle, Star, BadgeCheck,
  ChevronRight, ArrowLeft
} from 'lucide-react';

export default function FarmerChat() {
  const { token, user } = useAuth();
  const { t } = useI18n();

  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedExpert, setSelectedExpert] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [alertMessage, setAlertMessage] = useState(null);
  const [conversationsMap, setConversationsMap] = useState({});
  const [notificationsMap, setNotificationsMap] = useState({});

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const fetchChatMetadata = async () => {
    if (!token) return;
    try {
      const resExp = await api.getAvailableExperts(token);
      if (resExp.success) {
        setExperts(resExp.data || []);
      }
      
      const resConv = await api.getChatConversations(token);
      if (resConv.success) {
        setConversationsMap(resConv.data || {});
      }

      const resNotif = await api.getChatNotifications(token);
      if (resNotif.success) {
        setNotificationsMap(resNotif.data || {});
      }
    } catch (e) {
      console.error('Error fetching chat metadata:', e);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchChatMetadata();
    setLoading(false);
    
    const interval = setInterval(fetchChatMetadata, 3000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    const savedId = localStorage.getItem('agri_chat_selected_user');
    if (savedId && experts.length > 0) {
      const found = experts.find(e => e.id === savedId || e.expertId === savedId);
      if (found) {
        setSelectedExpert(found);
        loadHistory(found);
        localStorage.removeItem('agri_chat_selected_user');
      }
    }
  }, [experts]);

  const getGreeting = (expert) => {
    const spec = (expert.specialization || expert.domain || '').toLowerCase();
    const name = expert.name || expert.fullName || 'Expert';
    
    if (spec.includes('disease') || spec.includes('pathology')) {
      return `Hello! I am ${name}, a Plant Disease specialist. How can I help you diagnose your crop health issues or identify leaf spots today?`;
    }
    if (spec.includes('pest') || spec.includes('insect') || spec.includes('entomology')) {
      return `Hello! I am ${name}, an Entomology and Pest Control expert. Feel free to describe any insect or pest damage you are noticing on your farm.`;
    }
    if (spec.includes('soil') || spec.includes('nutrient') || spec.includes('fertilizer')) {
      return `Greetings! I am ${name}, specializing in Soil Health and Fertilizers. Ask me about pH levels, organic composting, or NPK requirements.`;
    }
    if (spec.includes('water') || spec.includes('irrigation')) {
      return `Hi! I am ${name}, an Irrigation and Water Management engineer. Tell me about your watering system, rain management, or soil moisture concerns.`;
    }
    if (spec.includes('scheme') || spec.includes('govt') || spec.includes('government') || spec.includes('subsidy')) {
      return `Hello! I am ${name}, agricultural schemes officer. I can guide you through PM-KISAN, Kisan Credit Card (KCC) loans, or crop insurance registration.`;
    }
    return `Hello! I am ${name}, agricultural specialist. How can I assist you with your farming queries today?`;
  };

  const loadHistory = async (expert) => {
    if (!token || !expert || !user) return;
    try {
      const expertId = expert.id || expert.expertId;
      const res = await api.getChatHistory(expertId, token);
      if (res.success && res.data) {
        const myId = user.id || user._id?.toString();
        const formatted = res.data.map(msg => ({
          sender: msg.sender_id === myId ? 'farmer' : 'expert',
          text: msg.message,
          time: new Date(msg.createdAt || msg.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
        
        // Done formatting history
        
        if (formatted.length === 0) {
          const greetingText = getGreeting(expert);
          setChatMessages([
            { sender: 'expert', text: greetingText, time: '10:00 AM' }
          ]);
        } else {
          setChatMessages(formatted);
        }
      }
    } catch (e) {
      console.error('Error loading history:', e);
    }
  };

  const selectExpert = (expert) => {
    setSelectedExpert(expert);
    loadHistory(expert);
  };

  useEffect(() => {
    if (!selectedExpert || !token) return;
    
    const interval = setInterval(() => {
      loadHistory(selectedExpert);
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedExpert, token]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedExpert) return;

    const currentMsg = newMessage;
    setNewMessage('');

    try {
      const expertId = selectedExpert.id || selectedExpert.expertId;
      const res = await api.sendChatMessage(expertId, currentMsg, token);
      if (res.success) {
        loadHistory(selectedExpert);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const isUserOnline = (userObj) => {
    if (!userObj || !userObj.last_active) return false;
    const diff = new Date() - new Date(userObj.last_active);
    return diff < 10000;
  };

  const filteredExperts = experts.filter(exp => {
    const name = (exp.name || exp.fullName || '').toLowerCase();
    const spec = (exp.specialization || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return name.includes(query) || spec.includes(query);
  });

  const sortedExperts = [...filteredExperts].sort((a, b) => {
    const timeA = conversationsMap[a.id]?.createdAt ? new Date(conversationsMap[a.id].createdAt) : new Date(0);
    const timeB = conversationsMap[b.id]?.createdAt ? new Date(conversationsMap[b.id].createdAt) : new Date(0);
    return timeB - timeA;
  });

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full relative pb-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#10D28C]/10 pb-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-green-600 animate-pulse" />
            <span>Consult Agriculture Experts</span>
          </h1>
          <p className="text-slate-500 text-sm font-semibold">
            Get personalized advisory & crop solutions from verified specialists
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-3xl shadow-xl overflow-hidden h-[580px] flex flex-col md:flex-row">
        
        {/* Left Side: Expert list */}
        <div className={`w-full md:w-1/3 flex flex-col border-r border-[#E5E7EB] bg-slate-50/50 ${selectedExpert ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-[#E5E7EB] bg-white flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3 top-3.5" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search experts or specialty..."
                className="w-full h-11 pl-10 pr-4 bg-[#F8FFF5] border border-[#E5E7EB] rounded-2xl text-xs text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] transition"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-green-600 animate-spin"></div>
                <span className="text-xs text-slate-400 font-semibold">Loading agricultural specialists...</span>
              </div>
            ) : filteredExperts.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs font-semibold">
                No specialists found matching your search.
              </div>
            ) : (
              sortedExperts.map(exp => (
                <div 
                  key={exp.id || exp.expertId}
                  onClick={() => selectExpert(exp)}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 relative ${
                    selectedExpert?.id === exp.id 
                      ? 'bg-[#F1FFF0] border-[#2E7D32] text-[#1B4332] shadow-sm' 
                      : 'bg-white border-[#E5E7EB] hover:border-[#C8E6C9] hover:bg-[#F8FFF5]/40 text-slate-700'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                    {exp.name ? exp.name.split(' ').pop().substring(0, 2).toUpperCase() : 'EX'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold truncate block">{exp.name || exp.fullName}</span>
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    </div>
                    <span className="text-[10px] text-[#2E7D32] font-extrabold truncate block mt-0.5 uppercase tracking-wide font-mono">
                      {exp.specialization}
                    </span>
                    <span className="text-[9px] text-slate-400 font-semibold truncate block mt-0.5">
                      Exp: {exp.experience} &bull; {exp.district}
                    </span>
                  </div>
                  <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                    <span className={`w-2 h-2 rounded-full ${isUserOnline(exp) ? 'bg-emerald-500 shadow-[0_0_8px_#10B981]' : 'bg-slate-300'}`}></span>
                    {notificationsMap[exp.id] > 0 && (
                      <span className="flex items-center justify-center min-w-5 h-5 px-1 bg-red-500 text-white font-bold rounded-full text-[9px] shadow-sm animate-pulse">
                        {notificationsMap[exp.id]}
                      </span>
                    )}
                    <div className="flex items-center gap-0.5 mt-2 bg-amber-50 border border-amber-200/50 px-1 py-0.5 rounded text-[8px] font-bold text-amber-700">
                      <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                      <span>{exp.rating || '4.8'}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Message pane */}
        <div className={`flex-1 flex flex-col h-full bg-slate-50 justify-between ${!selectedExpert ? 'hidden md:flex' : 'flex'}`}>
          {selectedExpert ? (
            <>
              {/* Active Expert Header */}
              <div className="bg-white border-b border-[#E5E7EB] p-4 flex items-center justify-between shrink-0 shadow-sm">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setSelectedExpert(null)}
                    className="p-1 rounded-lg text-slate-500 hover:bg-[#F3FBF3] hover:text-[#2E7D32] md:hidden cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-[#2E7D32] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-md">
                    {selectedExpert.name ? selectedExpert.name.split(' ').pop().substring(0, 2).toUpperCase() : 'EX'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-extrabold text-[#1B4332]">{selectedExpert.name || selectedExpert.fullName}</h4>
                      <BadgeCheck className="w-3.5 h-3.5 text-blue-500" />
                    </div>
                    <p className="text-[10px] text-[#2E7D32] font-bold uppercase tracking-wider font-mono">
                      {selectedExpert.specialization}
                    </p>
                  </div>
                </div>

                <div className="text-right hidden sm:block">
                  <span className="text-[10px] text-slate-400 font-semibold block">Experience</span>
                  <span className="text-xs font-bold text-[#1B4332]">{selectedExpert.experience}</span>
                </div>
              </div>

              {/* Chat Messages Logs */}
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {chatMessages.map((msg, idx) => (
                  <div 
                    key={idx}
                    className={`flex flex-col max-w-[80%] rounded-2xl p-3.5 text-xs shadow-sm leading-relaxed ${
                      msg.sender === 'farmer' 
                        ? 'self-end bg-[#2E7D32] text-white font-semibold rounded-tr-none' 
                        : 'self-start bg-white border border-[#E5E7EB] text-[#1B4332] rounded-tl-none'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span className={`text-[9px] font-mono self-end mt-1.5 ${msg.sender === 'farmer' ? 'text-green-100' : 'text-slate-400'}`}>
                      {msg.time}
                    </span>
                  </div>
                ))}

                {isTyping && (
                  <div className="self-start bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-none p-3.5 shadow-sm flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400">{selectedExpert.name || 'Expert'} is typing</span>
                    <div className="flex gap-1 items-center justify-center mt-1">
                      <div className="w-1.5 h-1.5 bg-[#2E7D32] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-[#2E7D32] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-[#2E7D32] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Form (Moved to bottom) */}
              <form onSubmit={handleSend} className="bg-white border-t border-[#E5E7EB] p-3 flex gap-2 shrink-0 shadow-sm z-10">
                <input 
                  type="text"
                  required
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={`Ask ${selectedExpert.name ? selectedExpert.name.split(' ').pop() : 'expert'} about ${selectedExpert.specialization || 'your farming issues'}...`}
                  className="flex-1 h-11 px-4 bg-slate-50 border border-[#E5E7EB] rounded-xl text-xs text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] transition"
                />
                <button 
                  type="submit"
                  className="h-11 px-6 bg-[#2E7D32] hover:bg-[#1B5E20] text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4 p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-white border border-[#E5E7EB] text-[#2E7D32] flex items-center justify-center shadow-md">
                <UserCheck className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-[#1B4332]">No Expert Selected</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Please select an expert from the list on the left to start consulting about your crops and schemes.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>



    </div>
  );
}
