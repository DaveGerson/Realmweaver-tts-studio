import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  Share2,
  Volume2,
  VolumeX,
  Clock,
  Sparkles,
  Layers,
  FileDown,
} from 'lucide-react';
import { takeBasename } from '../takeExport.ts';
import type { AudioTake } from '../types/index.ts';

interface AudioStudioPlayerProps {
  currentTake: AudioTake | null;
  takes: AudioTake[];
  onSelectTake: (take: AudioTake) => void;
  onOpenObsidianExport: () => void;
}

export const AudioStudioPlayer: React.FC<AudioStudioPlayerProps> = ({
  currentTake,
  takes,
  onSelectTake,
  onOpenObsidianExport,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize or update audio when currentTake changes
  useEffect(() => {
    if (!currentTake) return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = currentTake.wavUrl;
      audioRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [currentTake?.id]);

  // Audio event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || currentTake?.durationSec || 0);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentTake]);

  // Handle Play/Pause
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch((err) => console.error(err));
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().then(() => setIsPlaying(true));
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseFloat(e.target.value);
    setCurrentTime(targetTime);
    if (audioRef.current) {
      audioRef.current.currentTime = targetTime;
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
  };

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (audioRef.current) {
      audioRef.current.volume = nextMute ? 0 : volume || 1;
    }
  };

  // Waveform visualization canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const numBars = 48;
      const barWidth = width / numBars - 2;
      const progress = duration > 0 ? currentTime / duration : 0;

      for (let i = 0; i < numBars; i++) {
        const barX = i * (barWidth + 2);
        // compute dynamic height with subtle sine animation when playing
        let barHeight = 8;
        if (isPlaying) {
          const wave = Math.sin((i / 4) + phase) * 0.5 + 0.5;
          const noise = Math.sin((i * 1.5) - phase * 2) * 0.3;
          barHeight = Math.max(6, (wave + noise) * (height * 0.75));
        } else {
          // static waveform pattern
          barHeight = 10 + Math.abs(Math.sin(i * 0.35)) * (height * 0.5);
        }

        const barY = (height - barHeight) / 2;
        const isPast = i / numBars <= progress;

        // Gradient for played vs unplayed bars
        if (isPast) {
          ctx.fillStyle = '#f59e0b'; // amber-500
        } else {
          ctx.fillStyle = '#334155'; // slate-700
        }

        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth, barHeight, 2);
        ctx.fill();
      }

      if (isPlaying) {
        phase += 0.15;
      }
      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, currentTime, duration]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleDownloadWav = () => {
    if (!currentTake) return;
    const a = document.createElement('a');
    a.href = currentTake.wavUrl;
    a.download = `${takeBasename(currentTake)}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (!currentTake && takes.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#121520] border border-amber-900/40 rounded-xl p-5 shadow-xl">
      <audio ref={audioRef} />

      {/* Top Header of Soundboard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold border border-amber-500/30">
              <Volume2 className="w-3.5 h-3.5" />
            </div>
            <h2 className="font-cinzel text-base font-bold text-amber-200">
              Audio Studio & Take Reel
            </h2>
            {currentTake && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/60 text-amber-300">
                Take #{currentTake.takeNumber}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Broadcast-grade 24kHz WAV generated by Gemini 3.8 Flash TTS with dramatic vocal inflection.
          </p>
        </div>

        {/* Action Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenObsidianExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-purple-300 bg-purple-950/40 hover:bg-purple-900/50 border border-purple-700/50 rounded-lg transition-colors cursor-pointer"
            title="Export formatted Markdown note for Obsidian.md"
          >
            <FileDown className="w-3.5 h-3.5 text-purple-400" />
            <span>Export to Obsidian</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWav}
            disabled={!currentTake}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-200 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-600/50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            title="Download uncompressed 24kHz .WAV file"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Download .WAV</span>
          </button>
        </div>
      </div>

      {/* Waveform Canvas */}
      <div className="bg-[#0b0d14] border border-slate-800 rounded-lg p-3 mb-4 flex flex-col items-center">
        <canvas
          ref={canvasRef}
          width={600}
          height={60}
          className="w-full h-16 cursor-pointer"
          onClick={togglePlay}
        />

        {/* Scrubber slider */}
        <div className="w-full flex items-center gap-3 mt-2 text-xs font-mono text-slate-400">
          <span>{formatTime(currentTime)}</span>
          <input
            aria-label="Playback position"
            type="range"
            min={0}
            max={duration || 1}
            step={0.05}
            value={currentTime}
            onChange={handleSeek}
            className="min-w-0 flex-1 accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Main Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        {/* Play / Pause / Restart */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRestart}
            className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Replay from start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-950 transition-transform active:scale-95 cursor-pointer font-bold"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>

          {currentTake && (
            <div className="ml-2 hidden sm:block">
              <span className="text-xs font-semibold text-slate-200 block">
                {currentTake.speakerName}
              </span>
              <span className="text-[11px] text-amber-400/90 font-mono">
                Voice: {currentTake.voiceName}
              </span>
            </div>
          )}
        </div>

        {/* Speed & Volume Controls */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Playback Rate Toggles */}
          <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-xs">
            {[0.8, 1.0, 1.25, 1.5].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => handleRateChange(rate)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                  playbackRate === rate
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Volume control */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              onClick={toggleMute}
              className="text-slate-400 hover:text-slate-200 p-1 rounded"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              aria-label="Volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 accent-amber-500 cursor-pointer h-1 bg-slate-800 rounded"
            />
          </div>
        </div>
      </div>

      {/* Takes Reel Section (Compare Takes) */}
      {takes.length > 1 && (
        <div className="mt-5 pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>Voice Take Reel (Compare Variations):</span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              {takes.length} takes recorded
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {takes.map((take) => {
              const isSelected = currentTake?.id === take.id;
              return (
                <button
                  key={take.id}
                  type="button"
                  onClick={() => onSelectTake(take)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-950/40 border-amber-500 text-amber-200 shadow-sm'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-bold font-mono">Take #{take.takeNumber}</span>
                  <span className="text-[11px] text-slate-400">({take.speakerName} - {take.voiceName})</span>
                  <span className="text-[10px] text-slate-400 font-mono">{take.timestamp}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
