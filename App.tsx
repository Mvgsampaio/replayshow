
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { CameraState, ReplayClip, AppSettings, ConnectionMethod } from './types';
import CameraFeed from './components/CameraFeed';
import ReplayCard from './components/ReplayCard';
import Stopwatch from './components/Stopwatch';
import TeamGenerator from './components/TeamGenerator';
import { TrophyIcon, GridIcon, PlusIcon, CogIcon, HomeIcon, ReplayIcon } from './components/Icons';

type Tab = 'live' | 'highlights';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('live');
  const [cameras, setCameras] = useState<CameraState[]>([
    { id: 'cam-1', name: 'Câmera Principal', isConnected: false, stream: null, isBuffering: false }
  ]);
  const [replays, setReplays] = useState<ReplayClip[]>([]);
  const [selectedClip, setSelectedClip] = useState<ReplayClip | null>(null);
  const [captureSignal, setCaptureSignal] = useState<{ tick: number, target: string }>({ tick: 0, target: 'all' });
  const [showTeamGenerator, setShowTeamGenerator] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('replayshow-settings-v3');
    return saved ? JSON.parse(saved) : {
      autoDownload: false,
      bufferSeconds: 60
    };
  });

  const [time, setTime] = useState(0);
  const [isStopwatchActive, setIsStopwatchActive] = useState(false);
  const stopwatchIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('replayshow-settings-v3', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (isStopwatchActive) {
      stopwatchIntervalRef.current = window.setInterval(() => {
        setTime((prev) => prev + 10);
      }, 10);
    } else if (stopwatchIntervalRef.current) {
      clearInterval(stopwatchIntervalRef.current);
    }
    return () => { if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current); };
  }, [isStopwatchActive]);

  const handleReplayCaptured = useCallback((clipData: Partial<ReplayClip> & { blob: Blob }) => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    
    const count = String(replays.length + 1).padStart(2, '0');
    const fileName = `LANCE_${day}_${month}_${year}_${count}.mp4`;
    
    const finalClip: ReplayClip = {
      ...clipData as ReplayClip,
      fileName: fileName
    };

    setReplays(prev => [finalClip, ...prev]);
    setToast(`LANCE ${count} CAPTURADO!`);
    setTimeout(() => setToast(null), 3000);

    if (settings.autoDownload && clipData.url) {
        const a = document.createElement('a');
        a.href = clipData.url;
        a.download = fileName;
        a.click();
    }
  }, [settings.autoDownload, replays.length]);

  const triggerCapture = () => {
    const connectedCount = cameras.filter(c => c.isConnected).length;
    if (connectedCount === 0) {
        setToast("CONECTE UMA CÂMERA!");
        setTimeout(() => setToast(null), 2000);
        return;
    }
    setCaptureSignal(prev => ({ tick: prev.tick + 1, target: 'all' }));
  };

  const handleConnect = useCallback((id: string, stream: MediaStream | string, method: ConnectionMethod) => {
    setCameras(prev => prev.map(cam => cam.id === id ? { ...cam, isConnected: true, stream, method } : cam));
  }, []);

  const handleDisconnect = useCallback((id: string) => {
    setCameras(prev => prev.map(c => c.id === id ? { ...c, isConnected: false, stream: null } : c));
  }, []);

  const addCamera = () => {
    if (cameras.length >= 4) {
      alert("Máximo de 4 câmeras atingido.");
      return;
    }
    const newId = `cam-${crypto.randomUUID()}`;
    setCameras(prev => [...prev, {
      id: newId,
      name: `Câmera ${prev.length + 1}`,
      isConnected: false,
      stream: null,
      isBuffering: false
    }]);
  };

  const removeCamera = (id: string) => {
    if (cameras.length <= 1) return;
    setCameras(prev => prev.filter(c => c.id !== id));
  };

  const returnToHome = () => {
    setActiveTab('live');
    setShowSettings(false);
    setShowTeamGenerator(false);
    setSelectedClip(null);
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const deleteSelected = () => {
    if (window.confirm(`Deseja excluir ${selectedIds.size} lance(s)?`)) {
      setReplays(prev => prev.filter(r => !selectedIds.has(r.id)));
      setSelectedIds(new Set());
      setIsSelectionMode(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black text-white selection:bg-green-500 overflow-hidden safe-bottom">
      
      <header className="px-4 py-3 sm:px-6 sm:py-5 flex items-center justify-between bg-zinc-950/90 backdrop-blur-xl border-b border-white/5 shrink-0 z-[100] safe-top">
        <div className="flex items-center gap-3 sm:gap-4">
          <button onClick={returnToHome} className="w-10 h-10 sm:w-12 sm:h-12 bg-green-600 rounded-xl flex items-center justify-center shadow-lg active:scale-90 transition-transform shrink-0">
            <HomeIcon className="text-black w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-sm sm:text-xl font-black tracking-tighter uppercase italic leading-none">REPLAY<span className="text-green-500">SHOW</span></h1>
            <p className="text-[7px] sm:text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-0.5">Vila Capri Studio</p>
          </div>
        </div>

        <nav className="flex bg-zinc-900 p-1 rounded-xl">
          <button onClick={() => setActiveTab('live')} className={`px-4 py-2 sm:px-6 sm:py-3 rounded-lg text-[10px] sm:text-[11px] font-black uppercase transition-all ${activeTab === 'live' ? 'bg-green-600 text-black shadow-lg shadow-green-600/20' : 'text-zinc-500 hover:text-white'}`}>LIVE</button>
          <button onClick={() => setActiveTab('highlights')} className={`px-4 py-2 sm:px-6 sm:py-3 rounded-lg text-[10px] sm:text-[11px] font-black uppercase transition-all ${activeTab === 'highlights' ? 'bg-green-600 text-black shadow-lg shadow-green-600/20' : 'text-zinc-500 hover:text-white'}`}>GALERIA</button>
        </nav>

        <button onClick={() => setShowSettings(true)} className="p-2.5 sm:p-3.5 bg-zinc-900 hover:bg-zinc-800 rounded-xl transition-colors text-zinc-400 shrink-0">
          <CogIcon className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col min-h-0 bg-[#050505]">
        {activeTab === 'live' ? (
          <div className="flex flex-col h-full w-full max-w-7xl mx-auto overflow-hidden">
            
            <div className="flex-1 min-h-0 p-4 sm:p-8 flex flex-col gap-4">
              <div className="flex items-center justify-between px-1 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
                  <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500">Sinal em Tempo Real</p>
                </div>
                <button 
                  onClick={addCamera}
                  className="flex items-center gap-2 bg-green-600/10 hover:bg-green-600 text-green-500 hover:text-black px-4 py-2 rounded-xl border border-green-500/20 transition-all active:scale-95"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span className="text-[10px] font-black uppercase">Adicionar</span>
                </button>
              </div>

              <div className={`grid gap-4 flex-1 min-h-0 ${cameras.length === 1 ? 'grid-cols-1 max-w-4xl mx-auto w-full' : cameras.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2'}`}>
                {cameras.map((cam) => (
                  <div key={cam.id} className="relative w-full h-full rounded-3xl sm:rounded-[3rem] overflow-hidden shadow-2xl border border-white/5 bg-zinc-950 group">
                    <CameraFeed 
                        camera={cam}
                        onConnect={handleConnect}
                        onDisconnect={handleDisconnect}
                        onRemove={removeCamera}
                        onReplayCaptured={handleReplayCaptured}
                        captureSignal={captureSignal}
                        canRemove={cameras.length > 1}
                    />
                    <div className="absolute top-5 left-5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-lg border border-white/10 text-[8px] sm:text-[10px] font-black uppercase tracking-widest z-10 flex items-center gap-2 pointer-events-none group-hover:bg-green-600 group-hover:text-black transition-colors">
                      <span className={cam.isConnected ? "" : "opacity-50"}>{cam.name}</span>
                      {cam.isConnected && <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="shrink-0 p-6 sm:p-10 bg-zinc-950/80 backdrop-blur-2xl border-t border-white/5 flex flex-col items-center gap-4">
                <div className="w-full max-w-2xl flex flex-col gap-4">
                    <Stopwatch 
                      time={time} setTime={setTime} 
                      isActive={isStopwatchActive} setIsActive={setIsStopwatchActive} 
                    />
                    
                    <div className="flex gap-3 w-full h-24 sm:h-32">
                      <button 
                          onClick={triggerCapture}
                          className="flex-1 bg-green-600 hover:bg-green-500 active:scale-[0.98] transition-all text-black rounded-2xl sm:rounded-[2.5rem] shadow-[0_8px_30px_rgba(34,197,94,0.3)] flex flex-col items-center justify-center gap-1 group overflow-hidden"
                      >
                          <ReplayIcon className="w-7 h-7 sm:w-9 sm:h-9 group-hover:rotate-180 transition-transform duration-500" />
                          <div className="text-center">
                            <span className="text-[11px] sm:text-xl tracking-tighter uppercase font-black italic block leading-none">CAPTURAR</span>
                            <span className="text-[7px] sm:text-[10px] font-bold opacity-60 uppercase tracking-widest">REPLAY {settings.bufferSeconds}S</span>
                          </div>
                      </button>

                      <button 
                        onClick={() => setShowTeamGenerator(true)}
                        className="flex-1 bg-zinc-900 hover:bg-zinc-800 active:scale-[0.98] text-white rounded-2xl sm:rounded-[2.5rem] border border-white/5 flex flex-col items-center justify-center gap-1 group transition-all"
                      >
                        <TrophyIcon className="w-7 h-7 sm:w-9 sm:h-9 text-green-500 group-hover:scale-110 transition-transform" />
                        <div className="text-center">
                          <span className="text-[11px] sm:text-xl tracking-tighter uppercase font-black italic block leading-none">SORTEAR</span>
                          <span className="text-[7px] sm:text-[10px] font-bold opacity-40 uppercase tracking-widest">TIMES AGORA</span>
                        </div>
                      </button>
                    </div>
                </div>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-12 w-full max-w-7xl mx-auto flex-1">
             <div className="flex items-center justify-between mb-8 sm:mb-14 gap-4">
                <h2 className="text-xl sm:text-4xl font-black italic uppercase tracking-tighter">LANCES <span className="text-green-500">GRAVADOS</span></h2>
                <div className="flex gap-2">
                  {!isSelectionMode ? (
                    <button 
                      onClick={() => setIsSelectionMode(true)} 
                      disabled={replays.length === 0}
                      className="bg-zinc-900 text-white px-5 py-3 sm:px-8 sm:py-4 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-widest hover:bg-white hover:text-black transition-all disabled:opacity-20 shadow-xl"
                    >
                       EDITAR
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => { setIsSelectionMode(false); setSelectedIds(new Set()); }} 
                        className="px-4 py-3 bg-zinc-800 rounded-xl text-[10px] font-black uppercase"
                      >
                        SAIR
                      </button>
                      <button 
                        onClick={deleteSelected}
                        disabled={selectedIds.size === 0}
                        className="px-4 py-3 bg-red-900 text-white rounded-xl text-[10px] font-black uppercase disabled:opacity-20 shadow-lg shadow-red-900/20"
                      >
                        APAGAR ({selectedIds.size})
                      </button>
                    </div>
                  )}
                </div>
             </div>
             
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 pb-32">
                {replays.map(replay => (
                  <ReplayCard 
                    key={replay.id} 
                    clip={replay} 
                    onView={setSelectedClip}
                    isSelectionMode={isSelectionMode}
                    isSelected={selectedIds.has(replay.id)}
                    onToggleSelect={() => toggleSelection(replay.id)}
                  />
                ))}
                {replays.length === 0 && (
                  <div className="col-span-full py-24 sm:py-40 text-center opacity-30 flex flex-col items-center gap-6 border-4 border-dashed border-zinc-900 rounded-[3rem]">
                    <GridIcon className="w-14 h-14 sm:w-20 sm:h-20" />
                    <p className="text-[12px] sm:text-[16px] font-black uppercase tracking-[0.4em]">Nenhum Lance Salvo</p>
                  </div>
                )}
             </div>
          </div>
        )}
      </main>

      {showSettings && (
        <div className="fixed inset-0 z-[600] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6" onClick={() => setShowSettings(false)}>
          <div className="bg-zinc-900 w-full max-w-sm rounded-[2.5rem] border border-white/10 shadow-3xl overflow-hidden animate-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
            <div className="p-8 sm:p-12">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-xl sm:text-2xl font-black uppercase italic flex items-center gap-3">
                  <CogIcon className="w-6 h-6 text-green-500" /> OPÇÕES
                </h2>
                <button onClick={() => setShowSettings(false)} className="w-12 h-12 bg-zinc-800 rounded-full flex items-center justify-center text-zinc-500">
                   <PlusIcon className="w-7 h-7 rotate-45" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="space-y-4">
                  <p className="text-[11px] sm:text-[13px] font-black text-zinc-500 uppercase tracking-widest">FLUXO DE TRABALHO</p>
                  <button 
                    onClick={() => setSettings({...settings, autoDownload: !settings.autoDownload})}
                    className={`w-full p-5 rounded-2xl border transition-all flex items-center justify-between ${settings.autoDownload ? 'bg-green-600 border-green-500 text-black' : 'bg-zinc-800 border-white/5 text-zinc-400'}`}
                  >
                    <span className="text-[11px] sm:text-[13px] font-black uppercase italic tracking-tight">Baixar Automaticamente</span>
                    <div className={`w-4 h-4 rounded-full border-2 ${settings.autoDownload ? 'bg-black border-black' : 'border-zinc-700'}`} />
                  </button>
                </div>

                <div className="space-y-4">
                  <p className="text-[11px] sm:text-[13px] font-black text-zinc-500 uppercase tracking-widest">TEMPO DO REPLAY</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[30, 60].map(sec => (
                      <button 
                        key={sec}
                        onClick={() => setSettings({...settings, bufferSeconds: sec})}
                        className={`p-4 rounded-xl border font-black text-xs sm:text-sm transition-all ${settings.bufferSeconds === sec ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-500 border-transparent'}`}
                      >
                        {sec} SEGUNDOS
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={() => setShowSettings(false)} 
                  className="w-full bg-green-600 py-6 rounded-2xl text-[12px] sm:text-[14px] font-black uppercase tracking-[0.3em] text-black shadow-xl active:scale-95 transition-transform"
                >
                   CONFIRMAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-[1000] bg-white text-black px-8 py-5 rounded-2xl font-black text-[12px] sm:text-[15px] uppercase shadow-2xl animate-in slide-in-from-top-10 duration-300 flex items-center gap-4 border-b-8 border-green-600">
           <div className="w-4 h-4 rounded-full bg-green-600 animate-ping shrink-0" />
           {toast}
        </div>
      )}

      {showTeamGenerator && <TeamGenerator onClose={returnToHome} />}
      
      {selectedClip && (
        <div className="fixed inset-0 z-[700] bg-black/98 backdrop-blur-xl flex items-center justify-center p-4" onClick={() => setSelectedClip(null)}>
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden border border-white/10 shadow-3xl" onClick={e => e.stopPropagation()}>
             <video src={selectedClip.url} controls autoPlay className="w-full h-full" />
             <button onClick={() => setSelectedClip(null)} className="absolute top-6 right-6 w-14 h-14 bg-white/10 hover:bg-white text-white hover:text-black rounded-full flex items-center justify-center backdrop-blur-xl transition-all z-[800]">
                <PlusIcon className="w-8 h-8 rotate-45" />
             </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
