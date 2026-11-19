import React, { useState, useEffect } from 'react';
import { Bookmark, Category, Language } from '../types';
import { X, Loader2, Save, Globe, Sparkles } from 'lucide-react';
import { fetchUrlMetadata } from '../services/scraperService';
import { suggestBookmarkMetadata } from '../services/geminiService';
import { t } from '../services/i18n';

interface AddEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => void;
  initialData?: Bookmark;
  categories: Category[];
  onAddCategory: (name: string) => string;
  lang: Language;
}

const AddEditModal: React.FC<AddEditModalProps> = ({ 
  isOpen, onClose, onSave, initialData, categories, onAddCategory, lang
}) => {
  const [formData, setFormData] = useState({
    title: '',
    url: '',
    description: '',
    categoryId: categories[0]?.id || '',
    isPrivate: false,
    icon: '🔗'
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title,
        url: initialData.url,
        description: initialData.description || '',
        categoryId: initialData.categoryId,
        isPrivate: initialData.isPrivate,
        icon: initialData.icon || '🔗'
      });
    } else {
      setFormData({
        title: '',
        url: '',
        description: '',
        categoryId: categories[0]?.id || '',
        isPrivate: false,
        icon: '🔗'
      });
    }
  }, [initialData, isOpen, categories]);

  if (!isOpen) return null;

  // Standard Scraper Fetch
  const handleAutoFill = async () => {
    if (!formData.url) return;
    setIsLoading(true);
    try {
      const metadata = await fetchUrlMetadata(formData.url);
      
      setFormData(prev => ({
        ...prev,
        title: metadata.title || prev.title,
        description: metadata.description || prev.description,
        icon: metadata.icon || prev.icon
      }));
    } catch (e) {
      alert("Could not fetch website details automatically.");
    } finally {
      setIsLoading(false);
    }
  };

  // AI Smart Fetch
  const handleAiAutoFill = async () => {
    if (!formData.url) return;
    setIsLoading(true);
    try {
      const suggestion = await suggestBookmarkMetadata(formData.url, categories);
      setFormData(prev => ({
        ...prev,
        title: suggestion.title,
        description: suggestion.description,
        categoryId: categories.find(c => c.id === suggestion.categoryId)?.id || prev.categoryId,
        icon: suggestion.icon || prev.icon
      }));
    } catch (e) {
      alert("AI analysis failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-border w-full max-w-md rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-bold text-text-main">
            {initialData ? t('modal.edit.title', lang) : t('modal.add.title', lang)}
          </h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-main transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
           <form id="bookmarkForm" onSubmit={handleSubmit} className="space-y-4">
             <div>
               <label className="block text-sm font-medium text-text-muted mb-1">{t('form.url', lang)}</label>
               <div className="flex gap-2">
                 <input 
                   required
                   type="url" 
                   className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary transition-colors"
                   value={formData.url}
                   onChange={(e) => setFormData({...formData, url: e.target.value})}
                 />
                 <button 
                   type="button"
                   onClick={handleAutoFill}
                   disabled={isLoading || !formData.url}
                   className="bg-surface hover:bg-background border border-border text-text-main px-3 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium"
                   title="Standard Fetch"
                 >
                   {isLoading ? <Loader2 size={16} className="animate-spin"/> : <Globe size={16} />}
                   Get
                 </button>
                 <button 
                   type="button"
                   onClick={handleAiAutoFill}
                   disabled={isLoading || !formData.url}
                   className="bg-primary hover:opacity-90 text-white px-3 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium"
                   title="AI Smart Fetch"
                 >
                   {isLoading ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16} />}
                   AI
                 </button>
               </div>
             </div>
             
             <div className="grid grid-cols-4 gap-4">
                <div className="col-span-3">
                    <label className="block text-sm font-medium text-text-muted mb-1">{t('form.title', lang)}</label>
                    <input 
                        required
                        type="text" 
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary transition-colors"
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                    />
                </div>
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-text-muted mb-1">{t('form.icon', lang)}</label>
                    <input 
                        type="text" 
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-center text-text-main focus:outline-none focus:border-primary transition-colors"
                        value={formData.icon}
                        maxLength={2} // Keeps emoji or short text
                        placeholder="🔗"
                        onChange={(e) => setFormData({...formData, icon: e.target.value})}
                    />
                </div>
             </div>

             <div>
               <label className="block text-sm font-medium text-text-muted mb-1">{t('form.desc', lang)}</label>
               <textarea 
                 rows={2}
                 className="w-full bg-background border border-border rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary transition-colors resize-none"
                 value={formData.description}
                 onChange={(e) => setFormData({...formData, description: e.target.value})}
               />
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-text-muted mb-1">{t('form.category', lang)}</label>
                   <select 
                     className="w-full bg-background border border-border rounded-lg px-3 py-2 text-text-main focus:outline-none focus:border-primary transition-colors"
                     value={formData.categoryId}
                     onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                   >
                     {categories.map(c => (
                       <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                     ))}
                   </select>
                </div>
                <div className="flex items-end mb-2">
                    <label className="flex items-center gap-3 cursor-pointer group">
                        <div className={`w-12 h-6 rounded-full p-1 transition-colors ${formData.isPrivate ? 'bg-amber-600' : 'bg-background border border-border'}`}>
                            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${formData.isPrivate ? 'translate-x-6' : 'translate-x-0'}`} />
                        </div>
                        <span className={`text-sm font-medium ${formData.isPrivate ? 'text-amber-500' : 'text-text-muted'}`}>
                            {formData.isPrivate ? t('form.private', lang) : t('form.public', lang)}
                        </span>
                        <input 
                            type="checkbox" 
                            className="hidden" 
                            checked={formData.isPrivate}
                            onChange={(e) => setFormData({...formData, isPrivate: e.target.checked})}
                        />
                    </label>
                </div>
             </div>
           </form>
        </div>

        <div className="p-4 border-t border-border flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-text-muted hover:text-text-main text-sm font-medium transition-colors"
          >
            {t('btn.cancel', lang)}
          </button>
          <button 
            type="submit"
            form="bookmarkForm"
            className="bg-primary hover:opacity-90 text-white px-6 py-2 rounded-lg text-sm font-medium shadow-lg shadow-primary/20 flex items-center gap-2 transition-all"
          >
            <Save size={16} />
            {t('btn.save', lang)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddEditModal;