'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import DesignAssistant from '@/components/DesignAssistant';
import AIHtmlDesignStudio from '@/components/AIHtmlDesignStudio';
import { 
  GripVertical, Plus, Trash2, ExternalLink, Save, 
  LogOut, User, Layout, Palette, Settings as SettingsIcon, Image as ImageIcon, Sparkles,
  Link as LinkIcon, Type, CheckCircle2, ChevronRight, Video, Minus, Share2, 
  ChevronDown, ChevronUp, Sliders
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('links');
  const [showSuccess, setShowSuccess] = useState(false);
  const [expandedBlock, setExpandedBlock] = useState<number | null>(null);
  const router = useRouter();

  async function fetchData() {
    try {
      const profileRes = await api.get('/dashboard/profile/');
      setProfile(profileRes.data);
      setBlocks(profileRes.data.blocks || []);
    } catch (err) {
      console.error('Failed to fetch data', err);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    router.push('/login');
  };

  const updateProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/dashboard/profile/', profile);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update profile', err);
    } finally {
      setSaving(false);
    }
  };

  const addBlock = async (type: string) => {
    const defaultContent: any = {
      link: { label: 'New Link', url: 'https://' },
      text: { text: 'New Text Block' },
      image: { url: '', caption: '' },
      video: { url: '' },
      header: { text: 'New Header' },
      separator: { type: 'solid' },
      socials: { twitter: '', instagram: '', github: '' }
    };

    const newBlock = {
      block_type: type,
      content: { 
        ...defaultContent[type],
        styles: { 
          backgroundColor: '', 
          textColor: '', 
          borderRadius: '20px',
          textAlign: 'center'
        }
      },
      order: blocks.length
    };

    try {
      const res = await api.post('/dashboard/blocks/', newBlock);
      setBlocks([...blocks, res.data]);
      setExpandedBlock(res.data.id);
    } catch (err) {
      console.error('Failed to add block', err);
    }
  };

  const deleteBlock = async (id: number) => {
    try {
      await api.delete(`/dashboard/blocks/${id}/`);
      setBlocks(blocks.filter(b => b.id !== id));
    } catch (err) {
      console.error('Failed to delete block', err);
    }
  };

  const updateBlock = async (id: number, content: any) => {
    try {
      await api.patch(`/dashboard/blocks/${id}/`, { content });
      setBlocks(blocks.map(b => b.id === id ? { ...b, content } : b));
    } catch (err) {
      console.error('Failed to update block', err);
    }
  };

  const onDragEnd = async (result: any) => {
    if (!result.destination) return;

    const items = Array.from(blocks);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const updatedBlocks = items.map((item, index) => ({ ...item, order: index }));
    setBlocks(updatedBlocks);

    try {
      await api.post('/dashboard/blocks/reorder/', updatedBlocks.map(b => ({ id: b.id, order: b.order })));
    } catch (err) {
      console.error('Failed to reorder blocks', err);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-zinc-50">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!profile) return (
    <div className="flex items-center justify-center min-h-screen bg-zinc-50">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex text-zinc-900 font-sans">
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 bg-white border-r border-zinc-200 flex flex-col fixed inset-y-0 z-50">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center rotate-12 flex-shrink-0">
            <span className="text-white font-black text-sm italic">B</span>
          </div>
          <span className="hidden lg:block font-bold text-lg tracking-tight">BioLink Editor</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <NavItem active={activeTab === 'links'} icon={<Layout size={20} />} label="Editor" onClick={() => setActiveTab('links')} />
          <NavItem active={activeTab === 'profile'} icon={<User size={20} />} label="Profile" onClick={() => setActiveTab('profile')} />
          <NavItem active={activeTab === 'appearance'} icon={<Palette size={20} />} label="Global Design" onClick={() => setActiveTab('appearance')} />
          <NavItem active={activeTab === 'ai'} icon={<Sparkles size={20} />} label="AI Design" onClick={() => setActiveTab('ai')} />
        </nav>

        <div className="p-4 border-t border-zinc-100">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
            <LogOut size={20} /><span className="hidden lg:block font-medium">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 ml-20 lg:ml-64 flex">
        <div className="flex-1 max-w-4xl p-8 lg:p-12 overflow-y-auto min-h-screen pb-32">
          <header className="flex justify-between items-center mb-10">
            <div>
              <h1 className="text-3xl font-bold uppercase tracking-tight">
                {activeTab === 'links' ? "Canvas" : activeTab === 'profile' ? "Profile" : "Design"}
              </h1>
              <p className="text-zinc-400 text-sm font-medium">Build your unique identity</p>
            </div>
            {showSuccess && (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100 animate-in fade-in slide-in-from-top-4">
                <CheckCircle2 size={16} /><span className="text-sm font-medium">Saved</span>
              </div>
            )}
          </header>

          {activeTab === 'links' && (
            <div className="space-y-12">
              {/* Component Library */}
              <div className="bg-white border border-zinc-200 rounded-[32px] p-8 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 mb-6">Component Library</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <AddBlockBtn onClick={() => addBlock('link')} icon={<LinkIcon size={18} />} label="Link" />
                  <AddBlockBtn onClick={() => addBlock('text')} icon={<Type size={18} />} label="Text" />
                  <AddBlockBtn onClick={() => addBlock('image')} icon={<ImageIcon size={18} />} label="Image" />
                  <AddBlockBtn onClick={() => addBlock('video')} icon={<Video size={18} />} label="Video" />
                  <AddBlockBtn onClick={() => addBlock('header')} icon={<Type size={18} />} label="Header" />
                  <AddBlockBtn onClick={() => addBlock('separator')} icon={<Minus size={18} />} label="Divider" />
                  <AddBlockBtn onClick={() => addBlock('socials')} icon={<Share2 size={18} />} label="Socials" />
                </div>
              </div>

              {/* Editor Canvas */}
              <DragDropContext onDragEnd={onDragEnd}>
                <Droppable droppableId="blocks">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-6">
                      {blocks.map((block, index) => (
                        <Draggable key={block.id.toString()} draggableId={block.id.toString()} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={cn(
                                "bg-white border-2 border-zinc-100 rounded-[32px] overflow-hidden transition-all duration-300",
                                snapshot.isDragging ? "shadow-2xl border-indigo-200 scale-[1.02] z-50" : "hover:border-zinc-200 shadow-sm"
                              )}
                            >
                              <div className="p-6 flex items-center gap-4">
                                <div {...provided.dragHandleProps} className="text-zinc-300 hover:text-zinc-500 cursor-grab active:cursor-grabbing">
                                  <GripVertical size={20} />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-full">
                                      {block.block_type}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                   <button 
                                     onClick={() => setExpandedBlock(expandedBlock === block.id ? null : block.id)}
                                     className="p-2 text-zinc-400 hover:bg-zinc-50 rounded-full transition-colors"
                                   >
                                     {expandedBlock === block.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                   </button>
                                   <button onClick={() => deleteBlock(block.id)} className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                                     <Trash2 size={20} />
                                   </button>
                                </div>
                              </div>

                              {expandedBlock === block.id && (
                                <div className="px-8 pb-8 pt-2 border-t border-zinc-50 animate-in fade-in duration-300">
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                                    {/* Content Editor */}
                                    <div className="space-y-5">
                                      <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                                        <Layout size={14} /> Content
                                      </h4>
                                      {block.block_type === 'link' && (
                                        <div className="space-y-4">
                                          <Input label="Label" value={block.content.label} onChange={(val) => updateBlock(block.id, { ...block.content, label: val })} />
                                          <Input label="URL" value={block.content.url} onChange={(val) => updateBlock(block.id, { ...block.content, url: val })} />
                                        </div>
                                      )}
                                      {block.block_type === 'text' && (
                                        <Textarea label="Text Content" value={block.content.text} onChange={(val) => updateBlock(block.id, { ...block.content, text: val })} />
                                      )}
                                      {block.block_type === 'image' && (
                                        <div className="space-y-4">
                                          <Input label="Image URL" value={block.content.url} onChange={(val) => updateBlock(block.id, { ...block.content, url: val })} />
                                          <Input label="Caption" value={block.content.caption} onChange={(val) => updateBlock(block.id, { ...block.content, caption: val })} />
                                        </div>
                                      )}
                                      {block.block_type === 'video' && (
                                        <Input label="YouTube/Vimeo URL" value={block.content.url} onChange={(val) => updateBlock(block.id, { ...block.content, url: val })} />
                                      )}
                                      {block.block_type === 'header' && (
                                        <Input label="Header Text" value={block.content.text} onChange={(val) => updateBlock(block.id, { ...block.content, text: val })} />
                                      )}
                                    </div>

                                    {/* Style Editor */}
                                    <div className="space-y-5 bg-zinc-50 p-6 rounded-2xl border border-zinc-100">
                                      <h4 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                                        <Sliders size={14} /> Design
                                      </h4>
                                      <div className="grid grid-cols-2 gap-4">
                                        <Input label="BG Color" placeholder="#ffffff" value={block.content.styles?.backgroundColor} onChange={(val) => updateBlock(block.id, { ...block.content, styles: { ...block.content.styles, backgroundColor: val } })} />
                                        <Input label="Text Color" placeholder="#000000" value={block.content.styles?.textColor} onChange={(val) => updateBlock(block.id, { ...block.content, styles: { ...block.content.styles, textColor: val } })} />
                                      </div>
                                      <div className="space-y-2">
                                         <label className="text-[10px] font-bold uppercase text-zinc-400">Border Radius</label>
                                         <div className="flex gap-2">
                                            {['0px', '12px', '24px', '99px'].map(r => (
                                              <button 
                                                key={r}
                                                onClick={() => updateBlock(block.id, { ...block.content, styles: { ...block.content.styles, borderRadius: r } })}
                                                className={cn(
                                                  "px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                                                  block.content.styles?.borderRadius === r ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-zinc-200 hover:border-zinc-300"
                                                )}
                                              >
                                                {r === '99px' ? 'Full' : r}
                                              </button>
                                            ))}
                                         </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </div>
          )}

          {activeTab === 'profile' && (
             <div className="bg-white border border-zinc-200 rounded-[32px] p-10 shadow-sm space-y-10">
                <div className="flex items-center gap-8">
                   <div className="relative group w-24 h-24">
                      <div className="w-full h-full rounded-full bg-zinc-100 border-4 border-white shadow-xl overflow-hidden flex items-center justify-center">
                         {profile.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : <User size={40} className="text-zinc-300" />}
                      </div>
                   </div>
                   <div>
                      <h3 className="font-bold text-2xl">{profile.username}</h3>
                      <p className="text-zinc-400 font-medium">Manage your personal details</p>
                   </div>
                </div>
                <div className="space-y-6">
                   <Input label="Display Title" value={profile.title} onChange={(val) => setProfile({ ...profile, title: val })} />
                   <Textarea label="Bio" value={profile.bio} onChange={(val) => setProfile({ ...profile, bio: val })} />
                   <Input label="Avatar URL" value={profile.avatar_url} onChange={(val) => setProfile({ ...profile, avatar_url: val })} />
                   <button onClick={() => updateProfile()} disabled={saving} className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-bold hover:bg-zinc-800 transition-all flex items-center justify-center gap-2">
                      <Save size={20} /> {saving ? 'Saving...' : 'Update Profile'}
                   </button>
                </div>
             </div>
          )}

          {activeTab === 'appearance' && (
             <div className="bg-white border border-zinc-200 rounded-[32px] p-10 shadow-sm space-y-10">
                <h3 className="text-xl font-bold">Global Theme</h3>
                <div className="grid grid-cols-2 gap-6">
                   <ThemeOption active={profile.theme === 'light'} label="Modern Light" colors="bg-white border-zinc-200" onClick={() => { setProfile({...profile, theme: 'light'}); api.patch('/dashboard/profile/', {theme: 'light'}) }} />
                   <ThemeOption active={profile.theme === 'dark'} label="Deep Space" colors="bg-zinc-950 border-zinc-800" onClick={() => { setProfile({...profile, theme: 'dark'}); api.patch('/dashboard/profile/', {theme: 'dark'}) }} />
                </div>
             </div>
          )}

           {activeTab === 'ai' && (
             <div className="space-y-8">
               <DesignAssistant profile={profile} blocks={blocks} onApplied={fetchData} />
               <AIHtmlDesignStudio renderMode={profile.render_mode || 'traditional'} onModeChange={fetchData} />
             </div>
           )}
        </div>

        {/* Real-time Device Preview */}
        <div className="hidden xl:flex w-[500px] bg-white border-l border-zinc-200 p-12 items-start justify-center overflow-hidden sticky top-0 h-screen bg-zinc-50/30">
          <div className="relative w-full max-w-[320px] aspect-[9/19] bg-zinc-950 rounded-[48px] border-[12px] border-zinc-950 shadow-2xl overflow-hidden flex flex-col">
             <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-950 rounded-b-2xl z-20" />
             <div className={cn(
               "flex-1 overflow-y-auto p-6 flex flex-col items-center pt-12 custom-scrollbar transition-colors duration-500",
               profile.theme === 'dark' ? "bg-zinc-950 text-white" : "bg-[#F3F4F6] text-zinc-950"
             )}>
                <div className="w-16 h-16 rounded-full border-2 border-white dark:border-zinc-800 overflow-hidden mb-4 bg-zinc-800 flex items-center justify-center">
                   {profile.avatar_url ? <img src={profile.avatar_url} className="w-full h-full object-cover" /> : <User size={24} className="text-zinc-500" />}
                </div>
                <h4 className="font-bold text-center text-sm">{profile.title || profile.username}</h4>
                <p className="text-[8px] text-center opacity-60 mt-1 mb-6 px-4">{profile.bio}</p>
                
                <div className="w-full space-y-3">
                  {blocks.map((block) => (
                    <div 
                      key={block.id} 
                      style={{ 
                        backgroundColor: block.content.styles?.backgroundColor || undefined,
                        color: block.content.styles?.textColor || undefined,
                        borderRadius: block.content.styles?.borderRadius || '20px'
                      }}
                      className={cn(
                        "w-full p-3 border text-center text-[8px] font-black uppercase tracking-widest shadow-sm transition-all",
                        !block.content.styles?.backgroundColor && (profile.theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200")
                      )}
                    >
                      {block.block_type === 'link' ? block.content.label || 'Link' : 
                       block.block_type === 'header' ? block.content.text :
                       block.block_type === 'text' ? (block.content.text?.substring(0, 30) || 'Text...') : 
                       block.block_type}
                    </div>
                  ))}
                </div>
             </div>
          </div>
          <div className="absolute bottom-10">
             <a href={`http://${profile.username}.localhost:3000`} target="_blank" className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-full font-bold text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20">
               View Live Profile <ChevronRight size={14} />
             </a>
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-bold text-sm", active ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100")}>
      {icon}<span className="hidden lg:block">{label}</span>
    </button>
  );
}

function AddBlockBtn({ onClick, icon, label }: { onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center justify-center gap-2 p-4 bg-zinc-50 border border-zinc-100 rounded-2xl hover:border-indigo-200 hover:bg-indigo-50 transition-all group">
      <div className="w-10 h-10 bg-white border border-zinc-200 rounded-xl flex items-center justify-center text-zinc-400 group-hover:text-indigo-600 group-hover:border-indigo-200 transition-all">{icon}</div>
      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">{label}</span>
    </button>
  );
}

function Input({ label, value, onChange, placeholder }: { label: string, value: string, onChange: (val: string) => void, placeholder?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">{label}</label>
      <input type="text" className="w-full px-4 py-3 bg-white border border-zinc-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none transition-all text-sm font-medium" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function Textarea({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">{label}</label>
      <textarea className="w-full px-4 py-3 bg-white border border-zinc-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none transition-all text-sm font-medium min-h-[100px]" value={value || ''} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ThemeOption({ active, label, onClick, colors }: { active: boolean, label: string, onClick: () => void, colors: string }) {
  return (
    <button onClick={onClick} className={cn("flex flex-col gap-4 p-5 rounded-[32px] border-2 transition-all", active ? "border-indigo-600 bg-indigo-50/10" : "border-zinc-100 hover:border-zinc-200")}>
      <div className={cn("w-full aspect-video rounded-2xl border shadow-inner", colors)} />
      <span className="text-sm font-bold">{label}</span>
    </button>
  );
}
