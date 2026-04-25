import Link from 'next/link';
import { ArrowRight, Sparkles, Globe, Shield } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white selection:bg-indigo-500/30 overflow-hidden">
      {/* Background Glows */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Navbar */}
      <nav className="max-w-7xl mx-auto px-6 py-8 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center rotate-12 shadow-lg shadow-indigo-500/40">
            <span className="text-xl font-black -rotate-12 italic">B</span>
          </div>
          <span className="text-2xl font-bold tracking-tight">Bio<span className="text-indigo-500">Link</span></span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
          <a href="#" className="hover:text-white transition-colors">Templates</a>
          <a href="#" className="hover:text-white transition-colors">Pricing</a>
          <a href="#" className="hover:text-white transition-colors">Features</a>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium hover:text-indigo-400 transition-colors px-4 py-2">Log in</Link>
          <Link href="/register" className="bg-white text-zinc-950 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-zinc-200 transition-all active:scale-95 shadow-xl">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-20 pb-32 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-400 mb-8 animate-fade-in">
          <Sparkles size={14} className="text-indigo-400" />
          <span>The next generation of bio pages is here</span>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-8 leading-[1.1] max-w-4xl">
          Everything you are <br />
          <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent italic">in one simple link.</span>
        </h1>
        
        <p className="text-xl text-zinc-400 max-w-2xl mb-12 leading-relaxed">
          Create a professional landing page for your brand in minutes. Share your links, social media, and content all in one place with custom subdomain support.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md justify-center mb-24">
          <Link 
            href="/register" 
            className="group flex-1 bg-indigo-600 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-indigo-500 transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-indigo-600/30 flex items-center justify-center gap-2"
          >
            Claim your link <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
          <FeatureCard 
            icon={<Globe className="text-indigo-400" />}
            title="Custom Subdomains"
            desc="Get your own unique URL like yourname.biolink.com"
          />
          <FeatureCard 
            icon={<Sparkles className="text-purple-400" />}
            title="Dynamic Blocks"
            desc="Add links, text, and images with ease. Drag and drop to reorder."
          />
          <FeatureCard 
            icon={<Shield className="text-emerald-400" />}
            title="Premium Themes"
            desc="Switch between dark and light modes or customize your own look."
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-12 text-center text-zinc-600 text-sm">
        <p>© 2026 BioLink platform. All rights reserved.</p>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-3xl text-left hover:border-zinc-700 transition-all hover:bg-zinc-900">
      <div className="w-12 h-12 bg-zinc-950 rounded-2xl flex items-center justify-center mb-6 border border-zinc-800">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-zinc-400 leading-relaxed">{desc}</p>
    </div>
  );
}
