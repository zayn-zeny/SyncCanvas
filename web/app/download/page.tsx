'use client';

import { Download, Monitor, Puzzle, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DownloadPage() {
  const router = useRouter();
  
  // Public Supabase Storage URLs for the builds
  const EXTENSION_URL = 'https://wwkjbojphrpkeqwybqml.supabase.co/storage/v1/object/public/downloads/synccanvas-extension.zip';
  const DESKTOP_URL = 'https://wwkjbojphrpkeqwybqml.supabase.co/storage/v1/object/public/downloads/synccanvas-desktop.msi';

  return (
    <div className="min-h-screen" style={{ background: '#fafafa' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-10 bg-white border-b flex items-center justify-between px-6 py-4"
        style={{ borderColor: 'var(--ui-border)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 rounded-lg transition-colors hover:bg-gray-100"
            style={{ color: 'var(--ui-muted)' }}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-8 h-8 rounded-xl font-canvas font-bold text-white text-sm"
              style={{ background: 'var(--accent)' }}
            >
              S
            </div>
            <span className="font-bold text-lg" style={{ color: 'var(--ui-text)' }}>
              SyncCanvas
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold mb-4" style={{ color: 'var(--ui-text)' }}>
            Download SyncCanvas
          </h1>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: 'var(--ui-muted)' }}>
            Take your collaborative whiteboarding to the next level with our native applications.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Desktop App Card */}
          <div 
            className="bg-white rounded-3xl p-8 flex flex-col h-full border border-gray-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden group"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 transition-opacity group-hover:opacity-10">
              <Monitor size={120} />
            </div>
            <div 
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
            >
              <Monitor size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--ui-text)' }}>Desktop Application</h2>
            <p className="mb-8 flex-1" style={{ color: 'var(--ui-muted)' }}>
              Experience the full power of SyncCanvas with our dedicated desktop app for Windows. Enjoy faster performance and native system integration.
            </p>
            <a 
              href={DESKTOP_URL}
              className="flex items-center justify-center gap-2 py-4 px-6 rounded-xl text-white font-semibold transition-transform active:scale-95"
              style={{ background: 'var(--accent)' }}
            >
              <Download size={20} />
              Download for Windows
            </a>
          </div>

          {/* Chrome Extension Card */}
          <div 
            className="bg-white rounded-3xl p-8 flex flex-col h-full border border-gray-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden group"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 transition-opacity group-hover:opacity-10">
              <Puzzle size={120} />
            </div>
            <div 
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
              style={{ background: '#fffbeb', color: '#d97706' }}
            >
              <Puzzle size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--ui-text)' }}>Chrome Extension</h2>
            <p className="mb-8 flex-1" style={{ color: 'var(--ui-muted)' }}>
              Access your boards instantly from any webpage. Capture inspiration and collaborate directly from your browser.
            </p>
            <a 
              href={EXTENSION_URL}
              className="flex items-center justify-center gap-2 py-4 px-6 rounded-xl text-white font-semibold transition-transform active:scale-95"
              style={{ background: '#d97706' }}
            >
              <Download size={20} />
              Download Extension
            </a>
            <p className="text-xs text-center mt-4" style={{ color: 'var(--ui-muted)' }}>
              Note: Requires manual installation (Developer Mode).
            </p>
          </div>

          {/* Mobile App Card */}
          <div 
            className="bg-white rounded-3xl p-8 flex flex-col h-full border border-gray-100 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden group md:col-span-2 lg:col-span-1"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 transition-opacity group-hover:opacity-10">
              <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
            </div>
            <div 
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
              style={{ background: '#f0fdf4', color: '#16a34a' }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
            </div>
            <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--ui-text)' }}>Mobile Application</h2>
            <p className="mb-8 flex-1" style={{ color: 'var(--ui-muted)' }}>
              Draw, collaborate, and manage your boards on the go with our native Android application. 
            </p>
            <a 
              href="https://wwkjbojphrpkeqwybqml.supabase.co/storage/v1/object/public/downloads/synccanvas-mobile.apk"
              className="flex items-center justify-center gap-2 py-4 px-6 rounded-xl text-white font-semibold transition-transform active:scale-95"
              style={{ background: '#16a34a' }}
            >
              <Download size={20} />
              Download APK
            </a>
            <p className="text-xs text-center mt-4" style={{ color: 'var(--ui-muted)' }}>
              Android only. iOS coming soon.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
