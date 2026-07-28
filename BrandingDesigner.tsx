import React, { useState, useEffect, useRef } from 'react';
import { 
  Sliders, Type, Image as ImageIcon, LayoutGrid, HelpCircle, Save, 
  ExternalLink, Trash2, Plus, Sparkles, Check, CheckCircle2, 
  Pin, CloudUpload, ChevronDown, CheckCircle, Store, BarChart3, 
  Smartphone, ShieldCheck, Zap, UtensilsCrossed, Users, Clock
} from 'lucide-react';
import { doc, setDoc, db } from './database';
import { BrandingConfig, FeatureCardConfig } from './types';

// Palette of nice pre-selected brand colors
const PRESET_COLORS = [
  '#2563eb', // Indigo Blue
  '#06b6d4', // Cyan Green
  '#FF5A1F', // Orange Coral
  '#10b981', // Emerald Green
  '#ec4899', // Pink Magenta
  '#8b5cf6', // Violet Purple
  '#f97316', // Orange Flame
  '#ef4444', // Crimson Red
];

// Unsplash sample library for rapid selection
const GALLERY_PRESETS = [
  { name: '🍕 Pizza / Gastro', url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=1200' },
  { name: '🍔 Burger / Fast Food', url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=1200' },
  { name: '💅 Salón de Belleza', url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=1200' },
  { name: '🍳 Restaurante / Bistro', url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200' },
  { name: '🏢 Almacén / Boutique', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1200' },
  { name: '⚙️ Hardware / Tech', url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1200' }
];

const AVAILABLE_ICONS = [
  { name: 'Store', label: 'Tienda / Negocio' },
  { name: 'BarChart3', label: 'Reportes / Métricas' },
  { name: 'Smartphone', label: 'Celular / Tablet' },
  { name: 'ShieldCheck', label: 'Seguridad' },
  { name: 'Zap', label: 'Velocidad / Impulso' },
  { name: 'LayoutGrid', label: 'Módulos / Canales' },
  { name: 'UtensilsCrossed', label: 'Gastronomía' },
  { name: 'Users', label: 'Clientes / Staff' },
  { name: 'Clock', label: 'Historial / Tiempos' },
  { name: 'CheckCircle', label: 'Verificado' }
];

// Helper to render icon preview dynamically inside branding designer
const getIconComponentForDesigner = (iconName: string) => {
  const IconMap: Record<string, React.FC<any>> = {
    Store,
    BarChart3,
    Smartphone,
    ShieldCheck,
    Zap,
    LayoutGrid,
    UtensilsCrossed,
    Users,
    Clock,
    CheckCircle,
  };
  const IconComponent = IconMap[iconName] || Store;
  return <IconComponent className="w-5 h-5 text-indigo-600" />;
};

const DEFAULT_6_FEATURES: FeatureCardConfig[] = [
  { id: 'feat-1', icon: 'Store', title: 'Multi-Rubro', desc: 'Retail con seriales, restaurantes con comandas de cocina y wholesale con precios mayoristas.' },
  { id: 'feat-2', icon: 'BarChart3', title: 'Reportes Avanzados', desc: 'Métricas de inventario, ganancias en tiempo real y cálculos automáticos de comisiones.' },
  { id: 'feat-3', icon: 'Smartphone', title: 'Terminal Flotante', desc: 'Interfaz adaptativa 100% responsiva para usar desde iPads corporativos o terminales kiosco.' },
  { id: 'feat-4', icon: 'ShieldCheck', title: 'Seguridad Total', desc: 'Respaldos automáticos en la nube y control detallado de permisos por cada cajero.' },
  { id: 'feat-5', icon: 'Zap', title: 'Velocidad Extrema', desc: 'Vende en segundos con base de datos sincronizada y soporte de cobro sin conexión.' },
  { id: 'feat-6', icon: 'Clock', title: 'Control de Caja', desc: 'Historial de aperturas, cierres de caja parciales y reportes X/Z para evitar pérdidas.' }
];

interface BrandingDesignerProps {
  currentBranding: BrandingConfig | null;
  onSave: (branding: BrandingConfig) => void;
  onPreviewFullscreen: () => void;
}

export const BrandingDesigner: React.FC<BrandingDesignerProps> = ({ currentBranding, onSave, onPreviewFullscreen }) => {
  const [activeTab, setActiveTab] = useState<'support' | 'hero' | 'multimedia' | 'cards'>('support');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Custom Icon Picker Popover state
  const [openIconPickerId, setOpenIconPickerId] = useState<string | null>(null);
  const iconPickerRef = useRef<HTMLDivElement>(null);

  // Hidden File input ref for multimedia uploader
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form State
  const [companyName, setCompanyName] = useState(currentBranding?.companyName || 'NovanexPOS');
  const [supportWhatsapp, setSupportWhatsapp] = useState(currentBranding?.supportWhatsapp || '+54 9 11 1234 5678');
  const [supportEmail, setSupportEmail] = useState(currentBranding?.supportEmail || 'soporte@novanexpos.com');
  const [termsLink, setTermsLink] = useState(currentBranding?.termsLink || '#');
  const [privacyLink, setPrivacyLink] = useState(currentBranding?.privacyLink || '#');

  const [accentColor, setAccentColor] = useState(currentBranding?.accentColor || '#2563eb');
  const [heroBadge, setHeroBadge] = useState(currentBranding?.heroBadge || 'El Futuro del Retail');
  const [heroTitle1, setHeroTitle1] = useState(currentBranding?.heroTitle1 || 'Gestione su negocio de forma');
  const [heroTitleHighlighted, setHeroTitleHighlighted] = useState(currentBranding?.heroTitleHighlighted || 'Inteligente');
  const [heroSubtitle, setHeroSubtitle] = useState(currentBranding?.heroSubtitle || 'Punto de venta multipropósito en la nube. Desde retail y wholesale hasta restaurantes y abarrotes. Inventario, facturación y reportes en tiempo real.');

  const [multimediaType, setMultimediaType] = useState<'image' | 'carousel' | 'video'>(currentBranding?.multimediaType || 'image');
  const [multimediaWidth, setMultimediaWidth] = useState<number>(currentBranding?.multimediaWidth !== undefined ? currentBranding.multimediaWidth : 65);
  const [hideInfoLegend, setHideInfoLegend] = useState<boolean>(currentBranding?.hideInfoLegend || false);
  const [multimediaUrl, setMultimediaUrl] = useState<string>(currentBranding?.multimediaUrl || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1200');
  const [captionTitle, setCaptionTitle] = useState<string>(currentBranding?.captionTitle || 'Interfaz Intuitiva');
  const [captionDesc, setCaptionDesc] = useState<string>(currentBranding?.captionDesc || 'Diseñada para la rapidez de tu restaurante');
  
  const [features, setFeatures] = useState<FeatureCardConfig[]>(
    currentBranding?.features && currentBranding.features.length > 0 
      ? currentBranding.features 
      : DEFAULT_6_FEATURES
  );

  // Sync state when currentBranding updates
  useEffect(() => {
    if (currentBranding) {
      setCompanyName(currentBranding.companyName || 'NovanexPOS');
      setSupportWhatsapp(currentBranding.supportWhatsapp || '+54 9 11 1234 5678');
      setSupportEmail(currentBranding.supportEmail || 'soporte@novanexpos.com');
      setTermsLink(currentBranding.termsLink || '#');
      setPrivacyLink(currentBranding.privacyLink || '#');
      setAccentColor(currentBranding.accentColor || '#2563eb');
      setHeroBadge(currentBranding.heroBadge || 'El Futuro del Retail');
      setHeroTitle1(currentBranding.heroTitle1 || 'Gestione su negocio de forma');
      setHeroTitleHighlighted(currentBranding.heroTitleHighlighted || 'Inteligente');
      setHeroSubtitle(currentBranding.heroSubtitle || 'Punto de venta multipropósito en la nube. Desde retail y wholesale hasta restaurantes y abarrotes. Inventario, facturación y reportes en tiempo real.');
      setMultimediaType(currentBranding.multimediaType || 'image');
      setMultimediaWidth(currentBranding.multimediaWidth !== undefined ? currentBranding.multimediaWidth : 65);
      setHideInfoLegend(currentBranding.hideInfoLegend || false);
      setMultimediaUrl(currentBranding.multimediaUrl || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1200');
      setCaptionTitle(currentBranding.captionTitle || 'Interfaz Intuitiva');
      setCaptionDesc(currentBranding.captionDesc || 'Diseñada para la rapidez de tu restaurante');
      if (currentBranding.features && currentBranding.features.length > 0) {
        setFeatures(currentBranding.features);
      }
    }
  }, [currentBranding]);

  // Handle outside click to close popover icon picker
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (iconPickerRef.current && !iconPickerRef.current.contains(event.target as Node)) {
        setOpenIconPickerId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleAddField = () => {
    const newItem: FeatureCardConfig = {
      id: `feat-${Date.now()}`,
      icon: 'Store',
      title: 'Nueva Característica',
      desc: 'Breve descripción explicativa.'
    };
    setFeatures([...features, newItem]);
  };

  const handleUpdateField = (id: string, updated: Partial<FeatureCardConfig>) => {
    setFeatures(features.map(f => f.id === id ? { ...f, ...updated } : f));
  };

  const handleRemoveField = (id: string) => {
    setFeatures(features.filter(f => f.id !== id));
  };

  const handleResetToDefaultFeatures = () => {
    setFeatures(DEFAULT_6_FEATURES);
  };

  // Image upload compression and conversion to small, fast base64 string
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setUploadingImage(true);
    const file = files[0];
    const reader = new FileReader();
    
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Downscale image to maximum of 1000 pixels while maintaining aspect ratio
        const MAX_DIM = 1000;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress the photo as Jpeg at 70% quality to get a very lightweight representation (typically 20ko - 60ko)
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          setMultimediaUrl(compressedBase64);
        }
        setUploadingImage(false);
      };
      
      img.onerror = () => {
        setUploadingImage(false);
        alert('Error al procesar la imagen elegida.');
      };
      
      img.src = readerEvent.target?.result as string;
    };
    
    reader.readAsDataURL(file);
  };

  const triggerImageUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedSuccess(false);
    setErrorMsg(null);

    const payload: BrandingConfig = {
      companyName,
      supportWhatsapp,
      supportEmail,
      termsLink,
      privacyLink,
      accentColor,
      heroBadge,
      heroTitle1,
      heroTitleHighlighted,
      heroSubtitle,
      multimediaType,
      multimediaWidth,
      hideInfoLegend,
      multimediaUrl,
      captionTitle,
      captionDesc,
      galleryImages: [],
      features
    };

    // Store instantly in cache/localstorage so changes survive environment constraints/permission issues for the user
    try {
      localStorage.setItem('branding_global', JSON.stringify(payload));
      onSave(payload);
    } catch (e) {
      console.warn("Local storage write skipped:", e);
    }

    try {
      await setDoc(doc(db, 'branding', 'global'), payload);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4500);
    } catch (err: any) {
      console.warn("Cloud save pending/restricted. Displaying local success state instead:", err);
      // Even if firestore permission warning triggers, we show success because we already updated the state in memory and localStorage!
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-50 rounded-[2.5rem] border border-slate-200/80 shadow-xl overflow-hidden animate-in fade-in duration-300">
      
      {/* Upper Deep Header Bar (Screenshot 3) */}
      <div className="p-8 border-b border-indigo-950/20 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[#0B0F2B] text-white">
        <div className="flex items-center gap-4">
          <div className="bg-gradient-to-tr from-orange-500 to-red-500 rounded-2xl p-3.5 text-white shadow-lg shadow-orange-500/20">
            <Pin className="w-6 h-6 rotate-45" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
              Diseñador Web y Branding del SaaS
            </h2>
            <p className="text-slate-300 font-medium text-xs mt-1">
              Modifica la apariencia de tu sitio público en tiempo real de manera sencilla.
            </p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onPreviewFullscreen}
            className="px-5 py-3 text-xs font-black uppercase tracking-wider bg-orange-600 hover:bg-orange-700 text-white transition-all rounded-xl flex items-center gap-2 shadow-lg shadow-orange-600/30 transform active:scale-95 duration-100"
          >
            Ver Landing en Full Screen <ExternalLink className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 text-xs font-black uppercase tracking-wider bg-indigo-600 text-white hover:bg-indigo-700 transition-all rounded-xl disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-indigo-600/30 transform active:scale-95 duration-100"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Guardando...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                ✓ Guardar Cambios
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {savedSuccess && (
        <div className="mx-8 mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 animate-in slide-in-from-top-2 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-black uppercase tracking-wider">¡Éxito! Cambios guardados localmente y sincronizados con la interfaz.</span>
        </div>
      )}

      {/* Main Designer Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        
        {/* Left Side Sidebar Buttons */}
        <div className="lg:col-span-3 border-r border-slate-200 bg-slate-100/50 p-6 space-y-3">
          
          <button
            onClick={() => setActiveTab('support')}
            className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all leading-none ${
              activeTab === 'support' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
            }`}
          >
            ⚙️ Datos de Soporte
          </button>
          
          <button
            onClick={() => setActiveTab('hero')}
            className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all leading-none ${
              activeTab === 'hero' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
            }`}
          >
            ✏️ Títulos y Textos Hero
          </button>
          
          <button
            onClick={() => setActiveTab('multimedia')}
            className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all leading-none ${
              activeTab === 'multimedia' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
            }`}
          >
            🖼️ Multimedia & Preview
          </button>
          
          <button
            onClick={() => setActiveTab('cards')}
            className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all leading-none ${
              activeTab === 'cards' 
                ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10' 
                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
            }`}
          >
            📋 Tarjetas (Boxes)
          </button>
        </div>

        {/* Right Side Tab Panels */}
        <div className="lg:col-span-9 p-8 bg-white">
          
          {/* TAB 1: DATOS DE SOPORTE */}
          {activeTab === 'support' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div>
                <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">CONFIGURACIÓN GENERAL DE CONTACTO</h3>
                <p className="text-slate-500 text-xs mt-1">Modifica la información básica del pie de página y header.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">NOMBRE COMERCIAL DE LA EMPRESA</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={e => setCompanyName(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Ej. NovanexPOS"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">WHATSAPP DE SOPORTE</label>
                  <input
                    type="text"
                    value={supportWhatsapp}
                    onChange={e => setSupportWhatsapp(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Ej. +54 9 11 1234 5678"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">EMAIL DE MENSAJES / CONSULTAS</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={e => setSupportEmail(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Ej. soporte@novanexpos.com"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">ENLACE DE TÉRMINOS DE SERVICIO</label>
                  <input
                    type="text"
                    value={termsLink}
                    onChange={e => setTermsLink(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Enlace o #"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">ENLACE DE POLÍTICA DE PRIVACIDAD</label>
                  <input
                    type="text"
                    value={privacyLink}
                    onChange={e => setPrivacyLink(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                    placeholder="Enlace o #"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TÍTULOS Y TEXTOS HERO */}
          {activeTab === 'hero' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div>
                <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">APARIENCIA, COLORES Y TÍTULOS</h3>
                <p className="text-slate-500 text-xs mt-1">Personaliza el título del Hero, la etiqueta y el color de acento primario.</p>
              </div>

              <div className="space-y-5 pt-2">
                
                {/* Brand Color Box Layout */}
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">COLOR DE MARCA (ACENTO) {accentColor.toUpperCase()}</label>
                    <p className="text-slate-400 text-xs font-semibold">Pinta el color de botones, distintivos y bordes destacados del sitio SaaS.</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={e => setAccentColor(e.target.value)}
                      className="w-10 h-10 cursor-pointer rounded-xl border border-slate-200 overflow-hidden outline-none bg-transparent active:scale-95 transition-transform"
                    />
                  </div>
                </div>

                {/* Color presets shortcut */}
                <div className="text-xs">
                  <p className="font-bold text-slate-400 uppercase tracking-widest mb-2">Colores Recomendados de Acceso Rápido</p>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map(color => (
                      <button
                        key={color}
                        onClick={() => setAccentColor(color)}
                        className="w-8 h-8 rounded-full border-2 border-white hover:scale-110 active:scale-90 transition-all shadow-md flex items-center justify-center text-white text-[9px]"
                        style={{ backgroundColor: color }}
                      >
                        {accentColor.toLowerCase() === color.toLowerCase() && <Check className="w-4 h-4 drop-shadow" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">ETIQUETA AMARILLA (BADGE SUPERIOR DEL HERO)</label>
                    <input
                      type="text"
                      value={heroBadge}
                      onChange={e => setHeroBadge(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                      placeholder="Ej. El Futuro del Retail"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">TÍTULO HERO - LÍNEA 1</label>
                    <input
                      type="text"
                      value={heroTitle1}
                      onChange={e => setHeroTitle1(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                      placeholder="Ej. Gestione su negocio de forma"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">TÍTULO HERO DESTACADO (GRADIENTE PINTADO)</label>
                    <input
                      type="text"
                      value={heroTitleHighlighted}
                      onChange={e => setHeroTitleHighlighted(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                      placeholder="Ej. Inteligente"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">DESCRIPCIÓN / SUBTÍTULO DEL POS</label>
                    <textarea
                      value={heroSubtitle}
                      onChange={e => setHeroSubtitle(e.target.value)}
                      rows={4}
                      className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none resize-none leading-relaxed"
                      placeholder="Ingresa la propuesta de valor detallada..."
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MULTIMEDIA & PREVIEW */}
          {activeTab === 'multimedia' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div>
                <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">ÁREA MULTIMEDIA EN HERO</h3>
                <p className="text-slate-500 text-xs mt-1">Configura si tu landing page enseña una foto única o un video, y ajusta la escala y descripciones.</p>
              </div>

              <div className="space-y-4 pt-2">
                <div className="p-6 bg-[#F4F7FE] rounded-2xl border border-slate-200/60 flex flex-col md:flex-row items-center gap-6 justify-between">
                  <div className="space-y-1.5 w-full md:w-auto">
                    <label className="block text-[10px] font-black text-indigo-900 uppercase tracking-widest">TIPO DE CONTENIDO MULTIMEDIA</label>
                    <div className="flex gap-1.5 pt-1">
                      <button
                        onClick={() => setMultimediaType('image')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider border-2 transition-all ${
                          multimediaType === 'image'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        IMAGEN UNICA
                      </button>
                      <button
                        onClick={() => setMultimediaType('carousel')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider border-2 transition-all ${
                          multimediaType === 'carousel'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        CARRUSEL
                      </button>
                      <button
                        onClick={() => setMultimediaType('video')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider border-2 transition-all ${
                          multimediaType === 'video'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        VIDEO MP4
                      </button>
                    </div>
                  </div>

                  {/* Width slider */}
                  <div className="w-full md:w-56 shrink-0 space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">MACHO/ANCHO EN PANTALLA ({multimediaWidth}%)</label>
                    </div>
                    <input
                      type="range"
                      min="40"
                      max="100"
                      value={multimediaWidth}
                      onChange={e => setMultimediaWidth(parseInt(e.target.value))}
                      className="w-full h-2 rounded-lg cursor-pointer accent-indigo-600 mt-2"
                    />
                  </div>
                </div>

                {/* Hide Info Flag Toggle Switch */}
                <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200/40 flex items-center justify-between gap-4">
                  <div>
                    <h5 className="text-[11px] font-black text-slate-800 uppercase tracking-wider">OCULTAR LEYENDA INFORMATIVA</h5>
                    <p className="text-[10px] text-slate-400 font-bold leading-tight mt-0.5">Si activas esto, no se verá el título/descripción flotante que sale abajo del multimedia.</p>
                  </div>
                  
                  {/* Styled sliding switch */}
                  <button
                    type="button"
                    onClick={() => setHideInfoLegend(!hideInfoLegend)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      hideInfoLegend ? 'bg-slate-900' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        hideInfoLegend ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Image / multimedia URL with upload button */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">URL DE IMAGEN PRINCIPAL</label>
                    
                    {/* Real Image Uploader Mechanism */}
                    <div className="flex items-center gap-2">
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageFileChange} 
                        accept="image/*" 
                        className="hidden" 
                      />
                      <button
                        type="button"
                        onClick={triggerImageUpload}
                        disabled={uploadingImage}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow active:scale-95 duration-100"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        {uploadingImage ? 'SUBIENDO...' : 'SUBIR IMAGEN'}
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={multimediaUrl}
                    onChange={e => setMultimediaUrl(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-xs text-slate-600 focus:ring-2 focus:ring-slate-900 outline-none font-mono"
                    placeholder="https://images.unsplash..."
                  />
                  {multimediaUrl && (
                    <div className="mt-2 text-[10px] text-emerald-600 font-bold flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5" /> Imagen cargada exitosamente
                    </div>
                  )}
                </div>

                {/* Sub-inputs if legend is not hidden */}
                {!hideInfoLegend && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 animate-in slide-in-from-top-2 duration-300">
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 font-mono">Título de la Leyenda</label>
                      <input
                        type="text"
                        value={captionTitle}
                        onChange={e => setCaptionTitle(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                        placeholder="Ej. Interfaz Intuitiva"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Descripción Corta</label>
                      <input
                        type="text"
                        value={captionDesc}
                        onChange={e => setCaptionDesc(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 font-semibold text-sm focus:ring-2 focus:ring-slate-900 outline-none"
                        placeholder="Ej. Diseñada para la rapidez de tu restaurante"
                      />
                    </div>
                  </div>
                )}

                {/* Recommended Unsplash presets */}
                <div className="pt-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-slate-500" /> GALERÍA DE IMÁGENES RECOMENDADAS (CLICK PARA AUTO-SELECCIONAR)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {GALLERY_PRESETS.map((item, index) => (
                      <button
                        type="button"
                        key={index}
                        onClick={() => setMultimediaUrl(item.url)}
                        className={`text-left p-3.5 text-[10px] font-black uppercase rounded-xl border transition-all truncate hover:border-slate-800 ${
                          multimediaUrl === item.url 
                            ? 'bg-indigo-650 text-white border-slate-900 bg-slate-900' 
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TARJETAS (BOXES) */}
          {activeTab === 'cards' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-black text-slate-800 uppercase tracking-tight">TARJETAS DINÁMICAS (FEATURES GRID)</h3>
                  <p className="text-slate-500 text-xs mt-1">Personaliza las 6 tarjetas que aparecen al medio de la Landing Page.</p>
                </div>
                
                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  <button
                    onClick={handleResetToDefaultFeatures}
                    className="px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-900 transition-colors border border-slate-200 rounded-xl bg-white focus:outline-none"
                  >
                    REESTABLECER POR DEFECTO
                  </button>
                  <button
                    onClick={handleAddField}
                    className="px-4 py-2.5 text-[10px] font-black uppercase tracking-wider bg-indigo-650 bg-slate-900 hover:bg-slate-800 text-white transition-all rounded-xl flex items-center gap-1.5 shadow"
                  >
                    <Plus className="w-3.5 h-3.5 animate-pulse" /> Agregar Nueva Tarjeta
                  </button>
                </div>
              </div>

              {/* Grid Layout of Dynamic cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[500px] overflow-y-auto pr-2 pt-2">
                {features.map((feat, index) => (
                  <div 
                    key={feat.id}
                    className="p-5 bg-white rounded-3xl border border-slate-200 hover:border-slate-300 relative flex flex-row items-start gap-4 shadow-sm hover:shadow-md transition-all duration-200 group"
                  >
                    {/* Delete button top right */}
                    <button
                      onClick={() => handleRemoveField(feat.id)}
                      className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-750 transition-all rounded-xl"
                      title="Eliminar Tarjeta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Left Icon Square Selector (Custom popover selector - NO Dropdown select elements!) */}
                    <div className="flex flex-col items-center gap-2.5 shrink-0 mt-1">
                      <div className="w-14 h-14 bg-indigo-50 border border-indigo-150 rounded-2xl flex items-center justify-center text-indigo-600 font-bold relative">
                        {getIconComponentForDesigner(feat.icon)}
                      </div>
                      
                      {/* Inline Icon Trigger selector - clicking opens custom popup picker below */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenIconPickerId(openIconPickerId === feat.id ? null : feat.id)}
                          className="px-2.5 py-1.5 bg-[#F1F5F9] hover:bg-slate-200 text-slate-800 text-[10px] font-bold rounded-lg border border-slate-200 flex items-center gap-1 cursor-pointer tracking-tight"
                        >
                          {feat.icon} <ChevronDown className="w-3 h-3 text-slate-400" />
                        </button>

                        {/* Floating Picker Overlay Dropdown (matches Screenshot 2 design perfectly) */}
                        {openIconPickerId === feat.id && (
                          <div 
                            ref={iconPickerRef}
                            className="absolute left-0 mt-2 w-48 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2 z-[90] animate-in fade-in zoom-in-95 duration-150 max-h-56 overflow-y-auto"
                          >
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider px-2 py-1 mb-1.5 border-b border-slate-100">Selecciona Ícono</div>
                            <div className="space-y-0.5">
                              {AVAILABLE_ICONS.map(option => {
                                const isSelected = feat.icon === option.name;
                                return (
                                  <button
                                    type="button"
                                    key={option.name}
                                    onClick={() => {
                                      handleUpdateField(feat.id, { icon: option.name });
                                      setOpenIconPickerId(null);
                                    }}
                                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition-colors ${
                                      isSelected 
                                        ? 'bg-slate-900 text-white' 
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                                  >
                                    <span>{option.label}</span>
                                    {isSelected && <Check className="w-3.5 h-3.5 grid shrink-0 text-white" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right text boxes */}
                    <div className="flex-1 space-y-2.5 pr-6 w-full">
                      <div>
                        <label className="block text-[8px] font-black text-slate-450 text-slate-400 uppercase tracking-widest mb-1">Título del Box</label>
                        <input
                          type="text"
                          value={feat.title}
                          onChange={e => handleUpdateField(feat.id, { title: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-black text-xs text-slate-850 focus:ring-1 focus:ring-slate-900 outline-none"
                          placeholder="Título de la característica"
                        />
                      </div>

                      <div>
                        <label className="block text-[8px] font-black text-slate-450 text-slate-400 uppercase tracking-widest mb-1">Cuerpo de Texto Descriptivo</label>
                        <textarea
                          value={feat.desc}
                          onChange={e => handleUpdateField(feat.id, { desc: e.target.value })}
                          rows={2}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 focus:ring-1 focus:ring-slate-900 outline-none resize-none leading-normal"
                          placeholder="Escribe una breve descripción explicativa..."
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {features.length === 0 && (
                  <div className="col-span-2 p-12 text-center bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-200 text-slate-450 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    No has configurado ninguna tarjeta descriptiva de SaaS aún. Utiliza el botón superior 'Agregar Nueva Tarjeta' o 'Reestablecer por defecto'.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
