import React from 'react';
import { 
  ShoppingBag, CheckCircle, BarChart3, Store, Smartphone, 
  ShieldCheck, ArrowRight, Star, Zap, LayoutGrid, 
  UtensilsCrossed, Users, Clock, HelpCircle 
} from 'lucide-react';
import { BrandingConfig, FeatureCardConfig } from './types';

interface LandingPageProps {
  onStartTrial: () => void;
  onLoginClick: () => void;
  branding?: BrandingConfig | null;
}

// Map of standard icon strings to Lucide components for feature cards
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

const getIconComponent = (iconName: string, colorClass: string) => {
  const IconComponent = IconMap[iconName] || Store;
  return <IconComponent className={`w-6 h-6 ${colorClass}`} />;
};

const defaultFeatures: FeatureCardConfig[] = [
  {
    id: 'feat-1',
    icon: 'Store',
    title: 'Multi-Rubro',
    desc: 'Retail con seriales, restaurantes con comandas de cocina y wholesale con precios mayoristas.',
    color: 'bg-blue-50'
  },
  {
    id: 'feat-2',
    icon: 'BarChart3',
    title: 'Reportes Avanzados',
    desc: 'Métricas de inventario, ganancias en tiempo real y cálculos automáticos de comisiones.',
    color: 'bg-emerald-50'
  },
  {
    id: 'feat-3',
    icon: 'Smartphone',
    title: 'Terminal Flotante',
    desc: 'Interfaz adaptativa 100% responsiva para usar desde iPads corporativos o terminales kiosco interactivos.',
    color: 'bg-purple-50'
  }
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartTrial, onLoginClick, branding }) => {
  // Extract custom or fallback parameters
  const accentColor = branding?.accentColor || '#2563eb';
  const companyName = branding?.companyName || 'NovanexPOS';
  const supportWhatsapp = branding?.supportWhatsapp || '+54 9 11 1234 5678';
  const supportEmail = branding?.supportEmail || 'soporte@novanexpos.com';
  const termsLink = branding?.termsLink || '#';
  const privacyLink = branding?.privacyLink || '#';

  const heroBadge = branding?.heroBadge || 'El Futuro del Retail';
  const heroTitle1 = branding?.heroTitle1 || 'Gestione su negocio de forma';
  const heroTitleHighlighted = branding?.heroTitleHighlighted || 'Inteligente';
  const heroSubtitle = branding?.heroSubtitle || 'Punto de venta multipropósito en la nube. Desde retail y wholesale hasta restaurantes y abarrotes. Inventario, facturación y reportes en tiempo real.';

  const multimediaType = branding?.multimediaType || 'image';
  const multimediaWidth = branding?.multimediaWidth !== undefined ? branding.multimediaWidth : 100;
  const hideInfoLegend = branding?.hideInfoLegend || false;
  const multimediaUrl = branding?.multimediaUrl || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1200';
  const captionTitle = branding?.captionTitle || 'Interfaz Intuitiva';
  const captionDesc = branding?.captionDesc || 'Diseñada para la rapidez de tu restaurante';

  const featuresList = branding?.features && branding.features.length > 0 
    ? branding.features 
    : defaultFeatures;

  // Custom logo rendering with accent color split
  const renderLogo = (isFooter = false) => {
    const textClass = isFooter ? "text-slate-400" : "text-slate-900";
    if (branding?.companyName) {
      const name = branding.companyName;
      const splitIndex = Math.ceil(name.length * 0.7);
      const firstPart = name.substring(0, splitIndex);
      const secondPart = name.substring(splitIndex);
      return (
        <span className={`font-brand text-2xl font-black tracking-tight ${textClass}`}>
          {firstPart}
          <span style={{ color: accentColor }}>{secondPart}</span>
        </span>
      );
    }
    return (
      <span className={`font-brand text-2xl font-black tracking-tight ${textClass}`}>
        Novanex<span style={{ color: accentColor }}>POS</span>
      </span>
    );
  };

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-900 selection:bg-blue-100">
      {/* Navigation */}
      <nav className="fixed top-0 inset-x-0 bg-white/80 backdrop-blur-lg border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-transform hover:rotate-3"
              style={{ backgroundColor: accentColor, boxShadow: `0 10px 15px -3px ${accentColor}30` }}
            >
              <ShoppingBag className="w-6 h-6 text-white" />
            </div>
            {renderLogo(false)}
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={onLoginClick}
              className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors uppercase tracking-wider hidden sm:block"
            >
              Iniciar Sesión
            </button>
            <button 
              onClick={onStartTrial}
              className="text-white px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-lg active:scale-95 uppercase tracking-wider hover:opacity-90"
              style={{ backgroundColor: accentColor, boxShadow: `0 10px 15px -3px ${accentColor}30` }}
            >
              Probar Gratis
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="flex-1 text-center lg:text-left animate-in slide-in-from-bottom-8 duration-700">
              <div 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest mb-6 border"
                style={{ 
                  backgroundColor: `${accentColor}10`, 
                  color: accentColor, 
                  borderColor: `${accentColor}25` 
                }}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: accentColor }}></span>
                  <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: accentColor }}></span>
                </span>
                {heroBadge}
              </div>
              <h1 className="text-5xl lg:text-7xl font-black tracking-tighter leading-[1.1] mb-6 text-slate-900">
                {heroTitle1} <span style={{ color: accentColor }}>{heroTitleHighlighted}</span>
              </h1>
              <p className="text-lg text-slate-500 mb-10 max-w-2xl mx-auto lg:mx-0 font-medium leading-relaxed">
                {heroSubtitle}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button 
                  onClick={onStartTrial}
                  className="w-full sm:w-auto text-white px-8 py-4 rounded-full text-sm font-black transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest hover:opacity-95"
                  style={{ backgroundColor: accentColor, boxShadow: `0 10px 25px -5px ${accentColor}40` }}
                >
                  Comenzar 48H Gratis <ArrowRight className="w-4 h-4" />
                </button>
                <button 
                  onClick={onLoginClick}
                  className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 px-8 py-4 rounded-full text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest"
                >
                  Acceso Empleados
                </button>
              </div>
              <div className="mt-10 flex border-t border-slate-200 pt-6 justify-center lg:justify-start gap-8">
                <div>
                  <p className="text-3xl font-black text-slate-900">99.9%</p>
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Uptime Garantizado</p>
                </div>
                <div>
                  <p className="text-3xl font-black text-slate-900">+10k</p>
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Ventas Diarias</p>
                </div>
              </div>
            </div>
            
            {/* Dynamic Multimedia Section */}
            <div className="flex-1 relative animate-in zoom-in slide-in-from-right-8 duration-700 flex justify-center w-full">
              <div className="absolute inset-0 bg-gradient-to-tr from-slate-100 to-slate-200 rounded-[3rem] transform rotate-3 scale-105 opacity-80"></div>
              
              <div 
                className="relative overflow-hidden group w-full"
                style={{ maxWidth: `${multimediaWidth}%` }}
              >
                {multimediaType === 'video' ? (
                  <video 
                    src={multimediaUrl} 
                    controls
                    className="relative rounded-[3rem] shadow-2xl border-8 border-white object-cover aspect-[4/3] w-full"
                  />
                ) : (
                  <img 
                    src={multimediaUrl} 
                    alt="POS Interface" 
                    className="relative rounded-[3rem] shadow-2xl border-8 border-white object-cover aspect-[4/3] w-full"
                  />
                )}

                {/* Floating legend overlay if enabled */}
                {(!hideInfoLegend && (captionTitle || captionDesc)) && (
                  <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur-md p-5 rounded-2xl shadow-xl border border-slate-100/50 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <h4 className="font-brand text-xs font-black text-slate-900 uppercase tracking-tight">{captionTitle}</h4>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">{captionDesc}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-white px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black tracking-tight mb-4 text-slate-900">Todo en una sola plataforma</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Diseñado desde cero para adaptarse a las demandas operativas de múltiples rubros, centralizando todo.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuresList.map((feat) => {
              // Extract colors dynamic if accentColor matches custom palette or if custom theme is loaded
              const cardBg = feat.color ? feat.color : '';
              return (
                <div 
                  key={feat.id} 
                  className="p-8 rounded-[2rem] bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-all group hover:-translate-y-1 duration-300"
                >
                  <div 
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"
                    style={{ 
                      backgroundColor: cardBg ? undefined : `${accentColor}12`, 
                      color: cardBg ? undefined : accentColor 
                    }}
                  >
                    {getIconComponent(feat.icon, cardBg ? 'text-slate-700' : '')}
                  </div>
                  <h3 className="text-xl font-black text-slate-900 mb-3 tracking-tight">{feat.title}</h3>
                  <p className="text-slate-500 leading-relaxed font-medium">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Social Proof / Trust */}
      <section className="py-24 bg-slate-900 text-white px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter mb-10">Confiado por negocios que no se detienen.</h2>
          <div className="flex wrap justify-center items-center gap-6 mb-16">
            {[1,2,3,4,5].map(i => (
              <Star key={i} className="w-8 h-8 text-amber-400 fill-current" />
            ))}
          </div>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-16 leading-relaxed">
            "Desde que migramos a {companyName}, nuestro tiempo de atención en el mostrador se redujo drásticamente. La velocidad de navegación, la trazabilidad de lotes y las alertas de stock son excepcionales."
          </p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 opacity-60 grayscale hover:grayscale-0 transition-all">
             <div className="flex justify-center items-center font-black text-2xl tracking-widest font-serif">AURA CAFE</div>
             <div className="flex justify-center items-center font-black text-2xl tracking-widest">TechStore.</div>
             <div className="flex justify-center items-center font-black text-2xl tracking-widest uppercase italic">MegaMarket</div>
             <div className="flex justify-center items-center font-black text-2xl tracking-widest font-mono">PHARMA+</div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 relative overflow-hidden text-center" style={{ backgroundColor: accentColor }}>
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
        <div className="max-w-4xl mx-auto relative z-10">
          <ShieldCheck className="w-16 h-16 text-white mx-auto mb-6" />
          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter mb-6">¿Listo para revolucionar su negocio?</h2>
          <p className="text-blue-100 mb-10 text-lg">No requiere tarjeta de crédito para iniciar su entorno de prueba. Configuración al instante.</p>
          <button 
            onClick={onStartTrial}
            className="bg-white px-10 py-5 rounded-full text-lg font-black transition-all shadow-2xl active:scale-95 uppercase tracking-widest hover:bg-slate-50"
            style={{ color: accentColor }}
          >
            Configurar mi Terminal Ahora
          </button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-slate-50 py-12 border-t border-slate-200 text-center">
         <div className="flex items-center justify-center gap-3 mb-4">
            <div 
              className="w-6 h-6 rounded flex items-center justify-center"
              style={{ backgroundColor: accentColor }}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-white" />
            </div>
            {renderLogo(true)}
          </div>
          <div className="flex justify-center gap-6 mb-6 text-xs font-bold text-slate-400 uppercase tracking-widest">
            <a href={termsLink} className="hover:text-slate-600 transition-colors">Términos de Servicio</a>
            <span>•</span>
            <a href={privacyLink} className="hover:text-slate-600 transition-colors">Política de Privacidad</a>
            <span>•</span>
            <a href={`https://wa.me/${supportWhatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-slate-600 transition-colors">Soporte WhatsApp</a>
            <span>•</span>
            <a href={`mailto:${supportEmail}`} className="hover:text-slate-600 transition-colors">Email</a>
          </div>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">© {new Date().getFullYear()} {companyName} • Creado para la gestión integral de ventas.</p>
      </footer>
    </div>
  );
};
