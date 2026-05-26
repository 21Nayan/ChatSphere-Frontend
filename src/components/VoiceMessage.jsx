import { useState, useRef, useEffect } from 'react';

export default function VoiceMessage({ fileUrl, isSender }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    const current = audioRef.current.currentTime;
    const duration = audioRef.current.duration;
    setProgress((current / duration) * 100);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
  };

  return (
    <div className={`flex items-center gap-3 p-3 rounded-2xl min-w-[240px] ${
      isSender ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800'
    }`}>
      {/* Play/Pause Button */}
      <button 
        onClick={togglePlay}
        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
          isSender ? 'bg-white/20 hover:bg-white/30' : 'bg-blue-600/10 hover:bg-blue-600/20'
        }`}
      >
        {isPlaying ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="ml-1"><path d="M8 5v14l11-7z"/></svg>
        )}
      </button>

      {/* Waveform / Progress Bar */}
      <div className="flex-1">
        <div className="h-1.5 w-full bg-black/10 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-100 ${isSender ? 'bg-white' : 'bg-blue-600'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1 text-[10px] font-bold opacity-70">
          <span>Voice Note</span>
          <span>{audioRef.current?.duration ? Math.floor(audioRef.current.duration) + 's' : '--'}</span>
        </div>
      </div>

      <audio 
        ref={audioRef} 
        src={fileUrl} 
        onTimeUpdate={handleTimeUpdate} 
        onEnded={handleEnded}
        preload="metadata"
      />
    </div>
  );
}