import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, Plus, LayoutGrid, Settings, Lock, Unlock, 
  Menu, X, Folder, ShieldCheck, Sun, Moon, 
  Sparkles, MessageSquare, Globe, ChevronDown, Palette,
  LogIn, User, ArrowUp, MoreHorizontal, Database, Edit2, Eye
} from 'lucide-react';
import Markdown from 'react-markdown';
import LinkCard from './components/LinkCard';
import AddEditModal from './components/AddEditModal';
import LoginModal from './components/LoginModal';
import AdminDashboard from './components/AdminDashboard';
import { Bookmark, Category, Theme, Language, BackgroundSettings } from './types';
import { askGemini } from './services/geminiService';
import { fetchUrlMetadata } from './services/scraperService';
import { t } from './services/i18n';
import { StorageService } from './services/storage';
import { ApiService, isApiError } from './services/api';

const SEARCH_ENGINES = [
  { id: 'google', name: 'Google', url: 'https://www.google.com/search?q=' },
  { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q=' },
  { id: 'duckduckgo', name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  { id: 'baidu', name: 'Baidu', url: 'https://www.baidu.com/s?wd=' },
];

const THEMES: { id: Theme, name: string, color: string }[] = [
  { id: 'dark', name: 'Dark', color: '#0f172a' },
  { id: 'light', name: 'Light', color: '#f8fafc' },
  { id: 'blue', name: 'Sky Blue', color: '#e0f2fe' },
  { id: 'cyan', name: 'Cyan', color: '#cffafe' },
];

function App() {
  // --- State ---
  // Load initial state from backend
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currentTheme, setCurrentTheme] = useState<Theme>(StorageService.getTheme());
  const [currentLang, setCurrentLang] = useState<Language>(StorageService.getLanguage());
  const [bgSettings, setBgSettings] = useState<BackgroundSettings>(StorageService.getBackgroundSettings());
  const [authToken, setAuthToken] = useState(StorageService.getAuthToken());
  const [isStateLoading, setIsStateLoading] = useState(true);

  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(true); 
  const [searchQuery, setSearchQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState(SEARCH_ENGINES[0]);
  const [showEngineMenu, setShowEngineMenu] = useState(false);
  
  // FAB State
  const [fabExpanded, setFabExpanded] = useState(false);
  
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(!!StorageService.getAuthToken());

  // Edit Mode
  const [isEditMode, setIsEditMode] = useState(false);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | undefined>(undefined);

  // AI Chat
  const [showAiChat, setShowAiChat] = useState(false);
  const [aiChatInput, setAiChatInput] = useState('');
  const [aiChatHistory, setAiChatHistory] = useState<{role: 'user'|'ai', text: string}[]>([]);
  const [aiThinking, setAiThinking] = useState(false);

  // Refs
  // Using HTMLDivElement for the scrollable container
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isInitialLoadRef = useRef(true);

  // --- Effects (Persistence) ---
  const refreshState = async (token?: string) => {
    setIsStateLoading(true);
    try {
      const state = await ApiService.fetchState(token);
      const nextCategories = state.categories && state.categories.length > 0 ? state.categories : [
        { id: 'cat_default', name: 'General', icon: '📂', isPrivate: false }
      ];
      setBookmarks(state.bookmarks || []);
      setCategories(nextCategories);
      setIsLoggedIn(!!token);
    } catch (error) {
      if (token && isApiError(error) && error.status === 401) {
        StorageService.clearAuthToken();
        StorageService.clearAuthUsername();
        setAuthToken('');
        setIsLoggedIn(false);
        await refreshState();
        return;
      }
      console.error('加载数据失败', error);
    } finally {
      setIsStateLoading(false);
      isInitialLoadRef.current = false;
    }
  };

  useEffect(() => {
    refreshState(authToken || undefined);
  }, []);

  useEffect(() => {
    StorageService.saveTheme(currentTheme);
    const root = document.documentElement;
    root.classList.remove('theme-dark', 'theme-light', 'theme-blue', 'theme-cyan');
    root.classList.add(`theme-${currentTheme}`);
  }, [currentTheme]);

  useEffect(() => {
    StorageService.saveLanguage(currentLang);
  }, [currentLang]);

  useEffect(() => {
      StorageService.saveBackgroundSettings(bgSettings);
  }, [bgSettings]);

  useEffect(() => {
    if (isInitialLoadRef.current || isStateLoading) return;
    if (!authToken) return;
    const handle = window.setTimeout(() => {
      ApiService.saveState({ bookmarks, categories }, authToken).catch((error) => {
        if (isApiError(error) && error.status === 401) {
          StorageService.clearAuthToken();
          StorageService.clearAuthUsername();
          setAuthToken('');
          setIsLoggedIn(false);
          refreshState();
          return;
        }
        console.error('保存数据失败', error);
      });
    }, 500);
    return () => window.clearTimeout(handle);
  }, [bookmarks, categories, authToken, isStateLoading]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- Background Logic ---
  const getBackgroundImage = () => {
      if (bgSettings.type === 'none') return 'none';
      if (bgSettings.type === 'custom' && bgSettings.customUrl) return `url(${bgSettings.customUrl})`;
      if (bgSettings.type === 'bing') {
          // Use a reliable proxy that handles redirects well. 
          // We use the 1920 (landscape) resolution for all devices and let CSS 'cover' handle the cropping.
          // This avoids broken links on mobile-specific APIs.
          return 'url(https://bing.biturl.top/?resolution=1920&format=image&index=0&mkt=zh-CN)';
      }
      return 'none';
  };

  const bgStyle = useMemo(() => {
      const img = getBackgroundImage();
      if (img === 'none') return {};
      return {
          backgroundImage: img,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
      };
  }, [bgSettings]); 

  // --- Actions ---
  const ensureLoggedIn = () => {
    if (isLoggedIn) return true;
    setIsLoginModalOpen(true);
    return false;
  };

  const handleLoginSuccess = async (token: string, username: string) => {
    StorageService.saveAuthToken(token);
    StorageService.saveAuthUsername(username);
    setAuthToken(token);
    setIsLoggedIn(true);
    await refreshState(token);
  };

  const handleLogout = async () => {
    StorageService.clearAuthToken();
    StorageService.clearAuthUsername();
    setAuthToken('');
    setIsLoggedIn(false);
    setIsAdminOpen(false);
    setIsEditMode(false);
    await refreshState();
  };

  const handleAddCategory = (name: string): string => {
    if (!ensureLoggedIn()) {
      return categories[0]?.id || 'cat_default';
    }
    const existing = categories.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing.id;
    const newId = `cat_${Date.now()}`;
    setCategories([...categories, { id: newId, name, icon: '📂', isPrivate: false }]);
    return newId;
  };

  const handleSaveBookmark = (data: Omit<Bookmark, 'id' | 'createdAt'>) => {
    if (!ensureLoggedIn()) return;
    if (editingBookmark) {
      setBookmarks(prev => prev.map(b => b.id === editingBookmark.id ? { ...data, id: b.id, createdAt: b.createdAt } : b));
    } else {
      const newBookmark: Bookmark = {
        ...data,
        id: `bm_${Date.now()}`,
        createdAt: Date.now()
      };
      setBookmarks(prev => [newBookmark, ...prev]);
    }
    setEditingBookmark(undefined);
  };

  const handleDeleteBookmark = (id: string) => {
    if (!ensureLoggedIn()) return;
    if (confirm(t('msg.delete_confirm', currentLang))) {
      setBookmarks(prev => prev.filter(b => b.id !== id));
    }
  };

  const handleRefreshBookmark = async (bookmark: Bookmark) => {
    if (!ensureLoggedIn()) return;
    try {
        const metadata = await fetchUrlMetadata(bookmark.url);
        const updated: Bookmark = {
            ...bookmark,
            title: metadata.title || bookmark.title,
            description: metadata.description || bookmark.description,
            icon: metadata.icon || bookmark.icon
        };
        setBookmarks(prev => prev.map(b => b.id === bookmark.id ? updated : b));
    } catch (e) {
        console.error("Failed to refresh bookmark", e);
        alert("Failed to refresh details.");
    }
  };

  const toggleTheme = () => {
    const nextThemeIndex = (THEMES.findIndex(t => t.id === currentTheme) + 1) % THEMES.length;
    setCurrentTheme(THEMES[nextThemeIndex].id);
  };

  const toggleLanguage = () => {
    setCurrentLang(prev => prev === 'en' ? 'zh' : 'en');
  };

  const handleImport = (data: { bookmarks: Bookmark[], categories: Category[] }) => {
    const newCats = [...categories];
    data.categories.forEach(c => {
      if (!newCats.find(existing => existing.id === c.id)) {
        newCats.push(c);
      }
    });
    setCategories(newCats);
    setBookmarks([...bookmarks, ...data.bookmarks]);
  };

  const handleAiChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiChatInput.trim()) return;
    const userMsg = aiChatInput;
    setAiChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setAiChatInput('');
    setAiThinking(true);
    const answer = await askGemini(userMsg);
    setAiChatHistory(prev => [...prev, { role: 'ai', text: answer }]);
    setAiThinking(false);
  };

  const performSearch = () => {
    if (searchQuery.trim()) {
        window.open(searchEngine.url + encodeURIComponent(searchQuery), '_blank');
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        performSearch();
    }
  };

  const handleCategoryEdit = (e: React.MouseEvent, cat: Category) => {
      // Critical: stop propagation so standard card clicks don't fire if nested
      e.stopPropagation();
      e.preventDefault();
      
      if (!isEditMode) return;
      if (!ensureLoggedIn()) return;
      const newName = prompt(t('modal.cat.edit', currentLang), cat.name);
      if (newName && newName.trim() !== '') {
          setCategories(prev => prev.map(c => c.id === cat.id ? {...c, name: newName.trim()} : c));
      }
  };

  // --- Filtering & Grouping ---
  const displayedCategories = useMemo(() => {
    let cats = categories;
    // Filter private categories if not logged in
    if (!isLoggedIn) {
      cats = cats.filter(c => !c.isPrivate);
    }

    if (activeCategoryId === 'all') {
      return cats;
    }
    return cats.filter(c => c.id === activeCategoryId);
  }, [categories, activeCategoryId, isLoggedIn]);

  const getBookmarksForCategory = (catId: string) => {
    // Check category privacy first
    const category = categories.find(c => c.id === catId);
    if (category?.isPrivate && !isLoggedIn) {
      return [];
    }

    return bookmarks.filter(b => {
      const matchesCat = b.categoryId === catId;
      const matchesSearch = !searchQuery || 
        b.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        b.url.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Logic: 
      // 1. If Category is Private -> Always need login (handled above mostly, but double check)
      // 2. If Bookmark is Private -> Need login
      const isVisible = (!b.isPrivate && !category?.isPrivate) || isLoggedIn;

      return matchesCat && matchesSearch && isVisible;
    });
  };

  const shouldRenderCategory = (catId: string) => {
    const bms = getBookmarksForCategory(catId);
    if (searchQuery) return bms.length > 0;
    return true; 
  };

  // --- Dynamic Classes based on Background ---
  // If background is active (not none), we use translucent backgrounds.
  // If no background, we use solid default theme colors.
  const hasBackground = bgSettings.type !== 'none';

  const sidebarClass = hasBackground 
    ? 'bg-surface/60 backdrop-blur-md border-r border-border/50' 
    : 'bg-sidebar border-r border-border';
  
  const headerClass = hasBackground
    ? 'bg-background/40 backdrop-blur-md border-b border-border/50'
    : 'bg-background/95 backdrop-blur-sm border-b border-border';

  const overlayClass = hasBackground
    ? 'absolute inset-0 bg-background/30 backdrop-blur-[2px] z-0 pointer-events-none'
    : ''; // No overlay if no background image

  return (
    <div className={`flex h-screen bg-background overflow-hidden font-sans text-text-main theme-${currentTheme}`} style={bgStyle}>
      {/* Background Overlay */}
      {hasBackground && <div className={overlayClass} />}
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && window.innerWidth < 1024 && (
        <div className="fixed inset-0 bg-black/50 z-20" onClick={() => setSidebarOpen(false)}/>
      )}

      {/* Sidebar - WIDER (w-72) */}
      <aside className={`
        absolute lg:static inset-y-0 left-0 z-30
        w-72 flex flex-col transition-transform duration-300
        ${sidebarClass}
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:-translate-x-72'}
      `} style={{ position: window.innerWidth >= 1024 ? 'relative' : 'absolute' }}>
        
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-border/50">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center mr-3 shadow-lg shadow-blue-900/20">
            <LayoutGrid size={20} className="text-white" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-violet-500">
            {t('app.title', currentLang)}
          </h1>
        </div>

        {/* Categories - LARGER TEXT */}
        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
          <button 
            onClick={() => setActiveCategoryId('all')}
            className={`w-full flex items-center px-4 py-3 rounded-lg text-base font-medium transition-colors ${activeCategoryId === 'all' ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-text-muted hover:text-text-main hover:bg-surface/50'}`}
          >
            <LayoutGrid size={20} className="mr-3" />
            {t('cat.all', currentLang)}
          </button>
          
          <div className="pt-4 pb-2 px-3 text-sm font-semibold text-text-muted uppercase tracking-wider">
            {t('cat.header', currentLang)}
          </div>
          
          {categories.map(cat => {
            // Hide private categories in sidebar if not logged in
            if (cat.isPrivate && !isLoggedIn) return null;

            return (
              <button 
                key={cat.id}
                onClick={() => {
                  setActiveCategoryId(cat.id);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-base font-medium transition-colors ${activeCategoryId === cat.id ? 'bg-background/80 text-primary border border-border/50 shadow-sm' : 'text-text-muted hover:text-text-main hover:bg-surface/50'}`}
              >
                <div className="flex items-center truncate">
                  <span className="mr-3 text-lg">{cat.icon}</span>
                  <span className="truncate">{cat.name}</span>
                </div>
                {cat.isPrivate && <Lock size={14} className="text-amber-500 shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-transparent relative z-10 transition-colors duration-300">
        
        {/* Top Header & Search Area */}
        <div className={`pt-8 pb-4 px-4 lg:px-12 flex justify-center sticky top-0 z-10 transition-colors duration-300 ${headerClass}`}>
             
             {/* Combined Search Bar & Mobile Menu */}
             <div className="w-full max-w-3xl flex items-center gap-3 relative z-20">
                {/* Mobile Menu Button */}
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 text-text-muted hover:text-text-main bg-surface/80 rounded-lg shrink-0 backdrop-blur-sm">
                   <Menu size={20} />
                </button>

                {/* Big Search Bar */}
                <div className="flex-1 relative group">
                    <div className="absolute inset-y-0 left-0 pl-1 flex items-center">
                        <div className="relative">
                            <button 
                                onClick={() => setShowEngineMenu(!showEngineMenu)}
                                className="flex items-center gap-1 px-3 py-1.5 text-text-muted hover:text-text-main border-r border-border/50 text-sm font-medium transition-colors"
                            >
                                {searchEngine.name}
                                <ChevronDown size={14} />
                            </button>
                            {showEngineMenu && (
                                <div className="absolute top-full left-0 mt-2 w-32 bg-surface border border-border rounded-lg shadow-xl py-1 z-30">
                                    {SEARCH_ENGINES.map(engine => (
                                        <button
                                            key={engine.id}
                                            onClick={() => { setSearchEngine(engine); setShowEngineMenu(false); }}
                                            className="w-full text-left px-3 py-2 text-sm text-text-main hover:bg-background hover:text-primary"
                                        >
                                            {engine.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {showEngineMenu && <div className="fixed inset-0 z-20" onClick={() => setShowEngineMenu(false)} />}
                        </div>
                    </div>
                    
                    <input 
                        type="text" 
                        placeholder={t('search.placeholder', currentLang)}
                        className="w-full pl-36 pr-12 py-3 bg-surface/80 border border-border/50 rounded-full text-text-main placeholder-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-lg shadow-black/5 transition-all backdrop-blur-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                    />
                    <button 
                        onClick={performSearch}
                        className="absolute inset-y-0 right-0 pr-4 flex items-center cursor-pointer text-text-muted hover:text-primary transition-colors"
                        title="Search"
                    >
                        <Search size={20} />
                    </button>
                </div>
             </div>
        </div>

        {/* Content Body */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 lg:px-12 pb-12">
           <div className="max-w-7xl mx-auto space-y-12 mt-8">
                {isEditMode && (
                    <div className="bg-primary/20 border border-primary/30 text-primary-dark px-4 py-2 rounded-lg text-center font-bold animate-in fade-in backdrop-blur-sm shadow-sm">
                        {t('msg.edit_mode_active', currentLang)}
                    </div>
                )}

                {displayedCategories.map(cat => {
                    // This will already be filtered by useMemo, but good for safety
                    if (cat.isPrivate && !isLoggedIn) return null;

                    const catBookmarks = getBookmarksForCategory(cat.id);
                    if (!shouldRenderCategory(cat.id)) return null;

                    return (
                        <div key={cat.id} id={cat.id} className="scroll-mt-24 animate-in fade-in duration-500">
                            {/* Category Header with Explicit Click Handler Wrapper */}
                            <div 
                                className={`group flex items-center gap-3 mb-6 border-b border-border/50 pb-2 transition-all 
                                    ${isEditMode 
                                        ? 'cursor-pointer hover:bg-primary/10 hover:border-primary/50 rounded-lg p-2 border border-transparent' 
                                        : ''}
                                `}
                                onClick={(e) => handleCategoryEdit(e, cat)}
                            >
                                <span className="text-3xl">{cat.icon}</span>
                                <h2 className="text-xl font-bold text-text-main flex items-center gap-3">
                                    {cat.name}
                                    {isEditMode && (
                                        <div className="bg-primary/10 p-1.5 rounded-full text-primary">
                                            <Edit2 size={16} />
                                        </div>
                                    )}
                                </h2>
                                {cat.isPrivate && (
                                    <span title="Private Category" className="flex items-center">
                                        <Lock size={18} className="text-amber-500" />
                                    </span>
                                )}
                                <span className="text-sm text-text-muted bg-surface/60 border border-border/50 px-3 py-0.5 rounded-full ml-auto sm:ml-0">
                                    {catBookmarks.length}
                                </span>
                            </div>
                            
                            {/* Use auto-fill with minmax for better responsive scaling */}
                            {catBookmarks.length > 0 ? (
                                <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
                                    {catBookmarks.map(bm => (
                                        <LinkCard 
                                            key={bm.id} 
                                            bookmark={bm} 
                                            showPrivate={true} 
                                            lang={currentLang}
                                            onEdit={(b) => {
                                              if (!ensureLoggedIn()) return;
                                              setEditingBookmark(b);
                                              setIsAddModalOpen(true);
                                            }}
                                            onDelete={handleDeleteBookmark}
                                            onRefresh={handleRefreshBookmark}
                                            isEditMode={isEditMode}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-base text-text-muted italic py-6">
                                    {t('empty.title', currentLang)}
                                </div>
                            )}
                        </div>
                    );
                })}
                
                {/* Empty State */}
                {bookmarks.length === 0 && (
                     <div className="flex flex-col items-center justify-center h-64 text-text-muted">
                        <Folder size={64} className="mb-4 opacity-50" />
                        <p className="text-xl font-medium">{t('empty.start', currentLang)}</p>
                    </div>
                )}
           </div>
        </div>

        {/* Floating Action Bar - Single Column, Expandable */}
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-center gap-3">
            {fabExpanded && (
                <div className="flex flex-col gap-3 animate-in slide-in-from-bottom-5 duration-200 mb-2">
                     {/* Admin / Login */}
                    {!isLoggedIn ? (
                        <button onClick={() => { setIsLoginModalOpen(true); setFabExpanded(false); }} className="w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center text-text-muted hover:text-primary transition-all hover:scale-110" title={t('btn.login', currentLang)}>
                            <LogIn size={20} />
                        </button>
                    ) : (
                        <button onClick={() => { setIsAdminOpen(true); setFabExpanded(false); }} className="w-10 h-10 bg-surface border border-primary rounded-full shadow-lg flex items-center justify-center text-primary transition-all hover:scale-110" title={t('btn.admin', currentLang)}>
                            <User size={20} />
                        </button>
                    )}

                    {/* Language */}
                    <button onClick={toggleLanguage} className="w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center text-text-muted hover:text-primary transition-all hover:scale-110" title={t('lang.select', currentLang)}>
                         <Globe size={20} />
                    </button>

                    {/* Theme */}
                    <button onClick={toggleTheme} className="w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center text-text-muted hover:text-primary transition-all hover:scale-110" title={t('theme.select', currentLang)}>
                        {currentTheme === 'light' ? <Sun size={20} /> : <Moon size={20} />}
                    </button>

                    {/* AI Chat */}
                    <button 
                        onClick={() => { setShowAiChat(!showAiChat); setFabExpanded(false); }}
                        className={`w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 ${showAiChat ? 'text-primary border-primary' : 'text-text-muted hover:text-primary'}`}
                        title={t('btn.ai', currentLang)}
                    >
                        <Sparkles size={20} />
                    </button>

                    {/* Edit Mode Toggle */}
                    <button 
                        onClick={() => {
                          if (!ensureLoggedIn()) return;
                          setIsEditMode(!isEditMode);
                          setFabExpanded(false);
                        }}
                        className={`w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 ${isEditMode ? 'text-primary border-primary' : 'text-text-muted hover:text-primary'}`}
                        title={isEditMode ? t('btn.view_mode', currentLang) : t('btn.edit_mode', currentLang)}
                    >
                         {isEditMode ? <Eye size={20} /> : <Edit2 size={20} />}
                    </button>

                    {/* Add Button - No longer blue background, matches others */}
                    <button 
                        onClick={() => {
                          if (!ensureLoggedIn()) return;
                          setEditingBookmark(undefined);
                          setIsAddModalOpen(true);
                          setFabExpanded(false);
                        }}
                        className="w-10 h-10 bg-surface border border-border rounded-full shadow-lg flex items-center justify-center text-text-muted hover:text-primary transition-all hover:scale-110"
                        title={t('btn.add', currentLang)}
                    >
                        <Plus size={20} />
                    </button>
                </div>
            )}
            
            {/* Toggle FAB */}
            <button 
                onClick={() => setFabExpanded(!fabExpanded)} 
                className={`w-12 h-12 bg-surface border border-border rounded-full shadow-xl flex items-center justify-center text-text-muted hover:text-primary transition-all hover:scale-110 ${fabExpanded ? 'rotate-90' : ''}`} 
                title="Menu"
            >
                {fabExpanded ? <X size={24} /> : <MoreHorizontal size={24} />}
            </button>
        </div>

        {/* AI Chat Drawer */}
        <div className={`
            absolute top-0 right-0 bottom-0 w-full sm:w-96 bg-background/95 backdrop-blur-xl border-l border-border shadow-2xl transform transition-transform duration-300 z-40 flex flex-col
            ${showAiChat ? 'translate-x-0' : 'translate-x-full'}
        `}>
            <div className="p-4 border-b border-border flex justify-between items-center bg-primary/5">
                <h3 className="font-bold text-text-main flex items-center gap-2">
                    <Sparkles size={18} className="text-primary" />
                    {t('ai.chat.title', currentLang)}
                </h3>
                <button onClick={() => setShowAiChat(false)} className="text-text-muted hover:text-text-main">
                    <X size={18} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {aiChatHistory.length === 0 && (
                    <div className="text-center text-text-muted mt-10">
                        <Sparkles size={40} className="mx-auto mb-4 opacity-20" />
                        <p>{t('ai.chat.empty', currentLang)}</p>
                    </div>
                )}
                {aiChatHistory.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                            msg.role === 'user' 
                            ? 'bg-primary text-white rounded-br-none' 
                            : 'bg-surface text-text-main border border-border rounded-bl-none'
                        }`}>
                            {msg.role === 'ai' ? (
                                <Markdown className="markdown-body">
                                    {msg.text}
                                </Markdown>
                            ) : (
                                msg.text
                            )}
                        </div>
                    </div>
                ))}
                {aiThinking && (
                    <div className="flex justify-start">
                        <div className="bg-surface border border-border px-4 py-3 rounded-2xl rounded-bl-none flex gap-1">
                            <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                            <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                            <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
                        </div>
                    </div>
                )}
            </div>

            <form onSubmit={handleAiChatSubmit} className="p-4 border-t border-border bg-background">
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder={t('ai.chat.placeholder', currentLang)}
                        className="w-full bg-surface border border-border rounded-full pl-4 pr-10 py-2.5 text-sm text-text-main focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        value={aiChatInput}
                        onChange={(e) => setAiChatInput(e.target.value)}
                    />
                    <button 
                        type="submit" 
                        disabled={!aiChatInput.trim() || aiThinking}
                        className="absolute right-1.5 top-1.5 p-1.5 bg-primary hover:opacity-90 text-white rounded-full disabled:opacity-50 transition-colors"
                    >
                        <MessageSquare size={14} />
                    </button>
                </div>
            </form>
        </div>
      </main>

      {/* Modals */}
      <AddEditModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSave={handleSaveBookmark}
        initialData={editingBookmark}
        categories={categories}
        onAddCategory={handleAddCategory}
        lang={currentLang}
      />

      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        lang={currentLang}
      />

      <AdminDashboard 
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        authToken={authToken}
        onAuthExpired={handleLogout}
        categories={categories}
        setCategories={setCategories}
        bookmarks={bookmarks}
        setBookmarks={setBookmarks}
        lang={currentLang}
        onLogout={handleLogout}
        onImport={handleImport}
        onEditBookmark={(bm) => {
            setEditingBookmark(bm);
            setIsAddModalOpen(true);
        }}
        bgSettings={bgSettings}
        setBgSettings={setBgSettings}
      />

    </div>
  );
}

export default App;
