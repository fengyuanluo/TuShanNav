
import React, { useState, useRef, useEffect } from 'react';
import { 
  X, LayoutGrid, Bookmark as BookmarkIcon, Shield, User,
  Trash2, Edit2, Plus, Save, Search, LogOut, Database,
  Download, Upload, AlertTriangle, Check, KeyRound, LockKeyhole, Lock,
  Image as ImageIcon, Monitor, Smartphone, Link as LinkIcon, Cpu, Server, Key, List
} from 'lucide-react';
import { Category, Bookmark, Language, BackgroundSettings, AISettings } from '../types';
import { t } from '../services/i18n';
import { StorageService } from '../services/storage';
import { fetchAvailableModels } from '../services/geminiService';
import { ApiService, isApiError } from '../services/api';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string;
  onAuthExpired: () => void;
  categories: Category[];
  setCategories: (cats: Category[]) => void;
  bookmarks: Bookmark[];
  setBookmarks: (bms: Bookmark[]) => void;
  lang: Language;
  onLogout: () => void;
  onImport: (data: { bookmarks: Bookmark[], categories: Category[] }) => void;
  onEditBookmark: (bookmark: Bookmark) => void;
  bgSettings: BackgroundSettings;
  setBgSettings: (settings: BackgroundSettings) => void;
}

type Tab = 'categories' | 'bookmarks' | 'security' | 'data' | 'appearance' | 'ai';

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen, onClose, authToken, onAuthExpired, categories, setCategories, bookmarks, setBookmarks, lang, onLogout, onImport, onEditBookmark, bgSettings, setBgSettings
}) => {
  const [activeTab, setActiveTab] = useState<Tab>('categories');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="bg-background border border-border w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden">
        
        {/* Sidebar / Topbar for Mobile */}
        <div className="w-full md:w-64 bg-sidebar border-b md:border-b-0 md:border-r border-border flex flex-col shrink-0">
          <div className="p-4 md:p-6 border-b border-border flex justify-between items-center">
            <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-violet-500 truncate">
              {t('admin.title', lang)}
            </h2>
            <button onClick={onClose} className="md:hidden text-text-muted hover:text-text-main">
                <X size={24} />
            </button>
          </div>
          
          <nav className="flex-1 p-2 md:p-4 space-x-2 md:space-x-0 space-y-0 md:space-y-2 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto flex md:block scrollbar-hide">
            {[
              { id: 'categories', icon: LayoutGrid, label: t('admin.tab.cats', lang) },
              { id: 'bookmarks', icon: BookmarkIcon, label: t('admin.tab.bookmarks', lang) },
              { id: 'appearance', icon: ImageIcon, label: t('admin.tab.appearance', lang) },
              { id: 'ai', icon: Cpu, label: t('admin.tab.ai', lang) },
              { id: 'data', icon: Database, label: t('admin.tab.data', lang) },
              { id: 'security', icon: Shield, label: t('admin.tab.security', lang) },
            ].map(item => (
                <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as Tab)}
                    className={`flex items-center px-4 py-2 md:py-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap md:w-full
                        ${activeTab === item.id 
                            ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                            : 'text-text-muted hover:bg-surface hover:text-text-main'}`
                    }
                >
                    <item.icon size={18} className="mr-2 md:mr-3 shrink-0" />
                    {item.label}
                </button>
            ))}
          </nav>

          <div className="p-4 border-t border-border hidden md:block">
            <button
              onClick={() => { onLogout(); onClose(); }}
              className="w-full flex items-center px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={18} className="mr-3" />
              {t('btn.logout', lang)}
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-surface/50 min-w-0">
          <div className="h-16 border-b border-border hidden md:flex items-center justify-between px-6 bg-background">
            <h3 className="font-bold text-lg text-text-main">
              {activeTab === 'categories' && t('admin.tab.cats', lang)}
              {activeTab === 'bookmarks' && t('admin.tab.bookmarks', lang)}
              {activeTab === 'data' && t('admin.tab.data', lang)}
              {activeTab === 'security' && t('admin.tab.security', lang)}
              {activeTab === 'appearance' && t('admin.tab.appearance', lang)}
              {activeTab === 'ai' && t('admin.tab.ai', lang)}
            </h3>
            <button onClick={onClose} className="p-2 hover:bg-surface rounded-lg text-text-muted hover:text-text-main">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            {activeTab === 'categories' && (
              <CategoriesManager categories={categories} setCategories={setCategories} bookmarks={bookmarks} lang={lang} />
            )}
            {activeTab === 'bookmarks' && (
              <BookmarksManager 
                bookmarks={bookmarks} 
                setBookmarks={setBookmarks} 
                categories={categories} 
                lang={lang} 
                onEditBookmark={onEditBookmark}
              />
            )}
            {activeTab === 'data' && (
              <DataManager bookmarks={bookmarks} categories={categories} onImport={onImport} lang={lang} />
            )}
            {activeTab === 'security' && (
              <SecurityManager lang={lang} authToken={authToken} onAuthExpired={onAuthExpired} />
            )}
            {activeTab === 'appearance' && (
                <AppearanceManager bgSettings={bgSettings} setBgSettings={setBgSettings} lang={lang} />
            )}
            {activeTab === 'ai' && (
                <AISettingsManager lang={lang} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Sub-Components ---

const AISettingsManager = ({ lang }: { lang: Language }) => {
    const [settings, setSettings] = useState<AISettings>(StorageService.getAISettings());
    const [fetchedModels, setFetchedModels] = useState<string[]>([]);
    const [isLoadingModels, setIsLoadingModels] = useState(false);
    const [msg, setMsg] = useState({ type: '', text: '' });

    const handleSave = () => {
        StorageService.saveAISettings(settings);
        setMsg({ type: 'success', text: t('ai.success', lang) });
        setTimeout(() => setMsg({ type: '', text: '' }), 3000);
    };

    const handleFetchModels = async () => {
        setIsLoadingModels(true);
        setMsg({ type: '', text: '' });
        try {
            const models = await fetchAvailableModels(settings);
            setFetchedModels(models);
            if (models.length > 0 && !models.includes(settings.model)) {
                // optional: auto-select first one if current is invalid, but let's just let user choose
            }
            setMsg({ type: 'success', text: t('ai.fetch_success', lang) });
        } catch (e) {
            console.error(e);
            setMsg({ type: 'error', text: t('ai.fetch_error', lang) });
        } finally {
            setIsLoadingModels(false);
        }
    };

    return (
        <div className="space-y-6 max-w-2xl mx-auto">
            <div className="bg-background border border-border rounded-xl p-6 shadow-sm">
                <h4 className="font-bold text-text-main mb-6 flex items-center gap-2 text-lg">
                    <Cpu size={24} className="text-primary" />
                    {t('ai.settings.title', lang)}
                </h4>
                
                <div className="space-y-5">
                    {/* Provider Selection */}
                    <div>
                        <label className="block text-sm font-medium text-text-muted mb-2">{t('ai.provider', lang)}</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setSettings({...settings, provider: 'gemini'})}
                                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${settings.provider === 'gemini' ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'border-border bg-surface hover:bg-surface/80 text-text-muted'}`}
                            >
                                <span className="font-bold">Google Gemini</span>
                                <span className="text-xs opacity-70 text-center">{t('ai.gemini_desc', lang)}</span>
                            </button>
                            <button
                                onClick={() => setSettings({...settings, provider: 'openai'})}
                                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${settings.provider === 'openai' ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'border-border bg-surface hover:bg-surface/80 text-text-muted'}`}
                            >
                                <span className="font-bold">OpenAI Compatible</span>
                                <span className="text-xs opacity-70 text-center">{t('ai.openai_desc', lang)}</span>
                            </button>
                        </div>
                    </div>

                    {/* Base URL (Only for OpenAI) */}
                    {settings.provider === 'openai' && (
                        <div className="animate-in fade-in slide-in-from-top-2">
                             <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('ai.base_url', lang)}</label>
                             <div className="relative">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                                    <Server size={16} />
                                </div>
                                <input 
                                    type="text" 
                                    className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none" 
                                    value={settings.baseUrl}
                                    onChange={(e) => setSettings({...settings, baseUrl: e.target.value})}
                                    placeholder="https://api.openai.com"
                                />
                             </div>
                        </div>
                    )}

                    {/* API Key */}
                    <div>
                         <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('ai.api_key', lang)}</label>
                         <div className="relative">
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                                <Key size={16} />
                            </div>
                            <input 
                                type="password" 
                                className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none" 
                                value={settings.apiKey}
                                onChange={(e) => setSettings({...settings, apiKey: e.target.value})}
                                placeholder="sk-..."
                            />
                         </div>
                    </div>

                    {/* Model Selection */}
                    <div>
                         <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('ai.model', lang)}</label>
                         <div className="flex gap-2">
                             <div className="relative flex-1">
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                                    <List size={16} />
                                </div>
                                {fetchedModels.length > 0 ? (
                                    <select 
                                        className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none appearance-none"
                                        value={settings.model}
                                        onChange={(e) => setSettings({...settings, model: e.target.value})}
                                    >
                                        <option value="" disabled>Select a model</option>
                                        {fetchedModels.map(m => <option key={m} value={m}>{m}</option>)}
                                    </select>
                                ) : (
                                    <input 
                                        type="text" 
                                        className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none" 
                                        value={settings.model}
                                        onChange={(e) => setSettings({...settings, model: e.target.value})}
                                        placeholder={t('ai.manual_model', lang)}
                                    />
                                )}
                             </div>
                             <button 
                                onClick={handleFetchModels}
                                disabled={isLoadingModels || !settings.apiKey}
                                className="px-4 bg-surface border border-border rounded-xl hover:bg-background text-text-muted hover:text-primary transition-colors disabled:opacity-50"
                                title={t('ai.fetch_models', lang)}
                             >
                                 <Server size={18} className={isLoadingModels ? "animate-pulse" : ""} />
                             </button>
                         </div>
                    </div>

                    {msg.text && (
                        <div className={`text-sm p-3 rounded-xl flex items-center gap-2 ${msg.type === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>
                            {msg.type === 'error' ? <AlertTriangle size={16}/> : <Check size={16}/>}
                            {msg.text}
                        </div>
                    )}

                    <button 
                        onClick={handleSave} 
                        className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
                    >
                        {t('ai.save', lang)}
                    </button>
                </div>
            </div>
        </div>
    );
};

const AppearanceManager = ({ bgSettings, setBgSettings, lang }: any) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleTypeChange = (type: 'none' | 'bing' | 'custom') => {
        setBgSettings({ ...bgSettings, type });
    };

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setBgSettings({ ...bgSettings, customUrl: e.target.value });
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            setBgSettings({ ...bgSettings, type: 'custom', customUrl: base64String });
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="space-y-6">
            <div className="bg-background border border-border rounded-xl p-6">
                <h4 className="font-bold text-text-main mb-4 flex items-center gap-2">
                    <ImageIcon size={20} className="text-primary" />
                    {t('bg.title', lang)}
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <button 
                        onClick={() => handleTypeChange('none')}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${bgSettings.type === 'none' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-surface hover:bg-surface/80 text-text-muted'}`}
                    >
                        <div className="w-10 h-10 rounded-full border border-current flex items-center justify-center">
                            <X size={20} />
                        </div>
                        <span className="font-medium">{t('bg.none', lang)}</span>
                    </button>
                    
                    <button 
                        onClick={() => handleTypeChange('bing')}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${bgSettings.type === 'bing' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-surface hover:bg-surface/80 text-text-muted'}`}
                    >
                        <div className="w-10 h-10 rounded-full border border-current flex items-center justify-center">
                            <Monitor size={20} />
                        </div>
                        <span className="font-medium">{t('bg.bing', lang)}</span>
                    </button>

                    <button 
                        onClick={() => handleTypeChange('custom')}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${bgSettings.type === 'custom' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-surface hover:bg-surface/80 text-text-muted'}`}
                    >
                        <div className="w-10 h-10 rounded-full border border-current flex items-center justify-center">
                            <Upload size={20} />
                        </div>
                        <span className="font-medium">{t('bg.custom', lang)}</span>
                    </button>
                </div>

                {bgSettings.type === 'custom' && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                        <div>
                            <label className="block text-sm font-medium text-text-muted mb-2">{t('bg.url', lang)}</label>
                            <div className="flex gap-2">
                                <input 
                                    type="text" 
                                    value={bgSettings.customUrl || ''} 
                                    onChange={handleUrlChange}
                                    className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-text-main focus:border-primary outline-none"
                                    placeholder="https://..."
                                />
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                            <div className="h-px bg-border flex-1" />
                            <span className="text-xs text-text-muted">OR</span>
                            <div className="h-px bg-border flex-1" />
                        </div>

                        <div>
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full py-2 bg-surface border border-border rounded-lg text-text-main hover:bg-background transition-colors flex items-center justify-center gap-2"
                            >
                                <Upload size={16} /> {t('bg.upload_btn', lang)}
                            </button>
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept="image/*"
                                onChange={handleFileUpload}
                            />
                        </div>

                        {bgSettings.customUrl && (
                            <div className="mt-4 h-48 rounded-xl overflow-hidden border border-border relative bg-black/5">
                                <img src={bgSettings.customUrl} className="w-full h-full object-cover" alt={t('bg.preview', lang)} />
                            </div>
                        )}
                    </div>
                )}

                {bgSettings.type === 'bing' && (
                    <div className="p-4 bg-primary/5 border border-primary/10 rounded-lg text-sm text-text-main animate-in fade-in">
                        <p>{t('bg.bing_desc', lang)}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const CategoriesManager = ({ categories, setCategories, bookmarks, lang }: any) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editPrivate, setEditPrivate] = useState(false);
  
  const handleAdd = () => {
    const newId = `cat_${Date.now()}`;
    setCategories([...categories, { id: newId, name: 'New Category', icon: '📂', isPrivate: false }]);
    setEditingId(newId);
    setEditName('New Category');
    setEditIcon('📂');
    setEditPrivate(false);
  };

  const handleSave = (id: string) => {
    setCategories(categories.map((c: Category) => 
      c.id === id ? { ...c, name: editName, icon: editIcon, isPrivate: editPrivate } : c
    ));
    setEditingId(null);
  };

  // Improved Delete Handler
  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop event bubbling
    if (window.confirm(t('cat.delete_confirm', lang))) {
      const updatedCategories = categories.filter((c: Category) => c.id !== id);
      setCategories(updatedCategories);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={handleAdd} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">
        <Plus size={16} /> {t('cat.add', lang)}
      </button>

      <div className="bg-background border border-border rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface text-text-muted font-medium">
            <tr>
              <th className="px-4 py-3 w-16 text-center">{t('cat.icon', lang)}</th>
              <th className="px-4 py-3">{t('cat.name', lang)}</th>
              <th className="px-4 py-3 w-20 text-center">{t('form.private', lang)}</th>
              <th className="px-4 py-3 w-24 text-center">{t('cat.count', lang)}</th>
              <th className="px-4 py-3 w-32 text-right">{t('cat.actions', lang)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((cat: Category) => (
              <tr key={cat.id} className="hover:bg-surface/50 transition-colors">
                <td className="px-4 py-3 text-center text-lg">
                  {editingId === cat.id ? (
                    <input 
                      value={editIcon} 
                      onChange={e => setEditIcon(e.target.value)}
                      className="w-10 text-center bg-surface border border-border rounded p-1 focus:border-primary outline-none"
                    />
                  ) : cat.icon}
                </td>
                <td className="px-4 py-3 font-medium text-text-main">
                  {editingId === cat.id ? (
                    <input 
                      value={editName} 
                      onChange={e => setEditName(e.target.value)}
                      className="w-full bg-surface border border-border rounded px-2 py-1 focus:border-primary outline-none"
                      autoFocus
                    />
                  ) : cat.name}
                </td>
                <td className="px-4 py-3 text-center">
                    {editingId === cat.id ? (
                        <input 
                            type="checkbox"
                            checked={editPrivate}
                            onChange={e => setEditPrivate(e.target.checked)}
                            className="accent-primary w-4 h-4"
                        />
                    ) : (
                        cat.isPrivate ? <Shield size={16} className="text-amber-500 mx-auto" /> : <span className="text-text-muted">-</span>
                    )}
                </td>
                <td className="px-4 py-3 text-center text-text-muted">
                  {bookmarks.filter((b: Bookmark) => b.categoryId === cat.id).length}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {editingId === cat.id ? (
                      <button onClick={() => handleSave(cat.id)} className="p-1.5 text-green-500 hover:bg-green-500/10 rounded">
                        <Save size={16} />
                      </button>
                    ) : (
                      <button onClick={() => { setEditingId(cat.id); setEditName(cat.name); setEditIcon(cat.icon); setEditPrivate(!!cat.isPrivate); }} className="p-1.5 text-blue-500 hover:bg-blue-500/10 rounded">
                        <Edit2 size={16} />
                      </button>
                    )}
                    <button 
                        onClick={(e) => handleDelete(cat.id, e)} 
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                        title="Delete Category"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const BookmarksManager = ({ bookmarks, setBookmarks, categories, lang, onEditBookmark }: any) => {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  
  const filtered = bookmarks.filter((b: Bookmark) => {
    const matchSearch = b.title.toLowerCase().includes(search.toLowerCase()) || 
                        b.url.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === 'all' || b.categoryId === filterCat;
    return matchSearch && matchCat;
  });

  const handleDelete = (id: string) => {
    if (confirm(t('msg.delete_confirm', lang))) {
      setBookmarks(bookmarks.filter((b: Bookmark) => b.id !== id));
    }
  };

  const getCatName = (id: string) => categories.find((c: Category) => c.id === id)?.name || id;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
            <input 
              type="text" 
              placeholder={t('search.placeholder', lang)}
              className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2 text-sm text-text-main focus:border-primary outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select 
            className="w-full sm:w-48 bg-background border border-border rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary outline-none"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
          >
              <option value="all">{t('cat.all', lang)}</option>
              {categories.map((c: Category) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
              ))}
          </select>
      </div>

      <div className="bg-background border border-border rounded-xl overflow-hidden shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface text-text-muted font-medium">
            <tr>
              <th className="px-4 py-3 w-12 text-center">#</th>
              <th className="px-4 py-3">{t('bm.table.title', lang)}</th>
              <th className="px-4 py-3 hidden sm:table-cell">{t('form.category', lang)}</th>
              <th className="px-4 py-3 w-20 text-center">{t('form.private', lang)}</th>
              <th className="px-4 py-3 w-24 text-right">{t('cat.actions', lang)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((bm: Bookmark, idx: number) => (
              <tr 
                key={bm.id} 
                className="hover:bg-surface/50 transition-colors cursor-pointer group"
                onDoubleClick={() => onEditBookmark(bm)}
                title={t('bm.hint.edit', lang)}
              >
                 <td className="px-4 py-3 text-center text-text-muted">{idx + 1}</td>
                 <td className="px-4 py-3">
                   <div className="font-medium text-text-main truncate max-w-[150px] sm:max-w-[200px]">{bm.title}</div>
                   <div className="text-xs text-text-muted truncate max-w-[150px] sm:max-w-[200px]">{bm.url}</div>
                 </td>
                 <td className="px-4 py-3 text-text-muted hidden sm:table-cell">{getCatName(bm.categoryId)}</td>
                 <td className="px-4 py-3 text-center">
                    {bm.isPrivate ? <Shield size={14} className="mx-auto text-amber-500" /> : '-'}
                 </td>
                 <td className="px-4 py-3 text-right">
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleDelete(bm.id); }} 
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={16} />
                    </button>
                 </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-muted text-center italic">{t('bm.hint.edit', lang)}</p>
    </div>
  );
};

const DataManager = ({ bookmarks, categories, onImport, lang }: any) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [msg, setMsg] = useState<{type: 'error'|'success', text: string} | null>(null);

    // Export Logic
    const handleExport = () => {
        try {
            const now = Math.floor(Date.now() / 1000);
            let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file.
     It will be read and overwritten.
     DO NOT EDIT! -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;
            categories.forEach((cat: Category) => {
                html += `    <DT><H3 ADD_DATE="${now}" LAST_MODIFIED="${now}">${cat.name}</H3>\n`;
                html += `    <DL><p>\n`;
                const catBookmarks = bookmarks.filter((b: Bookmark) => b.categoryId === cat.id);
                catBookmarks.forEach((b: Bookmark) => {
                    const date = Math.floor((b.createdAt || Date.now()) / 1000);
                    const iconAttr = b.icon && b.icon.length > 5 ? ` ICON="${b.icon}"` : ``; 
                    html += `        <DT><A HREF="${b.url}" ADD_DATE="${date}"${iconAttr}>${b.title}</A>\n`;
                });
                html += `    </DL><p>\n`;
            });
            html += `</DL><p>`;

            const blob = new Blob([html], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `nexus_bookmarks_${new Date().toISOString().split('T')[0]}.html`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setMsg({ type: 'success', text: "Export successful!" });
        } catch (e) {
            setMsg({ type: 'error', text: "Export failed." });
        }
    };

    // Import Logic
    const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const html = event.target?.result as string;
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, "text/html");
                const newCategories: Category[] = [];
                const newBookmarks: Bookmark[] = [];
                
                const getCategoryId = (name: string) => {
                    const normalizedName = name.trim().toLowerCase();
                    const existing = categories.find((c: Category) => c.name.toLowerCase() === normalizedName);
                    if (existing) return existing.id;
                    const newlyCreated = newCategories.find(c => c.name.toLowerCase() === normalizedName);
                    if (newlyCreated) return newlyCreated.id;
                    const newId = `cat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
                    newCategories.push({ id: newId, name: name.trim(), icon: '📂' });
                    return newId;
                };

                const h3Elements = doc.querySelectorAll('h3');
                if (h3Elements.length === 0) {
                     const links = doc.querySelectorAll('a');
                     if(links.length > 0) {
                         const defId = getCategoryId('Imported');
                         links.forEach(a => newBookmarks.push(parseLink(a, defId)));
                     } else { throw new Error("No bookmarks found"); }
                } else {
                    h3Elements.forEach(h3 => {
                        const catId = getCategoryId(h3.textContent?.trim() || 'Uncategorized');
                        // Simplistic parsing finding next DL
                        let next = h3.nextElementSibling;
                        while(next && next.tagName !== 'DL' && next.tagName !== 'H3') next = next.nextElementSibling;
                        // Also check parent DT wrapper structure common in Chrome exports
                        if (!next && h3.parentElement?.tagName === 'DT') {
                             next = h3.parentElement.querySelector('dl') || h3.parentElement.nextElementSibling; 
                        }
                        
                        if (next && next.tagName === 'DL') {
                            next.querySelectorAll('a').forEach(a => {
                                // Simplified: if closer DL is this one, take it
                                if (a.closest('dl') === next) newBookmarks.push(parseLink(a, catId));
                            });
                        }
                    });
                }

                if (newBookmarks.length > 0) {
                    onImport({ bookmarks: newBookmarks, categories: newCategories });
                    setMsg({ type: 'success', text: t('import.success', lang, { count: newBookmarks.length }) });
                } else {
                    setMsg({ type: 'error', text: "No bookmarks found in file." });
                }
            } catch (err) {
                setMsg({ type: 'error', text: "Parse error." });
            }
            if (fileInputRef.current) fileInputRef.current.value = '';
        };
        reader.readAsText(file);
    };

    const parseLink = (a: HTMLAnchorElement, catId: string): Bookmark => ({
        id: `bm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: a.textContent?.trim() || a.href,
        url: a.href,
        categoryId: catId,
        isPrivate: false,
        createdAt: parseInt(a.getAttribute('add_date') || '0') * 1000 || Date.now(),
        icon: a.getAttribute('icon') || undefined,
        description: ''
    });

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
             <div className="bg-background border border-border p-6 rounded-2xl flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-16 h-16 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mb-4">
                    <Download size={32} />
                </div>
                <h3 className="text-lg font-bold text-text-main mb-2">{t('export.title', lang)}</h3>
                <p className="text-sm text-text-muted mb-6 px-4">{t('export.desc', lang)}</p>
                <button onClick={handleExport} className="mt-auto w-full bg-surface border border-border hover:bg-background text-text-main py-2.5 rounded-lg text-sm font-medium transition-colors">
                    {t('export.btn', lang)}
                </button>
             </div>

             <div className="bg-background border border-border p-6 rounded-2xl flex flex-col items-center text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-4">
                    <Upload size={32} />
                </div>
                <h3 className="text-lg font-bold text-text-main mb-2">{t('import.title', lang)}</h3>
                <p className="text-sm text-text-muted mb-6 px-4">{t('import.desc', lang)}</p>
                <button onClick={() => fileInputRef.current?.click()} className="mt-auto w-full bg-emerald-500 text-white hover:opacity-90 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-500/20">
                    {t('import.btn', lang)}
                </button>
                <input type="file" accept=".html,.htm" ref={fileInputRef} className="hidden" onChange={handleImportFile} />
             </div>

             {msg && (
                 <div className={`col-span-full p-4 rounded-xl flex items-center gap-3 ${msg.type === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>
                     {msg.type === 'error' ? <AlertTriangle size={20} /> : <Check size={20} />}
                     {msg.text}
                 </div>
             )}
        </div>
    );
};

const SecurityManager = ({ lang, authToken, onAuthExpired }: { lang: Language; authToken: string; onAuthExpired: () => void }) => {
  const [currentUsername, setCurrentUsername] = useState(StorageService.getAuthUsername());
  const [newUsername, setNewUsername] = useState('');
  const [usernameMsg, setUsernameMsg] = useState({ type: '', text: '' });
  const [usernameLoading, setUsernameLoading] = useState(false);

  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  const [pwdLoading, setPwdLoading] = useState(false);

  useEffect(() => {
    setCurrentUsername(StorageService.getAuthUsername());
  }, [authToken]);

  const handleUsernameUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) {
      setUsernameMsg({ type: 'error', text: t('sec.username_empty', lang) });
      return;
    }
    if (!authToken) {
      onAuthExpired();
      return;
    }
    setUsernameLoading(true);
    setUsernameMsg({ type: '', text: '' });
    try {
      await ApiService.changeUsername(newUsername.trim(), authToken);
      StorageService.saveAuthUsername(newUsername.trim());
      setCurrentUsername(newUsername.trim());
      setNewUsername('');
      setUsernameMsg({ type: 'success', text: t('sec.username_success', lang) });
    } catch (err) {
      if (isApiError(err) && err.status === 401) {
        onAuthExpired();
        return;
      }
      setUsernameMsg({ type: 'error', text: t('sec.username_error', lang) });
    } finally {
      setUsernameLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setPwdMsg({ type: 'error', text: t('sec.mismatch', lang) });
      return;
    }
    if (newPwd.length < 4) {
      setPwdMsg({ type: 'error', text: t('sec.short', lang) });
      return;
    }
    if (!authToken) {
      onAuthExpired();
      return;
    }
    setPwdLoading(true);
    setPwdMsg({ type: '', text: '' });
    try {
      await ApiService.changePassword(oldPwd, newPwd, authToken);
      setPwdMsg({ type: 'success', text: t('sec.success', lang) });
      setOldPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err) {
      if (isApiError(err) && err.status === 401) {
        onAuthExpired();
        return;
      }
      setPwdMsg({ type: 'error', text: t('sec.wrong', lang) });
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="h-full">
      <div className="w-full h-full bg-background border border-border p-8 rounded-2xl shadow-lg flex flex-col gap-6">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">
            <LockKeyhole size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-main">{t('admin.tab.security', lang)}</h3>
            <p className="text-xs text-text-muted">{t('admin.desc.secure', lang)}</p>
          </div>
        </div>

        <form onSubmit={handleUsernameUpdate} className="space-y-4">
          <div className="text-sm text-text-muted">{t('sec.current_username', lang)}: {currentUsername || '-'}</div>
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('sec.new_username', lang)}</label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                <User size={16} />
              </div>
              <input
                type="text"
                className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
              />
            </div>
          </div>
          {usernameMsg.text && (
            <div className={`text-sm p-3 rounded-xl flex items-center gap-2 ${usernameMsg.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
              {usernameMsg.type === 'error' ? <AlertTriangle size={16}/> : <Check size={16}/>}
              {usernameMsg.text}
            </div>
          )}
          <button type="submit" disabled={usernameLoading} className="w-full bg-surface border border-border text-text-main py-2.5 rounded-xl font-medium hover:bg-background transition-all">
            {t('sec.username_save', lang)}
          </button>
        </form>

        <div className="h-px bg-border" />

        <form onSubmit={handleUpdate} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('sec.old_pwd', lang)}</label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                <KeyRound size={16} />
              </div>
              <input
                type="password"
                required
                className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                value={oldPwd}
                onChange={e => setOldPwd(e.target.value)}
                placeholder="••••••"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('sec.new_pwd', lang)}</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                  <Lock size={16} />
                </div>
                <input
                  type="password"
                  required
                  className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-muted mb-1.5 ml-1">{t('sec.confirm_pwd', lang)}</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                  <Check size={16} />
                </div>
                <input
                  type="password"
                  required
                  className="w-full bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-text-main focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                />
              </div>
            </div>
          </div>

          {pwdMsg.text && (
            <div className={`text-sm p-3 rounded-xl flex items-center gap-2 ${pwdMsg.type === 'error' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
              {pwdMsg.type === 'error' ? <AlertTriangle size={16}/> : <Check size={16}/>}
              {pwdMsg.text}
            </div>
          )}

          <button type="submit" disabled={pwdLoading} className="w-full bg-primary text-white py-2.5 rounded-xl font-medium hover:opacity-90 transition-all shadow-lg shadow-primary/20">
            {t('sec.save', lang)}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminDashboard;
