import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, GitBranch, Download, ExternalLink, ArrowLeft } from 'lucide-react';

type ExplorerView = '3d' | 'flows';

const VIEW_CONFIG: Record<
  ExplorerView,
  {
    label: string;
    src: string;
    downloadName: string;
  }
> = {
  '3d': {
    label: '3D Architecture Explorer',
    src: '/system-design/architecture-3d-explorer.html',
    downloadName: 'architecture-3d-explorer.html',
  },
  flows: {
    label: '12-Flow Command Walkthrough',
    src: '/system-design/interactive-flow-walkthrough.html',
    downloadName: 'interactive-flow-walkthrough.html',
  },
};

export const ArchitectureExplorerPage: React.FC = () => {
  const [activeView, setActiveView] = useState<ExplorerView>('3d');
  const current = VIEW_CONFIG[activeView];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0c0f14] text-[#f3ede2] overflow-hidden">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/15 bg-[#11161f]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#d9d2c5] hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <div className="h-4 w-px bg-white/15 hidden sm:block" />
          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/35 border border-white/10">
            <button
              type="button"
              onClick={() => setActiveView('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeView === '3d'
                  ? 'bg-[#ee8236] text-white'
                  : 'text-[#b7c0cc] hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Explorer</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('flows')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeView === 'flows'
                  ? 'bg-[#1e3d2f] text-white'
                  : 'text-[#b7c0cc] hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>12-Flow Walkthrough</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={current.src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/20 text-[#e8e2d6] hover:border-[#d9ad5b] hover:text-[#d9ad5b] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full Screen</span>
          </a>
          <a
            href={current.src}
            download={current.downloadName}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/20 text-[#e8e2d6] hover:border-[#ee8236] hover:text-[#ee8236] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download HTML</span>
          </a>
        </div>
      </header>

      <main className="flex-1 min-h-0 relative">
        <iframe
          key={current.src}
          src={current.src}
          title={current.label}
          className="w-full h-full border-0 block"
        />
      </main>
    </div>
  );
};
