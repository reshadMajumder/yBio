'use client';

import { useMemo, useState } from 'react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DesignBlock, DesignBlockContent, GeneratedDesign } from '@/lib/design';
import { DEFAULT_PROMPT, getBlockPreviewLabel } from '@/lib/design';
import { CheckCircle2, Loader2, Palette, Sparkles, WandSparkles, Zap } from 'lucide-react';

type AssistantProfile = {
  username: string;
  title?: string;
  bio?: string;
  avatar_url?: string | null;
  theme?: 'light' | 'dark';
};

type AssistantBlock = {
  id: number;
  block_type: string;
  content: DesignBlockContent;
  order: number;
};

function getStyles(block: DesignBlock | AssistantBlock): NonNullable<DesignBlockContent['styles']> {
  return block.content.styles ?? {};
}

type DesignAssistantProps = {
  profile: AssistantProfile;
  blocks: AssistantBlock[];
  onApplied: () => Promise<void> | void;
};

export default function DesignAssistant({ profile, blocks, onApplied }: DesignAssistantProps) {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [generatedDesign, setGeneratedDesign] = useState<GeneratedDesign | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const promptExamples = useMemo(() => [
    'Make it editorial, high contrast, and minimal with a luxury feel.',
    'Turn this into a vibrant creator page with neon accents and energetic spacing.',
    'Create a calm, personal portfolio look with soft shadows and warm neutrals.',
  ], []);

  const generateDesign = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post('/dashboard/design/generate/', { prompt });
      setGeneratedDesign(response.data);
      setMessage('Preview generated. Review it and apply when ready.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to generate a design right now.');
    } finally {
      setLoading(false);
    }
  };

  const applyDesign = async () => {
    if (!generatedDesign) return;

    setApplying(true);
    setError('');
    setMessage('');

    try {
      await api.post('/dashboard/design/apply/', generatedDesign);
      setMessage('Design applied successfully. Refreshing your dashboard...');
      await onApplied();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Unable to apply this design right now.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm overflow-hidden relative">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.08),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(168,85,247,0.06),transparent_25%)]" />
        <div className="relative">
          <div className="flex items-center gap-3 mb-4 text-indigo-600">
            <Sparkles size={18} />
            <span className="text-xs font-black uppercase tracking-[0.3em]">Gemini Design Studio</span>
          </div>
          <h3 className="text-2xl font-black tracking-tight mb-2">Generate a unique bio design from a prompt</h3>
          <p className="text-zinc-500 max-w-2xl">
            Gemini will use your existing bio data as context and create a fresh visual direction, theme, and block layout.
          </p>

          <div className="mt-6 space-y-4">
            <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Design prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={6}
              className="w-full px-5 py-4 bg-zinc-50 border border-zinc-200 rounded-3xl outline-none transition-all text-sm leading-6 focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              placeholder="Describe the style, mood, and audience you want..."
            />
            <div className="flex flex-wrap gap-2">
              {promptExamples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setPrompt(example)}
                  className="px-3 py-2 rounded-full border border-zinc-200 text-xs font-medium text-zinc-500 hover:border-indigo-200 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                >
                  {example}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={generateDesign}
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-zinc-950 text-white font-bold hover:bg-zinc-800 transition-all disabled:opacity-60"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <WandSparkles size={18} />}
                {loading ? 'Generating...' : 'Generate Design'}
              </button>

              <button
                type="button"
                onClick={applyDesign}
                disabled={!generatedDesign || applying}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition-all disabled:opacity-60"
              >
                {applying ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                {applying ? 'Applying...' : 'Apply to Bio'}
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-5 p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm flex items-center gap-2">
              <CheckCircle2 size={16} />
              {message}
            </div>
          )}
        </div>
      </div>

      {generatedDesign && (
        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6">
          <div className={cn(
            "rounded-[32px] p-8 border shadow-sm overflow-hidden relative",
            generatedDesign.profile.theme === 'dark'
              ? 'bg-zinc-950 border-zinc-800 text-white'
              : 'bg-[#F3F4F6] border-zinc-200 text-zinc-900'
          )}>
            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 blur-3xl rounded-full pointer-events-none" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-4 text-indigo-500">
                <Palette size={18} />
                <span className="text-xs font-black uppercase tracking-[0.3em]">Preview</span>
              </div>
              <h4 className="text-2xl font-black tracking-tight mb-2">{generatedDesign.profile.title || profile.username}</h4>
              {generatedDesign.summary && <p className="text-sm opacity-70 max-w-xl">{generatedDesign.summary}</p>}

              <div className="mt-8 flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-800 border-4 border-white/40 flex items-center justify-center">
                  {generatedDesign.profile.avatar_url ? (
                    <img src={generatedDesign.profile.avatar_url} alt={generatedDesign.profile.title || profile.username} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-black uppercase text-white/70">{profile.username.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold">{generatedDesign.profile.theme === 'dark' ? 'Deep contrast' : 'Soft light'} theme</p>
                  <p className="text-xs opacity-60">Applied to the live bio page</p>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                {generatedDesign.blocks.map((block) => (
                  <div
                    key={`${block.block_type}-${block.order}`}
                    className={cn(
                      'w-full p-4 border text-xs font-black uppercase tracking-[0.2em] shadow-sm',
                      !getStyles(block).backgroundColor && (generatedDesign.profile.theme === 'dark'
                        ? 'bg-zinc-900 border-zinc-800'
                        : 'bg-white border-zinc-200')
                    )}
                    style={{
                      backgroundColor: getStyles(block).backgroundColor || undefined,
                      color: getStyles(block).textColor || undefined,
                      borderRadius: getStyles(block).borderRadius || '24px',
                      textAlign: getStyles(block).textAlign || 'center',
                    }}
                  >
                    {getBlockPreviewLabel(block)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm space-y-6">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 mb-2">
                <Zap size={16} />
                <span className="text-xs font-black uppercase tracking-[0.3em]">Generated plan</span>
              </div>
              <h4 className="text-xl font-black tracking-tight">What Gemini produced</h4>
            </div>

            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Theme</p>
                <p className="font-semibold capitalize">{generatedDesign.profile.theme}</p>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Blocks</p>
                <p className="font-semibold">{generatedDesign.blocks.length} custom blocks</p>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Current bio context</p>
                <p className="font-medium text-zinc-600 leading-relaxed">{profile.bio || 'No bio set yet.'}</p>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Blocks replaced</p>
                <p className="font-semibold">{blocks.length} existing blocks will be replaced when you apply this design.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}