/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Book, 
  Search, 
  Sparkles, 
  ArrowLeft, 
  History, 
  Trash2, 
  Download,
  BookOpen,
  Feather,
  Skull,
  Ghost,
  Wind
} from "lucide-react";
import Markdown from 'react-markdown';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface Story {
  id: string;
  title: string;
  content: string;
  prompt: string;
  genre: string;
  timestamp: number;
}

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState('dark-fantasy');
  const [isGenerating, setIsGenerating] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [view, setView] = useState<'dashboard' | 'library' | 'scribe' | 'reader'>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // Load stories from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('grave_garden_stories');
    if (saved) {
      try {
        setStories(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved stories", e);
      }
    }
  }, []);

  // Save stories to local storage whenever they change
  useEffect(() => {
    localStorage.setItem('grave_garden_stories', JSON.stringify(stories));
  }, [stories]);

  const generateStory = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    try {
      const modelName = "gemini-3-flash-preview";
      const systemInstruction = `
        You are a master storyteller in the "Grave Garden", a mysterious, atmospheric, and slightly gothic library.
        Your stories should be vivid, immersive, and match the user's requested genre.
        Always format the story in Markdown. 
        Start with a Bold Title (H1).
        End with a short philosophical or mysterious "Guardian's Comment".
        Keep the length medium (around 500-800 words).
      `;

      const result = await ai.models.generateContent({
        model: modelName,
        contents: `Write a ${genre} story based on this prompt: "${prompt}"`,
        config: {
          systemInstruction,
        },
      });

      const storyText = result.text || "The Garden remained silent. No story blossomed.";
      const lines = storyText.split('\n');
      const titleLine = lines.find(l => l.startsWith('# ')) || lines[0];
      const title = titleLine.replace('# ', '').trim();

      const newStory: Story = {
        id: crypto.randomUUID(),
        title,
        content: storyText,
        prompt,
        genre,
        timestamp: Date.now(),
      };

      setStories(prev => [newStory, ...prev]);
      setSelectedStory(newStory);
      setView('reader');
      setPrompt('');
    } catch (err) {
      console.error("Story generation failed", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteStory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setStories(prev => prev.filter(s => s.id !== id));
    if (selectedStory?.id === id) {
      setSelectedStory(null);
      setView('dashboard');
    }
  };

  const filteredStories = stories.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.prompt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats
  const totalWords = stories.reduce((acc, s) => acc + s.content.split(/\s+/).length, 0);
  const totalStories = stories.length;

  return (
    <div className="h-screen bg-bg flex flex-col font-sans overflow-hidden">
      {/* Top Navigation Bar */}
      <nav className="h-16 border-b border-border flex items-center justify-between px-6 bg-navbar shrink-0">
        <div className="flex items-center gap-4 cursor-pointer group" onClick={() => setView('dashboard')}>
          <div className="w-9 h-9 rounded-lg brand-logo-gradient flex items-center justify-center border border-accent/40 transition-transform group-hover:scale-105">
            <span className="text-bg font-bold text-sm tracking-tighter font-mono">GG</span>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-[0.2em] uppercase leading-none">Grave Garden</h1>
            <span className="text-[10px] text-text-muted uppercase tracking-[0.15em]">Infinite Chronicles</span>
          </div>
        </div>
        
        <div className="flex-1 max-w-md mx-8 md:mx-12">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search unearthed stories..." 
              className="w-full bg-bg border border-border rounded-md py-1.5 px-4 text-xs focus:border-accent outline-none pr-12 transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="absolute right-3 top-1.5 text-text-muted text-[10px] font-mono border border-border px-1 rounded uppercase">Search</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] text-text-muted uppercase">Archetype</span>
            <span className="text-xs text-accent font-medium">Eternal Guardian</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-border border border-accent/20 flex items-center justify-center">
            <Skull size={14} className="text-accent/60" />
          </div>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 border-r border-border bg-sidebar p-4 flex flex-col gap-6 shrink-0 h-full">
          <div>
            <h3 className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Navigation</h3>
            <ul className="flex flex-col gap-1">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: <History size={14} /> },
                { id: 'library', label: 'The Library', icon: <Book size={14} /> },
                { id: 'scribe', label: 'Scribe’s Desk', icon: <Feather size={14} /> },
              ].map((item) => (
                <li 
                  key={item.id}
                  onClick={() => setView(item.id as any)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-xs cursor-pointer transition-colors ${
                    view === item.id ? 'bg-accent/10 text-accent font-medium' : 'text-text-muted hover:bg-white/5'
                  }`}
                >
                  <div className={`w-1.5 h-1.5 rounded-full ${view === item.id ? 'bg-accent shadow-[0_0_8px_rgba(124,255,155,0.6)]' : 'border border-text-muted'}`}></div>
                  <span className="flex items-center gap-2">{item.icon} {item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Genres</h3>
            <ul className="flex flex-col gap-1">
              {['Dark Fantasy', 'Gothic Horror', 'Cyberpunk Noir', 'Cosmic Dread'].map((g) => (
                <li key={g} className="flex items-center justify-between px-3 py-2 text-text-muted hover:bg-white/5 rounded-md text-[11px] cursor-pointer group">
                  <span className="group-hover:text-accent transition-colors">{g}</span>
                  <span className="text-[9px] opacity-40">AUTO</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto p-4 bg-accent/5 border border-accent/10 rounded-lg">
            <p className="text-[10px] text-accent font-bold uppercase mb-1">New Seed</p>
            <p className="text-xs font-serif leading-tight italic mb-2">"The whispering abyss beckons..."</p>
            <button 
              onClick={() => setView('scribe')}
              className="w-full py-1.5 bg-accent text-bg text-[10px] font-bold rounded uppercase hover:bg-accent/90 transition-colors"
            >
              Write Now
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col items-center overflow-y-auto p-6 bg-bg overflow-x-hidden">
          <div className="w-full max-w-5xl">
            <AnimatePresence mode="wait">
              {view === 'dashboard' && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex flex-col gap-6"
                >
                  {/* Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Words Generated', value: totalWords.toLocaleString(), sub: 'In the Garden' },
                      { label: 'Stories Unearthed', value: totalStories, sub: 'Saved Chronicles' },
                      { label: 'Guardian Rank', value: 'Level 14', sub: 'Path of shadows' },
                      { label: 'Atmospheres', value: 5, sub: 'Known Genres' },
                    ].map((stat, i) => (
                      <div key={i} className="high-density-panel p-4 flex flex-col gap-1 hover:border-accent/30 transition-colors">
                        <p className="text-[10px] text-text-muted uppercase tracking-tighter">{stat.label}</p>
                        <p className="text-2xl font-mono text-accent">{stat.value}</p>
                        <p className="text-[9px] text-text-muted uppercase tracking-widest">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Recent Library Items */}
                    <div className="lg:col-span-2 high-density-panel flex flex-col min-h-[400px]">
                      <div className="px-4 py-3 border-b border-border flex justify-between items-center bg-card/50">
                        <h2 className="text-xs font-bold uppercase tracking-widest text-text-muted">Recent Unearthed Scripts</h2>
                        <button onClick={() => setView('library')} className="text-[10px] text-accent uppercase font-bold hover:underline">View Library</button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="text-[9px] uppercase tracking-widest text-text-muted bg-bg/50">
                              <th className="px-4 py-2 font-medium">Title</th>
                              <th className="px-4 py-2 font-medium">Genre</th>
                              <th className="px-4 py-2 font-medium">Date</th>
                              <th className="px-4 py-2 font-medium text-right pr-6">Status</th>
                            </tr>
                          </thead>
                          <tbody className="text-xs">
                            {stories.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="px-4 py-12 text-center text-text-muted italic opacity-50">
                                  No recordings found on the shelves.
                                </td>
                              </tr>
                            ) : (
                              stories.slice(0, 8).map((s) => (
                                <tr 
                                  key={s.id} 
                                  onClick={() => { setSelectedStory(s); setView('reader'); }}
                                  className="border-b border-border hover:bg-white/5 cursor-pointer transition-colors group"
                                >
                                  <td className="px-4 py-3 font-serif italic truncate max-w-[200px] group-hover:text-accent">{s.title}</td>
                                  <td className="px-4 py-3 text-text-muted uppercase text-[10px] tracking-wider">{s.genre.replace('-', ' ')}</td>
                                  <td className="px-4 py-3 text-text-muted text-[10px] font-mono">{new Date(s.timestamp).toLocaleDateString()}</td>
                                  <td className="px-4 py-3 text-right pr-6">
                                    <span className="text-[10px] text-accent font-bold border border-accent/20 px-2 py-0.5 rounded-full bg-accent/5">SAVED</span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Quick Start / Activity */}
                    <div className="high-density-panel flex flex-col h-fit">
                      <div className="px-4 py-3 border-b border-border bg-card/50">
                        <h2 className="text-xs font-bold uppercase tracking-widest text-text-muted">Scribe’s Portal</h2>
                      </div>
                      <div className="p-4 space-y-4">
                        <p className="text-[11px] text-text-muted italic leading-relaxed">
                          "The ink of the garden is ever-flowing. Sow a single word, and reap a destiny."
                        </p>
                        <button 
                          onClick={() => setView('scribe')}
                          className="w-full py-3 bg-accent text-bg rounded-lg text-xs font-bold uppercase shadow-[0_0_20px_rgba(124,255,155,0.15)] hover:shadow-accent/30 transition-all active:scale-[0.98]"
                        >
                          Open Scribe Desk
                        </button>
                        
                        <div className="pt-4 border-t border-border flex flex-col gap-3">
                          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Global Echoes</p>
                          <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent font-bold text-[10px]">JD</div>
                            <div className="flex-1">
                              <p className="text-[11px]"><strong>Jules D.</strong> unearthed <em>The Alchemist</em></p>
                              <p className="text-[9px] text-text-muted">14m ago</p>
                            </div>
                          </div>
                          <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-bg border border-border flex items-center justify-center text-text-muted font-bold text-[10px]">MB</div>
                            <div className="flex-1">
                              <p className="text-[11px]"><strong>M. Black</strong> shared a new fable</p>
                              <p className="text-[9px] text-text-muted">1h ago</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {view === 'scribe' && (
                <motion.div
                  key="scribe"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  className="mx-auto max-w-3xl w-full"
                >
                  <div className="high-density-panel p-8 md:p-12 space-y-8 shadow-2xl relative overflow-hidden bg-card/80">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-50"></div>
                    
                    <div className="space-y-2">
                            <h2 className="text-2xl font-serif italic text-accent">The Scribe’s Desk</h2>
                            <p className="text-text-muted text-sm tracking-wide">Enter the whisper to begin the manifestation.</p>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] text-text-muted tracking-widest uppercase font-bold">The Whisper (The Seed)</label>
                        <textarea
                          placeholder="A library that breathes... A city built of silence..."
                          className="w-full bg-bg/80 border border-border rounded-xl p-5 text-white focus:border-accent outline-none min-h-[160px] transition-all resize-none text-base placeholder:opacity-30 leading-relaxed italic"
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          disabled={isGenerating}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <label className="text-[10px] text-text-muted tracking-widest uppercase font-bold">Atmospheric Genre</label>
                          <select
                            className="w-full bg-bg border border-border rounded-xl p-3 text-white focus:border-accent outline-none cursor-pointer transition-all appearance-none"
                            value={genre}
                            onChange={(e) => setGenre(e.target.value)}
                            disabled={isGenerating}
                          >
                            <option value="dark-fantasy">Dark Fantasy</option>
                            <option value="gothic-horror">Gothic Horror</option>
                            <option value="cyberpunk-noir">Cyberpunk Noir</option>
                            <option value="cosmic-dread">Cosmic Dread</option>
                          </select>
                        </div>
                      </div>

                      <button
                        onClick={generateStory}
                        disabled={isGenerating || !prompt.trim()}
                        className="w-full py-5 bg-accent text-bg font-bold rounded-xl flex items-center justify-center gap-4 hover:bg-accent/90 disabled:opacity-30 transition-all text-sm tracking-[0.1em] uppercase group"
                      >
                        {isGenerating ? (
                          <>
                            <Wind className="animate-spin text-bg" size={20} />
                            <span>The Ink is Flowing...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="group-hover:rotate-12 transition-transform" size={20} />
                            <span>Manifest the Chronicle</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {view === 'library' && (
                <motion.div
                  key="library_full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end border-b border-border pb-4">
                    <div>
                      <h2 className="text-2xl font-semibold text-accent">Archived Shelves</h2>
                      <p className="text-text-muted text-sm">Full collection of saved manifestations.</p>
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => { if(confirm('Purge all chronicles?')) setStories([]); }}
                        className="flex items-center gap-2 text-[10px] text-red-400 uppercase tracking-widest hover:text-red-300 font-bold border border-red-900/30 px-3 py-1 rounded bg-red-900/10"
                      >
                        <Trash2 size={12} /> Purge Records
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredStories.map((s) => (
                      <div 
                        key={s.id}
                        onClick={() => { setSelectedStory(s); setView('reader'); }}
                        className="high-density-panel p-5 cursor-pointer group hover:border-accent/50 hover:bg-accent/5 transition-all relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Trash2 size={16} className="text-red-400 hover:text-red-300" onClick={(e) => deleteStory(s.id, e)} />
                        </div>
                        <div className="flex flex-col gap-4">
                          <span className="text-[9px] uppercase tracking-[0.2em] text-accent border border-accent/20 rounded px-2 py-0.5 self-start bg-accent/10">
                            {s.genre.replace('-', ' ')}
                          </span>
                          <h3 className="text-lg font-serif italic text-white group-hover:text-accent line-clamp-2 leading-tight">{s.title}</h3>
                          <div className="flex justify-between items-center pt-3 border-t border-border mt-auto">
                            <span className="text-[9px] font-mono text-text-muted">{new Date(s.timestamp).toLocaleDateString()}</span>
                            <span className="text-[10px] text-accent flex items-center gap-1 font-bold">READ <BookOpen size={12} /></span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {view === 'reader' && selectedStory && (
                <motion.div
                  key="reader_full"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="max-w-3xl mx-auto"
                >
                  <div className="high-density-panel px-8 py-10 md:px-16 md:py-24 bg-card/90 shadow-2xl">
                    <div className="flex justify-between mb-12">
                      <button 
                        onClick={() => setView('library')}
                        className="flex items-center gap-2 text-[10px] text-text-muted uppercase tracking-widest hover:text-accent font-bold"
                      >
                        <ArrowLeft size={14} /> Back to Archive
                      </button>
                      <button 
                        onClick={() => {
                          const blob = new Blob([selectedStory.content], { type: 'text/markdown' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${selectedStory.title.toLowerCase().replace(/ /g, '_')}.md`;
                          a.click();
                        }}
                        className="p-2 border border-border rounded-lg text-text-muted hover:text-accent hover:border-accent transition-colors"
                        title="Preserve for eternity"
                      >
                        <Download size={18} />
                      </button>
                    </div>

                    <article className="markdown-body prose prose-invert mx-auto">
                      <Markdown>{selectedStory.content}</Markdown>
                    </article>

                    <div className="mt-24 pt-12 border-t border-accent/20 flex flex-col items-center text-center gap-6">
                      <div className="w-12 h-12 rounded-full border-2 border-accent/20 flex items-center justify-center animate-pulse">
                        <Ghost className="text-accent/40" />
                      </div>
                      <p className="text-[10px] text-accent/60 uppercase tracking-[0.4em] font-medium italic">Thy chronicle hath paused.</p>
                      <button 
                        onClick={() => setView('scribe')}
                        className="px-10 py-3 bg-accent text-bg text-[11px] font-bold uppercase rounded-lg shadow-lg hover:bg-accent/90 transition-all font-mono"
                      >
                         Plant Another Seed
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-bg border-t border-border px-6 flex items-center justify-between text-[10px] text-text-muted font-mono shrink-0">
        <div className="flex gap-6 items-center">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"></div>
            <span>GARDEN CORE SYNCED</span>
          </div>
          <span>VERSION: 4.1.0-ULTRA</span>
        </div>
        <div className="flex gap-6 items-center">
          <span className="text-accent/60">COLLECTION: {stories.length} MANIFESTATIONS</span>
          <span className="text-accent">STATUS: SYSTEM OPTIMAL</span>
        </div>
      </footer>
    </div>
  );
}
