'use client';

import { motion } from 'framer-motion';
import { 
  ExternalLink, Share2, MoreHorizontal, Copy, Check, Globe, 
  Mail, Send, Music
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function BioClient({ profile }: { profile: any }) {
  const [copied, setCopied] = useState(false);
  const { username, title, bio, avatar_url, theme, blocks, render_mode, ai_html, ai_css } = profile;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 260, damping: 20 }
    }
  };

  if (render_mode === 'ai_html' && ai_html) {
    const srcDoc = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    html, body { margin: 0; padding: 0; min-height: 100%; }
    body { font-family: 'Segoe UI', sans-serif; }
    ${ai_css || ''}
  </style>
</head>
<body>${ai_html}</body>
</html>`;

    return (
      <div className="min-h-screen bg-zinc-50">
        <iframe
          title={`${username} AI Bio`}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          srcDoc={srcDoc}
          className="w-full min-h-screen border-0"
        />
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center selection:bg-indigo-500/30 overflow-x-hidden transition-colors duration-500",
      theme === 'dark' ? "bg-zinc-950 text-white" : "bg-[#F3F4F6] text-zinc-900"
    )}>
      {/* Premium Background */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className={cn(
          "absolute top-0 left-0 w-full h-full opacity-30 transition-all duration-1000",
          theme === 'dark' 
            ? "bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.15),transparent),radial-gradient(circle_at_bottom_right,rgba(168,85,247,0.1),transparent)]" 
            : "bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.1),transparent),radial-gradient(circle_at_bottom_right,rgba(168,85,247,0.05),transparent)]"
        )} />
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 45, 0], x: [0, 50, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/5 rounded-full blur-[100px]"
        />
      </div>

      <motion.div 
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="w-full max-w-xl px-6 py-16 md:py-24 flex flex-col items-center"
      >
        {/* Profile Header */}
        <motion.div variants={itemVariants} className="relative mb-10 group">
          <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity" />
          <div className="relative w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden border-[6px] border-white dark:border-zinc-900 shadow-2xl bg-zinc-800">
            {avatar_url ? (
              <img src={avatar_url} alt={title || username} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-black bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500 uppercase">
                {username.charAt(0)}
              </div>
            )}
          </div>
          <button 
            onClick={handleShare}
            className={cn(
              "absolute bottom-0 right-0 p-3 rounded-full border shadow-xl hover:scale-110 active:scale-95 transition-all z-10",
              theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-600"
            )}
          >
            {copied ? <Check size={18} className="text-emerald-500" /> : <Share2 size={18} />}
          </button>
        </motion.div>

        <motion.div variants={itemVariants} className="text-center mb-12">
          <h1 className="text-4xl font-black tracking-tight mb-3 flex items-center justify-center gap-2">
            {title || username}
            <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center p-1 shadow-lg shadow-blue-500/30">
               <Check size={12} className="text-white stroke-[4]" />
            </div>
          </h1>
          {bio && <p className="text-lg opacity-60 font-medium leading-relaxed max-w-sm mx-auto">{bio}</p>}
        </motion.div>

        {/* Dynamic Blocks Container */}
        <div className="w-full space-y-6">
          {blocks.map((block: any) => (
            <motion.div key={block.id} variants={itemVariants}>
              <BlockRenderer block={block} theme={theme} />
            </motion.div>
          ))}
        </div>

        {/* Global Footer */}
        <motion.footer variants={itemVariants} className="mt-24 flex flex-col items-center gap-8">
           <div className={cn(
             "px-6 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-[0.3em] transition-all",
             theme === 'dark' ? "bg-zinc-900/50 border-zinc-800 text-zinc-500" : "bg-white border-zinc-200 text-zinc-400 shadow-sm"
           )}>
             Created with <span className="text-indigo-500 ml-1">BioLink Editor</span>
           </div>
        </motion.footer>
      </motion.div>
    </div>
  );
}

function BlockRenderer({ block, theme }: { block: any, theme: string }) {
  const { block_type, content } = block;
  const styles = content.styles || {};
  
  const customStyles = {
    backgroundColor: styles.backgroundColor || undefined,
    color: styles.textColor || undefined,
    borderRadius: styles.borderRadius || '24px',
    textAlign: (styles.textAlign || 'center') as any
  };

  if (block_type === 'link') {
    return (
      <a
        href={content.url}
        target="_blank"
        rel="noopener noreferrer"
        style={customStyles}
        className={cn(
          "group relative flex items-center justify-between w-full p-5 font-bold transition-all duration-300 border shadow-lg overflow-hidden",
          !styles.backgroundColor && (theme === 'dark' ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800" : "bg-white border-zinc-200 hover:bg-zinc-50")
        )}
      >
        <div className="flex items-center gap-4 relative z-10">
           <div className={cn(
             "w-12 h-12 rounded-2xl flex items-center justify-center transition-all group-hover:rotate-6",
             theme === 'dark' ? "bg-zinc-800" : "bg-zinc-50"
           )}>
             <ExternalLink size={20} className="text-indigo-500" />
           </div>
           <div className="flex flex-col text-left">
              <span className="text-lg tracking-tight leading-tight">{content.label}</span>
              <span className="text-[10px] opacity-40 font-bold uppercase tracking-widest mt-1">
                {(() => { try { return new URL(content.url).hostname } catch { return 'LINK' } })()}
              </span>
           </div>
        </div>
        <MoreHorizontal size={18} className="text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      </a>
    );
  }

  if (block_type === 'header') {
    return (
      <div style={customStyles} className="w-full py-4">
        <h2 className="text-2xl font-black tracking-tight">{content.text}</h2>
      </div>
    );
  }

  if (block_type === 'text') {
    return (
      <div 
        style={customStyles}
        className={cn(
          "w-full p-8 border relative overflow-hidden",
          !styles.backgroundColor && (theme === 'dark' ? "bg-zinc-900 border-zinc-800 text-zinc-300" : "bg-white border-zinc-200 text-zinc-600 shadow-sm")
        )}
      >
        <p className="leading-relaxed font-medium italic text-lg">{content.text}</p>
      </div>
    );
  }

  if (block_type === 'image') {
    return (
      <div 
        style={{ borderRadius: customStyles.borderRadius }}
        className={cn(
          "w-full overflow-hidden border shadow-xl group relative",
          theme === 'dark' ? "border-zinc-800" : "border-zinc-200"
        )}
      >
        <img src={content.url} className="w-full h-auto object-cover transition-transform duration-1000 group-hover:scale-105" />
        {content.caption && (
          <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <p className="text-sm font-bold text-white tracking-wide">{content.caption}</p>
          </div>
        )}
      </div>
    );
  }

  if (block_type === 'video') {
     const isYoutube = content.url?.includes('youtube.com') || content.url?.includes('youtu.be');
     const embedUrl = isYoutube 
        ? content.url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')
        : content.url;

     return (
       <div 
         style={{ borderRadius: customStyles.borderRadius }}
         className="w-full aspect-video overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-xl bg-black"
       >
         <iframe src={embedUrl} className="w-full h-full" allowFullScreen />
       </div>
     );
  }

  if (block_type === 'separator') {
    return <div className="w-full py-4 px-12"><div className="w-full h-px bg-zinc-200 dark:bg-zinc-800 opacity-50" /></div>;
  }

  if (block_type === 'socials') {
    return (
      <div className="flex flex-wrap justify-center gap-4 py-4">
        {Object.entries(content).map(([platform, url]) => {
           if (!url || platform === 'styles') return null;
           const Icon = platform === 'mail' ? Mail : platform === 'send' ? Send : platform === 'music' ? Music : Globe;
           return (
             <a key={platform} href={url as string} target="_blank" className="p-4 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl shadow-sm hover:scale-110 hover:text-indigo-500 transition-all">
                <Icon size={24} />
             </a>
           );
        })}
      </div>
    );
  }

  return null;
}
