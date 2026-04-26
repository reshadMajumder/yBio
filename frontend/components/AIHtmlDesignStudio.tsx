'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Bot, CheckCircle2, Code2, Loader2, RefreshCcw, WandSparkles } from 'lucide-react';

type DesignRecord = {
  id: number;
  prompt: string;
  summary: string;
  html: string;
  css: string;
  is_active: boolean;
  created_at: string;
};

type AIHtmlDesignStudioProps = {
  renderMode: string;
  onModeChange: () => Promise<void> | void;
};

export default function AIHtmlDesignStudio({ renderMode, onModeChange }: AIHtmlDesignStudioProps) {
  const [prompt, setPrompt] = useState('Design a cinematic, premium bio page with strong typography and a clear CTA.');
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [latestDesign, setLatestDesign] = useState<DesignRecord | null>(null);
  const [designs, setDesigns] = useState<DesignRecord[]>([]);

  const loadDesigns = async () => {
    try {
      const res = await api.get('/dashboard/design-html/');
      setDesigns(res.data || []);
    } catch (err) {
      // no-op for list failures
    }
  };

  useEffect(() => {
    loadDesigns();
  }, []);

  const generateHtmlDesign = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await api.post('/dashboard/design-html/generate/', { prompt });
      setLatestDesign(res.data);
      setMessage('AI HTML design generated. Preview it and apply when ready.');
      await loadDesigns();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not generate AI HTML design.');
    } finally {
      setLoading(false);
    }
  };

  const applyDesign = async (designId: number) => {
    setSwitching(true);
    setError('');
    setMessage('');

    try {
      await api.post('/dashboard/design-html/apply/', { design_id: designId });
      setMessage('AI HTML design is now live on your public profile.');
      await loadDesigns();
      await onModeChange();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not apply AI HTML design.');
    } finally {
      setSwitching(false);
    }
  };

  const useTraditional = async () => {
    setSwitching(true);
    setError('');
    setMessage('');

    try {
      await api.post('/dashboard/design-html/use-traditional/');
      setMessage('Switched back to traditional block layout.');
      await onModeChange();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not switch to traditional mode.');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm">
        <div className="flex items-center gap-2 text-indigo-600 mb-3">
          <Bot size={16} />
          <span className="text-xs font-black uppercase tracking-[0.3em]">AI HTML Studio</span>
        </div>
        <h3 className="text-2xl font-black tracking-tight mb-2">Generate a unique page as HTML + CSS</h3>
        <p className="text-zinc-500 mb-6">Use AI for fully custom layouts while keeping traditional mode available anytime.</p>

        <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1 mb-2">Design prompt</label>
        <textarea
          rows={6}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl border border-zinc-200 bg-zinc-50 outline-none focus:ring-2 focus:ring-indigo-600"
          placeholder="Describe the exact style and feel for the page..."
        />

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={generateHtmlDesign}
            disabled={loading || !prompt.trim()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-zinc-950 text-white font-bold hover:bg-zinc-800 transition-all disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <WandSparkles size={16} />}
            {loading ? 'Generating...' : 'Generate HTML Design'}
          </button>

          <button
            type="button"
            onClick={useTraditional}
            disabled={switching || renderMode === 'traditional'}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-zinc-200 text-zinc-700 font-bold hover:border-zinc-300 hover:bg-zinc-50 transition-all disabled:opacity-60"
          >
            {switching ? <Loader2 size={16} className="animate-spin" /> : <RefreshCcw size={16} />}
            Use Traditional Layout
          </button>
        </div>

        {error && <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">{error}</div>}
        {message && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm flex items-center gap-2">
            <CheckCircle2 size={14} /> {message}
          </div>
        )}
      </div>

      {latestDesign && (
        <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-indigo-600">
            <Code2 size={16} />
            <span className="text-xs font-black uppercase tracking-[0.3em]">Preview</span>
          </div>
          <p className="text-sm text-zinc-500">{latestDesign.summary || 'Generated AI HTML layout preview.'}</p>
          <iframe
            title="AI HTML Preview"
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            srcDoc={`<!doctype html><html><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1'/><style>html,body{margin:0;padding:0}body{font-family:Segoe UI,sans-serif}${latestDesign.css || ''}</style></head><body>${latestDesign.html}</body></html>`}
            className="w-full h-[580px] border border-zinc-200 rounded-2xl"
          />
          <button
            type="button"
            onClick={() => applyDesign(latestDesign.id)}
            disabled={switching}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition-all disabled:opacity-60"
          >
            {switching ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            Apply This AI Page
          </button>
        </div>
      )}

      <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm">
        <h4 className="text-lg font-black tracking-tight mb-4">Saved AI page versions</h4>
        <div className="space-y-3">
          {designs.length === 0 && <p className="text-sm text-zinc-500">No AI HTML designs yet.</p>}
          {designs.map((design) => (
            <div key={design.id} className="p-4 rounded-2xl border border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{design.summary || `Design #${design.id}`}</p>
                <p className="text-xs text-zinc-500 truncate">{design.prompt}</p>
              </div>
              <button
                type="button"
                onClick={() => applyDesign(design.id)}
                disabled={switching || design.is_active}
                className="px-3 py-2 text-xs rounded-xl border border-zinc-300 bg-white font-bold hover:bg-zinc-100 disabled:opacity-60"
              >
                {design.is_active ? 'Live' : 'Use'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
