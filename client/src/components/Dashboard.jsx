import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Play, Calendar, User, TrendingUp } from 'lucide-react';

function Dashboard() {
  const [history, setHistory] = useState([
    { id: 'ws_123', title: 'Big Buck Bunny', status: 'In Progress', participants: 4 },
    { id: 'ws_124', title: 'The Elephant\'s Dream', status: 'Completed', participants: 2 }
  ]);
  const [recs, setRecs] = useState([
    { id: 't_1', title: 'Arcane', year: 2021, rating: 'TV-14' },
    { id: 't_2', title: 'Glass Onion', year: 2022, rating: 'PG-13' }
  ]);

  return (
    <div className="min-h-screen bg-[#141414] text-white p-12 font-sans">
      <header className="flex justify-between items-center mb-12">
        <h1 className="text-4xl font-bold text-[#E50914] tracking-tighter text-shadow-lg">AI Watch Spaces</h1>
        <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center font-bold">N</div>
      </header>

      {/* Analytics Summary */}
      <div className="grid grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Time Watched', value: '14.5 hrs', icon: <Play size={18}/> },
          { label: 'Avg Sync Drift', value: '18ms', icon: <TrendingUp size={18}/> },
          { label: 'AI Questions', value: '42', icon: <TrendingUp size={18}/> },
          { label: 'Trivia Hits', value: '128', icon: <Calendar size={18}/> }
        ].map((stat, i) => (
          <div key={i} className="bg-[#1F1F1F] p-6 rounded-xl border border-white/5 shadow-lg">
            <div className="text-gray-500 text-xs font-bold uppercase mb-2 flex items-center gap-2">
               {stat.icon} {stat.label}
            </div>
            <div className="text-2xl font-bold">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-12">
        {/* Left: Watch History */}
        <div className="col-span-2 space-y-8">
          <section>
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-white/90">
              <Calendar size={20} className="text-[#E50914]"/> Your Active Watch Spaces
            </h2>
            <div className="space-y-4">
              {history.map(space => (
                <div key={space.id} className="bg-[#1F1F1F] p-6 rounded-xl hover:bg-[#2F2F2F] transition-all border border-white/5 flex justify-between items-center group cursor-pointer">
                  <div>
                    <h3 className="font-bold text-lg mb-1 group-hover:text-[#E50914] transition-colors">{space.title}</h3>
                    <div className="flex gap-4 text-xs text-gray-500">
                      <span>Room ID: {space.id}</span>
                      <span>{space.participants} Participants</span>
                    </div>
                  </div>
                  <button className="bg-[#E50914] px-6 py-2 rounded-lg font-bold text-sm hover:scale-105 active:scale-95 transition-transform">REJOIN</button>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-6">Trending Now</h2>
            <div className="grid grid-cols-3 gap-4">
              {recs.map(rec => (
                <div key={rec.id} className="aspect-[2/3] bg-white/5 rounded-lg border border-white/10 p-6 flex flex-col justify-end hover:scale-105 transition duration-300 cursor-pointer overflow-hidden relative group shadow-2xl">
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80 group-hover:opacity-60"></div>
                  <div className="relative">
                    <span className="text-[10px] font-bold text-[#E50914] uppercase tracking-widest">{rec.rating}</span>
                    <h3 className="font-bold text-lg">{rec.title}</h3>
                    <p className="text-xs text-gray-400">{rec.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Sidebar / Activity */}
        <div className="space-y-8">
           <section className="bg-[#1F1F1F] p-8 rounded-2xl border border-white/5 shadow-2xl">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-gray-400 uppercase tracking-widest text-[10px]">
                 Friends Online
              </h2>
              <div className="space-y-5">
                {['Alice', 'Bob', 'Charlie'].map(f => (
                  <div key={f} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-[#E50914]/20 border border-white/10"></div>
                    <span className="text-sm font-semibold text-gray-300">{f}</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 ml-auto shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"></div>
                  </div>
                ))}
              </div>
           </section>

           <button className="w-full bg-[#E50914] py-4 rounded-xl font-bold hover:bg-[#F40B17] transition shadow-2xl shadow-red-900/40 uppercase tracking-widest text-sm hover:scale-[1.02] active:scale-[0.98]">
             Create New Watch Space
           </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

