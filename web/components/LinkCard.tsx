import React, { useState } from 'react';
import { Bookmark, Language } from '../types';
import { ExternalLink, Lock, MoreVertical, Trash2, Edit, RefreshCw, Loader2 } from 'lucide-react';
import { t } from '../services/i18n';

interface LinkCardProps {
  bookmark: Bookmark;
  showPrivate: boolean;
  lang: Language;
  onEdit: (b: Bookmark) => void;
  onDelete: (id: string) => void;
  onRefresh?: (b: Bookmark) => Promise<void>;
  isEditMode: boolean;
}

const LinkCard: React.FC<LinkCardProps> = ({ bookmark, showPrivate, lang, onEdit, onDelete, onRefresh, isEditMode }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // If hidden and private mode is off, don't render
  if (bookmark.isPrivate && !showPrivate) {
    return null; 
  }

  const getFavicon = (url: string) => {
    try {
        const domain = new URL(url).hostname;
        return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`; // Request larger icon
    } catch (e) {
        return '';
    }
  };

  const handleRefresh = async () => {
    setMenuOpen(false);
    if (!onRefresh) return;
    setIsRefreshing(true);
    await onRefresh(bookmark);
    setIsRefreshing(false);
  };

  const handleClick = (e: React.MouseEvent) => {
      if (isEditMode) {
          e.preventDefault();
          onEdit(bookmark);
      }
  };

  return (
    <div 
        onClick={handleClick}
        className={`group relative flex items-center p-5 bg-surface rounded-xl border transition-all duration-300 hover:shadow-xl hover:shadow-black/5 hover:-translate-y-1
            ${isEditMode ? 'border-primary border-dashed cursor-pointer' : 'border-border hover:border-primary/50'}
        `}
    >
      
      {/* Private Indicator (Absolute Top Right) */}
      {bookmark.isPrivate && (
        <div className="absolute top-2 right-2 text-amber-500" title="Private Link">
            <Lock size={14} />
        </div>
      )}

      {/* Icon Section - Increased size */}
      <div className="w-14 h-14 shrink-0 rounded-2xl bg-background flex items-center justify-center text-3xl overflow-hidden border border-border group-hover:border-primary/30 transition-colors shadow-sm">
        {isRefreshing ? (
            <Loader2 size={24} className="animate-spin text-primary" />
        ) : bookmark.icon && bookmark.icon.length < 5 ? (
            <span>{bookmark.icon}</span>
        ) : (
            <img 
                src={getFavicon(bookmark.url)} 
                alt="" 
                className="w-8 h-8 object-contain"
                onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://picsum.photos/64/64'; 
                }}
            />
        )}
      </div>

      {/* Content Section - Increased text size */}
      <div className="ml-4 flex-1 min-w-0 flex flex-col justify-center">
        <a 
            href={bookmark.url} 
            target="_blank" 
            rel="noopener noreferrer"
            onClick={(e) => { if(isEditMode) e.preventDefault(); }}
            className={`font-semibold text-text-main text-base truncate pr-6 transition-colors ${!isEditMode && 'hover:text-primary'}`}
            title={bookmark.title}
        >
            {bookmark.title}
        </a>
        <p className="text-sm text-text-muted truncate mt-1" title={bookmark.description || bookmark.url}>
             {bookmark.description || bookmark.url}
        </p>
      </div>

      {/* Action Menu (Hidden by default, shown on hover/open) - Only show if not in edit mode */}
      {!isEditMode && (
        <div className="relative ml-2">
            <button 
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(!menuOpen); }}
                className={`p-2 rounded-lg transition-all ${menuOpen ? 'opacity-100 text-text-main bg-background' : 'opacity-0 group-hover:opacity-100 text-text-muted hover:text-text-main hover:bg-background'}`}
            >
                <MoreVertical size={18} />
            </button>
            
            {menuOpen && (
                <div className="absolute right-0 top-full mt-1 w-36 bg-surface border border-border rounded-lg shadow-xl z-20 py-1 overflow-hidden">
                    <button 
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onEdit(bookmark); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-text-main hover:bg-background hover:text-primary flex items-center gap-2"
                    >
                        <Edit size={14} /> {t('ctx.edit', lang)}
                    </button>
                    {onRefresh && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleRefresh(); }}
                            className="w-full text-left px-4 py-2.5 text-sm text-text-main hover:bg-background hover:text-primary flex items-center gap-2"
                        >
                            <RefreshCw size={14} /> {t('ctx.refresh', lang)}
                        </button>
                    )}
                    <button 
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(bookmark.id); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2"
                    >
                        <Trash2 size={14} /> {t('ctx.delete', lang)}
                    </button>
                </div>
            )}
            {/* Click outside closer overlay */}
            {menuOpen && (
                <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }} />
            )}
        </div>
      )}
      
      {isEditMode && (
          <div className="ml-2 text-primary opacity-50">
              <Edit size={20} />
          </div>
      )}
    </div>
  );
};

export default LinkCard;