import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { Play, Pause, MessageSquare, Bot, Shield, Vote, Send, Users } from 'lucide-react';

const socket = io('http://localhost:5000');

function WatchRoom({ watchSpaceId, isHost = true }) {
    const [playbackState, setPlaybackState] = useState({ state: 'pause', positionSeconds: 0 });
    const [drift, setDrift] = useState(0); // Added drift state
    const [aiResponse, setAiResponse] = useState({ answer: '', sources: [] });
    const [question, setQuestion] = useState('');
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState([]);
    const [activeTab, setActiveTab] = useState('chat');
    const videoRef = useRef(null);

    const [trivia, setTrivia] = useState(null); // Added trivia state

    useEffect(() => {
        socket.emit('room.join', { watchSpaceId });
        socket.on('room.sync.pong', (data) => {
            const now = Date.now();
            const roundTrip = now - data.clientSentAt;
            setDrift(roundTrip / 2);
        });

        // Ping every 5 seconds
        const interval = setInterval(() => {
            socket.emit('room.sync.ping', { clientSentAt: Date.now() });
        }, 5000);

    const [vote, setVote] = useState(null);
    const [votes, setVotes] = useState({});

        socket.on('room.playback.update', (data) => {
            setPlaybackState(data);
            if (videoRef.current) {
                if (Math.abs(videoRef.current.currentTime - data.positionSeconds) > 0.5) {
                    videoRef.current.currentTime = data.positionSeconds;
                }
                if (data.state === 'play') videoRef.current.play().catch(() => {});
                else videoRef.current.pause();
            }
        });
        socket.on('room.chat.message', (msg) => setMessages(prev => [...prev, msg]));
        socket.on('room.ai.trivia', (data) => setTrivia(data)); // Added trivia handler
        
        return () => { 
            socket.off('room.playback.update'); 
            socket.off('room.chat.message'); 
            socket.off('room.ai.trivia');
        socket.on('room.variation.voteOpen', (data) => setVote(data));
        socket.on('room.variation.voteTally', (data) => setVotes(prev => ({...prev, [data.optionId]: (prev[data.optionId] || 0) + 1})));
        socket.on('room.variation.applied', (data) => { setVote(null); setVotes({}); /* Apply logic */ });

            socket.off('room.sync.pong');
            clearInterval(interval);
        };
    }, [watchSpaceId]);

    const handlePlaybackChange = (state) => {
        socket.emit('room.playback.update', {
            watchSpaceId, state, positionSeconds: videoRef.current ? videoRef.current.currentTime : 0
        });
    };

    const sendChatMessage = () => {
        if (!chatInput.trim()) return;
        socket.emit('room.chat.message', { watchSpaceId, text: chatInput, user: 'User' });
        setChatInput('');
    };

    const askAi = async () => {
        if (!question.trim()) return;
        try {
            const res = await axios.post('http://localhost:5000/api/v1/watch-spaces/' + watchSpaceId + '/ai/ask', {
                userId: 'u_1', currentTs: videoRef.current?.currentTime || 0, question
            });
            setAiResponse(res.data);
            setQuestion('');
        } catch (error) { console.error('AI Error:', error); }
    };

    return (
        <div className='flex h-screen bg-[#141414] text-white font-sans overflow-hidden'>
            <div className='flex-1 flex flex-col p-6 gap-4'>
                <div className='flex justify-between items-center'>
                    <h1 className='text-2xl font-bold text-[#E50914] tracking-tight'>Watch Room: {watchSpaceId}</h1>
                    <div className='bg-green-500/20 text-green-400 text-[10px] uppercase font-bold px-2 py-1 rounded border border-green-500/30'>Sync: {drift.toFixed(0)}ms</div>
                </div>
                <div className='relative flex-1 bg-black rounded-xl overflow-hidden border border-[#1F1F1F] shadow-2xl group'>
                    <video ref={videoRef} src='https://www.w3schools.com/html/mov_bbb.mp4' className='w-full h-full object-contain' />
                    {trivia && (
                        <div className='absolute top-6 left-6 max-w-xs bg-black/80 backdrop-blur-md border border-[#E50914]/40 p-4 rounded-xl shadow-2xl animate-in fade-in slide-in-from-top-4'>
                            <div className='flex items-center gap-2 mb-2'>
                                <Bot size={16} className='text-[#E50914]' />
                                <span className='text-[10px] font-bold uppercase tracking-widest text-gray-400'>Did you know?</span>
                                <button onClick={() => setTrivia(null)} className='ml-auto text-gray-500 hover:text-white'>×</button>
                            </div>
                            <p className='text-sm leading-relaxed text-gray-100'>{trivia.text}</p>
                        </div>
                    )}
                    <div className='absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-6'>
                        <button onClick={() => handlePlaybackChange(playbackState.state === 'play' ? 'pause' : 'play')}>
                            {playbackState.state === 'play' ? <Pause fill='white' /> : <Play fill='white' />}
                        </button>
                        <div className='flex-1 h-1 bg-white/30 rounded-full'><div className='h-full bg-[#E50914]' style={{ width: '30%' }}></div></div>
                        <select className='bg-transparent text-sm border-b border-[#E50914] outline-none'>
                            <option className='bg-[#141414]'>English (CC)</option>
                        </select>
                    </div>
                </div>
            </div>
            <div className='w-[400px] bg-[#1F1F1F] border-l border-white/10 flex flex-col'>
                <div className='flex border-b border-white/5 bg-black/20'>
                    {['chat', 'ai', 'host'].map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)} className={'flex-1 flex flex-col items-center py-4 transition ' + (activeTab === tab ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-500 hover:text-gray-300')}>
                            {tab === 'chat' ? <MessageSquare size={20} /> : tab === 'ai' ? <Bot size={20} /> : <Shield size={20} />}
                            <span className='text-[10px] mt-1 font-bold uppercase'>{tab}</span>
                        </button>
                    ))}
                </div>
                <div className='flex-1 flex flex-col overflow-hidden p-4'>
                    {activeTab === 'chat' ? (
                        <>
                            <div className='flex-1 overflow-y-auto space-y-4'>{messages.map((m, i) => (<div key={i}><span className='text-[11px] font-bold text-gray-500'>{m.user}</span><div className='bg-white/5 p-2 rounded text-sm'>{m.text}</div></div>))}</div>
                            <div className='flex gap-2 mt-2'><input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()} className='flex-1 bg-white/5 border border-white/10 rounded p-2 text-sm outline-none' placeholder='Chat...' /><button onClick={sendChatMessage} className='p-2 bg-[#E50914] rounded'><Send size={18} /></button></div>
                        </>
                    ) : activeTab === 'ai' ? (
                        <div className='flex flex-col h-full'><div className='flex-1 overflow-y-auto'>{aiResponse.answer && <div className='bg-[#E50914]/10 border border-[#E50914]/20 p-4 rounded-xl text-sm'>{aiResponse.answer}</div>}</div><textarea value={question} onChange={(e) => setQuestion(e.target.value)} className='w-full bg-white/5 border border-white/10 rounded p-3 text-sm h-24 mt-2 outline-none' placeholder='Ask Co-Pilot...' /><button onClick={askAi} className='w-full bg-[#E50914] font-bold py-3 rounded mt-2 flex items-center justify-center gap-2'><Bot size={18} /> Ask AI</button></div>
                    ) : (
                        <div className='space-y-6'><div><h3 className='text-xs font-bold text-gray-500 uppercase flex items-center mb-3'><Users size={14} className='mr-2' /> Presence (1)</h3><div className='bg-white/5 p-3 rounded flex items-center gap-3'><div className='w-8 h-8 bg-[#E50914] rounded-full flex items-center justify-center font-bold text-xs'>U</div><span className='text-sm'>You (Admin)</span></div></div><button className='w-full bg-white/10 font-bold py-3 rounded flex items-center justify-center gap-2'><Vote size={14} /> Open Vote</button></div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default WatchRoom;