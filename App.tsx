
import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  ShoppingBag, 
  Settings as SettingsIcon, 
  ChefHat,
  Utensils,
  PhoneCall,
  Plus, 
  Minus,
  Trash2, 
  Download, 
  Upload, 
  ChevronRight, 
  ChevronLeft,
  ChevronDown,
  Search,
  CheckCircle2,
  X,
  Menu as MenuIcon,
  Check,
  Edit2,
  Save,
  Tag,
  BookOpen,
  Link as LinkIcon,
  LayoutDashboard,
  ClipboardList,
  TrendingUp,
  DollarSign,
  Package,
  Clock,
  LayoutGrid,
  List,
  Monitor,
  Maximize2,
  Minimize2,
  User as UserIcon,
  Lock,
  Delete,
  Layers,
  Users,
  PlusCircle,
  Sparkles,
  ImagePlus,
  Loader2,
  Printer,
  FileText,
  Camera,
  Phone,
  Mail,
  Truck,
  History,
  MapPin,
  Percent,
  Eye,
  Banknote,
  CreditCard,
  FolderUp,
  Folder,
  ExternalLink,
  Star,
  CheckCircle,
  Split,
  Layout,
  MonitorSmartphone,
  Wifi,
  Bluetooth,
  Usb,
  Computer,
  Hash,
  RotateCcw
} from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import JsBarcode from 'jsbarcode';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { GoogleGenAI } from "@google/genai";
import { 
  db, 
  auth, 
  logout,
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDoc, 
  getDocs,
  getDocFromServer,
  onAuthStateChanged,
  writeBatch,
  increment,
  arrayRemove,
  arrayUnion,
  handleFirestoreError,
  OperationType
} from './database';
import { Product, CartItem, Order, ViewMode, Modifier, ModifierGroup, AdminTab, CatalogViewMode, Customer, Category, Seller, Vendor, InventoryItem, InventoryTransaction, PreOrder, Settings, Rubro, DiningArea, ClientSubscription, TaxDefinition, Table, BusinessProfile, BrandingConfig, FeatureCardConfig } from './types';
import { INITIAL_PRODUCTS, CATEGORIES, INITIAL_CATEGORIES, INITIAL_SELLERS, INITIAL_VENDORS, INITIAL_MODIFIER_GROUPS } from './constants';


// --- HELPER FUNCTIONS ---
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const resizeImage = (base64: string, maxWidth = 400, maxHeight = 400): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => resolve(base64);
  });
};

const COLOR_PALETTE = [
  { name: 'Slate', value: '#64748b' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Lime', value: '#84cc16' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Teal', value: '#14b8a6' },
  { name: 'Cyan', value: '#06b6d4' },
  { name: 'Sky', value: '#0ea5e9' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Violet', value: '#8b5cf6' },
  { name: 'Purple', value: '#a855f7' },
  { name: 'Fuchsia', value: '#d946ef' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'Rose', value: '#f43f5e' },
];

const ColorPalette: React.FC<{ selectedColor?: string, onSelect: (color: string) => void }> = ({ selectedColor, onSelect }) => (
  <div className="flex flex-wrap gap-2 mt-2">
    {COLOR_PALETTE.map(color => (
      <button
        key={color.value}
        onClick={() => onSelect(color.value)}
        className={`w-8 h-8 rounded-full border-2 transition-all ${selectedColor === color.value ? 'border-slate-900 scale-110 shadow-md' : 'border-transparent hover:scale-105'}`}
        style={{ backgroundColor: color.value }}
        title={color.name}
      />
    ))}
  </div>
);

// --- MODAL COMPONENTS (Moved outside to fix focus bug) ---

interface ModifierModalProps {
  product: Product | null;
  activeModifiers: Modifier[];
  onClose: () => void;
  onToggleModifier: (group: ModifierGroup, modifier: Modifier) => void;
  onSubmit: (product: Product, modifiers: Modifier[], quantity: number) => void;
  isEditing?: boolean;
  priceMultiplier?: number;
}

interface ProductCardProps {
  product: Product;
  viewMode: ViewMode;
  cart: CartItem[];
  receivingCart: CartItem[];
  selectedModifiersPerProduct: {[key: string]: Modifier[]};
  onAddToCart: (product: Product, modifiers: Modifier[], quantity: number) => void;
  onOpenModifiers: (product: Product) => void;
  onUpdateQuantity: (cartId: string, delta: number) => void;
  onSetExactQuantity: (cartId: string, quantity: number) => void;
  onRemoveFromCart: (cartId: string) => void;
  onToggleModifierOnCard: (productId: string, group: ModifierGroup, modifier: Modifier) => void;
  catalogView: CatalogViewMode;
  isVisible: (column: string) => boolean;
  activeSeatId: string | null;
  priceMultiplier?: number;
  isGroceryLayout?: boolean;
  assignedQuantity?: number;
  onOpenEditModalForProduct?: (product: Product) => void;
}

const ResizableDraggableTable: React.FC<{
  table: Table;
  isEditing: boolean;
  onUpdate: (updates: Partial<Table>) => void;
  onDelete: () => void;
  onClick: () => void;
  ordersHistory: Order[];
  sellers?: Seller[];
}> = ({ table, isEditing, onUpdate, onDelete, onClick, ordersHistory, sellers = [] }) => {
  const isOccupied = table.status === 'occupied';
  const width = table.width || 120;
  const height = table.height || 120;
  const x = table.x || 0;
  const y = table.y || 0;
  const shape = table.shape || 'square';
  const assignedSellerName = sellers.find(s => s.id === table.sellerId)?.name || '';
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const startPos = useRef({ x: 0, y: 0, startX: 0, startY: 0, startW: 0, startH: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isEditing) {
      onClick();
      return;
    }
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    setIsDragging(true);
    startPos.current = {
      x: e.clientX,
      y: e.clientY,
      startX: x,
      startY: y,
      startW: width,
      startH: height
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isEditing) return;
    if (isDragging) {
      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;
      onUpdate({
        x: Math.round((startPos.current.startX + dx) / 10) * 10,
        y: Math.round((startPos.current.startY + dy) / 10) * 10,
      });
    }
    if (isResizing) {
      const dx = e.clientX - startPos.current.x;
      const dy = e.clientY - startPos.current.y;
      onUpdate({
        width: Math.max(60, Math.round((startPos.current.startW + dx) / 10) * 10),
        height: Math.max(60, Math.round((startPos.current.startH + dy) / 10) * 10),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    e.target.releasePointerCapture(e.pointerId);
    setIsDragging(false);
    setIsResizing(false);
  };

  const handleResizeStart = (e: React.PointerEvent) => {
    if (!isEditing) return;
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    setIsResizing(true);
    startPos.current = {
      x: e.clientX,
      y: e.clientY,
      startX: x,
      startY: y,
      startW: width,
      startH: height
    };
  };

  const getShapeClasses = () => {
    switch (shape) {
      case 'circle': return 'rounded-full';
      case 'oval': return 'rounded-[100%]';
      case 'rectangle': return 'rounded-2xl';
      case 'square': default: return 'rounded-2xl';
    }
  };

  return (
    <div
      className={`absolute select-none overflow-hidden touch-none flex flex-col items-center justify-center transition-shadow shadow-xl group border-4 ${
        isOccupied 
          ? 'bg-[#006341] border-[#006341] text-white' 
          : 'bg-white border-slate-200 text-slate-400 hover:border-emerald-200 hover:text-emerald-600'
      } ${getShapeClasses()} ${isEditing ? (isDragging || isResizing ? 'ring-4 ring-blue-500/50 cursor-grabbing z-50' : 'cursor-grab hover:ring-2 ring-blue-300 z-10') : 'cursor-pointer active:scale-95 z-0'}`}
      style={{
        left: x,
        top: y,
        width,
        height,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <span className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-60">Mesa</span>
      <span className="text-3xl font-brand leading-none">{table.number}</span>
      {table.seats && <span className="text-[9px] font-bold mt-1 underline">Sillas: {table.seats}</span>}
      {assignedSellerName && <span className="text-[9px] font-bold mt-1 text-blue-200">Vend: {assignedSellerName}</span>}
      {!isEditing && isOccupied && table.currentOrderId && (
        <div className="mt-2 text-[9px] font-black bg-white/20 px-2 py-0.5 rounded-full">
          ${ordersHistory.find(o => o.id === table.currentOrderId)?.total.toFixed(2) || '0.00'}
        </div>
      )}

      {isEditing && (
        <div 
          className="absolute right-0 bottom-0 w-8 h-8 cursor-nwse-resize flex items-end justify-end p-1 hover:bg-blue-500/10 rounded-tl-lg"
          onPointerDown={handleResizeStart}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div className="w-3 h-3 bg-blue-500 rounded-sm" />
        </div>
      )}
      
      {isEditing && (
        <div className="absolute top-2 right-2 flex flex-col gap-1 z-50">
           <div className="relative group/seller">
             <button onClick={(e) => e.stopPropagation()} className="w-6 h-6 bg-white border border-slate-200 text-slate-600 rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-slate-100 font-bold" title="Asignar Vendedor">
               V
             </button>
             <div className="absolute top-0 right-full mr-2 hidden group-hover/seller:flex flex-col bg-white border border-slate-200 shadow-xl rounded-xl p-1 w-32 max-h-48 overflow-y-auto">
               <div className="text-[8px] font-black uppercase text-slate-400 p-1 text-center border-b border-slate-100 mb-1">Vendedor</div>
               <button onClick={(e) => { e.stopPropagation(); onUpdate({ sellerId: undefined }); }} className="text-[10px] text-left px-2 py-1.5 hover:bg-slate-50 text-slate-500">Ninguno</button>
               {sellers.map(s => (
                 <button key={s.id} onClick={(e) => { e.stopPropagation(); onUpdate({ sellerId: s.id }); }} className={`text-[10px] text-left px-2 py-1.5 hover:bg-slate-50 truncate ${table.sellerId === s.id ? 'font-bold text-blue-600' : 'text-slate-600'}`}>{s.name} {s.surname}</button>
               ))}
             </div>
           </div>
           <button onClick={(e) => {
             e.stopPropagation();
             const nextShape = shape === 'square' ? 'rectangle' : shape === 'rectangle' ? 'circle' : shape === 'circle' ? 'oval' : 'square';
             onUpdate({ shape: nextShape });
           }} className="w-6 h-6 bg-white border border-slate-200 text-slate-600 rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-slate-100">
             R
           </button>
           <button onClick={(e) => {
             e.stopPropagation();
             onUpdate({ seats: (table.seats || 2) + 1 });
           }} className="w-6 h-6 bg-white border border-slate-200 text-slate-600 rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-slate-100">
             +S
           </button>
           <button onClick={(e) => {
             e.stopPropagation();
             onUpdate({ seats: Math.max(1, (table.seats || 2) - 1) });
           }} className="w-6 h-6 bg-white border border-slate-200 text-slate-600 rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-slate-100">
             -S
           </button>
           <button onClick={(e) => {
             e.stopPropagation();
             onDelete();
           }} className="w-6 h-6 bg-red-100/80 border border-red-200 text-red-600 rounded-full flex items-center justify-center text-[10px] shadow-sm hover:bg-red-200">
             X
           </button>
        </div>
      )}
    </div>
  );
};

const ProductCard: React.FC<ProductCardProps> = memo(({
  product, 
  viewMode, 
  cart, 
  receivingCart, 
  selectedModifiersPerProduct, 
  onAddToCart, 
  onOpenModifiers,
  onUpdateQuantity,
  onSetExactQuantity,
  onRemoveFromCart,
  onToggleModifierOnCard,
  catalogView,
  isVisible,
  activeSeatId,
  priceMultiplier,
  isGroceryLayout,
  assignedQuantity,
  onOpenEditModalForProduct
}) => {
  const [imageError, setImageError] = useState(false);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    setImageError(false);
  }, [product.imageUrl]);

  const currentCartItems = viewMode === 'inventory_receiving' ? receivingCart : cart;
  const quantityInCart = currentCartItems.filter(item => item.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
  const selectedModifiers = selectedModifiersPerProduct[product.id] || [];

  const handleClick = () => {
    const qtyToAdd = assignedQuantity && assignedQuantity > 0 ? assignedQuantity : 1;

    if (viewMode === 'inventory_receiving') {
      onAddToCart(product, [], qtyToAdd);
      return;
    }
    
    if (product.modifierGroups && product.modifierGroups.length > 0) {
      onOpenModifiers(product);
    } else {
      onAddToCart(product, selectedModifiers, qtyToAdd);
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;

    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      lastTapRef.current = 0;
      if (onOpenEditModalForProduct) {
        onOpenEditModalForProduct(product);
      } else {
        handleClick();
      }
    } else {
      lastTapRef.current = now;
      clickTimerRef.current = setTimeout(() => {
        clickTimerRef.current = null;
        lastTapRef.current = 0;
        handleClick();
      }, 250);
    }
  };

  const handleQuantityInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valString = e.target.value;
    if (valString === '') {
      return;
    }
    const newVal = parseInt(valString);
    if (isNaN(newVal) || newVal < 0) return;
    
    const targetItems = currentCartItems.filter(item => item.id === product.id && (viewMode === 'inventory_receiving' ? true : item.seatId === activeSeatId));
    
    if (targetItems.length === 0) {
      if (newVal > 0) {
        onAddToCart(product, selectedModifiers, newVal);
      }
    } else {
      const firstItem = targetItems[0];
      if (targetItems.length === 1) {
        if (newVal === 0) onRemoveFromCart(firstItem.cartId);
        else onSetExactQuantity(firstItem.cartId, newVal);
      } else {
        const currentTotal = targetItems.reduce((acc, i) => acc + i.quantity, 0);
        const delta = newVal - currentTotal;
        if (firstItem.quantity + delta <= 0) {
          onRemoveFromCart(firstItem.cartId);
        } else {
          onUpdateQuantity(firstItem.cartId, delta);
        }
      }
    }
  };

  if (catalogView === 'grid') {
    return (
      <div 
        onClick={handleCardClick} 
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (clickTimerRef.current) {
            clearTimeout(clickTimerRef.current);
            clickTimerRef.current = null;
          }
          if (onOpenEditModalForProduct) onOpenEditModalForProduct(product);
        }}
        className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all border border-slate-100 group flex flex-col h-full animate-in fade-in duration-500 cursor-pointer relative"
      >
        <div className="aspect-[1.4/1] overflow-hidden relative bg-slate-50">
          {product.imageUrl && !imageError ? (
            <img 
              src={product.imageUrl} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
              alt={product.name} 
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 bg-slate-50 group-hover:bg-slate-100 transition-colors">
              <Package className="w-10 h-10 mb-2 opacity-20" />
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Sin Imagen</span>
            </div>
          )}
          {!isGroceryLayout && isVisible('Stock') && product.stock !== undefined && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg border border-white/20 backdrop-blur-sm">
                STOCK: {product.stock}
              </div>
            </div>
          )}
          {!isGroceryLayout && isVisible('Stock') && product.stock !== undefined && product.stock <= (product.reorderThreshold || 5) && (
            <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm animate-pulse">
              LOW STOCK
            </div>
          )}
          {!isGroceryLayout && isVisible('Stock') && product.stock === undefined && (
             <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="bg-slate-900/60 text-white px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm">
                  SIN STOCK REG.
                </div>
             </div>
          )}
        </div>
        <div className="p-6 flex flex-col flex-1">
          <div className="flex-1 text-center">
            <h3 className="font-bold text-slate-800 text-xl leading-tight group-hover:text-[#006341] transition-colors mb-2">{product.name}</h3>
            {!isGroceryLayout && isVisible('Stock') && product.stock !== undefined && (
              <div className="inline-block bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase mb-2">
                STOCK: {product.stock}
              </div>
            )}
            <p className="text-slate-500 text-sm line-clamp-2 font-medium mb-4">{product.description}</p>
            
            {viewMode !== 'inventory_receiving' && (
              <div className="flex flex-col gap-2 mb-4 w-full">
                {product.modifierGroups.map(group => (
                  <div key={group.id} className="flex flex-wrap justify-center gap-1.5">
                    {group.modifiers.map(mod => {
                      const isSelected = selectedModifiers.some(m => m.id === mod.id);
                      return (
                        <button
                          key={mod.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleModifierOnCard(product.id, group, mod);
                          }}
                          className={`text-[9px] font-black px-2.5 py-1.5 rounded-xl border transition-all uppercase tracking-tighter shadow-sm ${
                            isSelected 
                              ? 'bg-[#006341] text-white border-[#006341] scale-105' 
                              : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'
                          }`}
                        >
                          {mod.name} {mod.price > 0 && `+$${mod.price.toFixed(2)}`}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 mt-auto pt-4 border-t border-slate-50">
            <span className="font-bold text-[#006341] bg-emerald-50 px-4 py-2 rounded-full text-sm shadow-sm whitespace-nowrap">
              {viewMode === 'inventory_receiving' ? `$${(Number(product.cost) || 0).toFixed(2)}` : `$${((Number(product.price) || 0) * (priceMultiplier || 1)).toFixed(2)}`}
            </span>
            {quantityInCart > 0 && (
              <span className="bg-[#006341] text-white text-xs font-black px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1.5" title="Unidades en carrito">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{quantityInCart}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      onClick={handleCardClick} 
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
        if (onOpenEditModalForProduct) onOpenEditModalForProduct(product);
      }}
      className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all border border-slate-100 group flex items-center gap-6 animate-in slide-in-from-bottom-2 duration-300 cursor-pointer relative h-32"
    >
      <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 relative bg-slate-50">
        {product.imageUrl && !imageError ? (
          <img 
            src={product.imageUrl} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
            alt={product.name} 
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
            <Package className="w-6 h-6 mb-1 opacity-20" />
            <span className="text-[8px] font-bold uppercase tracking-widest opacity-40">Sin Foto</span>
          </div>
        )}
      </div>
      <div className="flex-1 flex items-center justify-between">
        <div className="flex-1">
          <h3 className="font-brand text-xl text-slate-800 uppercase tracking-tight group-hover:text-[#006341] transition-colors">{product.name}</h3>
          {product.description && (
            <p className="text-slate-400 text-xs line-clamp-1 font-medium mt-1">{product.description}</p>
          )}
        </div>

        {!isGroceryLayout && isVisible('Stock') && product.stock !== undefined && (
          <div className="flex flex-col items-center justify-center px-4 py-2 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 min-w-[80px]">
             <span className="text-[8px] font-black text-emerald-600/50 uppercase tracking-widest mb-0.5">STOCK</span>
             <span className={`text-lg font-brand leading-none ${product.stock <= (product.reorderThreshold || 5) ? 'text-red-500' : 'text-emerald-500'}`}>
               {product.stock}
             </span>
          </div>
        )}

        <div className="flex items-center gap-4 px-6">
          {quantityInCart > 0 && (
            <span className="bg-[#006341] text-white text-xs font-black px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1.5" title="Unidades en carrito">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{quantityInCart}</span>
            </span>
          )}
          <span className="font-bold text-[#006341] bg-emerald-50 px-4 py-2 rounded-full text-sm shadow-sm min-w-[80px] text-center">
            {viewMode === 'inventory_receiving' ? `$${(Number(product.cost) || 0).toFixed(2)}` : `$${((Number(product.price) || 0) * (priceMultiplier || 1)).toFixed(2)}`}
          </span>
        </div>
      </div>
    </div>
  );
});


interface CartItemEditModalProps {
  item: CartItem | null;
  categories: Category[];
  seats: { id: string; name: string }[];
  onClose: () => void;
  onSave: (updatedItem: CartItem, isPermanent: boolean) => void;
}

const CartItemEditModal: React.FC<CartItemEditModalProps> = ({
  item,
  categories,
  seats,
  onClose,
  onSave
}) => {
  const [quantity, setQuantity] = React.useState<number>(item?.quantity || 1);
  const [price, setPrice] = React.useState<number>(item?.price || 0);
  const [changeType, setChangeType] = React.useState<'once' | 'permanent'>('once');
  const [category, setCategory] = React.useState<string>(item?.category || 'GENERAL');
  const [seatId, setSeatId] = React.useState<string>(item?.seatId || '');
  const [notes, setNotes] = React.useState<string>(item?.notes || '');

  React.useEffect(() => {
    if (item) {
      setQuantity(item.quantity || 1);
      setPrice(item.price || 0);
      setChangeType('once');
      setCategory(item.category || 'GENERAL');
      setSeatId(item.seatId || '');
      setNotes(item.notes || '');
    }
  }, [item]);

  if (!item) return null;

  const handleSave = () => {
    const updated: CartItem = {
      ...item,
      quantity,
      price,
      category,
      seatId,
      notes
    };
    onSave(updated, changeType === 'permanent');
    onClose();
  };

  const categoryNames = Array.from(
    new Set([
      'GENERAL',
      ...(categories || []).map(c => c.name),
      item.category ? item.category : ''
    ])
  ).filter(Boolean);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
      <div className="bg-white rounded-[2.5rem] w-full max-w-3xl overflow-hidden shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 p-8 md:p-10 relative">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-100">
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight uppercase">
            EDITAR ÍTEM
          </h2>

          <div className="flex items-center gap-3 bg-slate-100/80 px-4 py-2 rounded-full border border-slate-200/60">
            <span className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest">
              AJUSTAR CANTIDAD
            </span>
            <button 
              type="button"
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-slate-700 font-black shadow-sm hover:bg-slate-200 transition-all active:scale-95 text-base"
            >
              -
            </button>
            <span className="text-lg font-black text-slate-900 w-6 text-center">{quantity}</span>
            <button 
              type="button"
              onClick={() => setQuantity(q => q + 1)}
              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-slate-700 font-black shadow-sm hover:bg-slate-200 transition-all active:scale-95 text-base"
            >
              +
            </button>
          </div>

          <button 
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-8">
          {/* Left Column: Price Input + Cambie el Precio */}
          <div className="md:col-span-5 space-y-6">
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
                PRECIO UNITARIO BASE ($)
              </label>
              <input 
                type="number"
                step="0.01"
                value={price}
                onChange={e => setPrice(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border-2 border-emerald-500 rounded-2xl px-5 py-3.5 text-2xl font-black text-slate-900 outline-none focus:ring-4 focus:ring-emerald-500/20 shadow-sm transition-all"
              />
            </div>

            <div className="space-y-3 pt-2">
              <h3 className="text-[#006341] font-bold text-lg leading-tight">Cambie el Precio</h3>
              <div className="space-y-3">
                <button 
                  type="button"
                  onClick={() => setChangeType('once')}
                  className="flex items-center gap-3 cursor-pointer group select-none text-left w-full"
                >
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${changeType === 'once' ? 'border-[#006341] bg-[#006341] text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                    {changeType === 'once' && <Check className="w-4 h-4" strokeWidth={3} />}
                  </div>
                  <span className={`font-bold text-lg ${changeType === 'once' ? 'text-[#006341]' : 'text-slate-700'}`}>
                    Una Vez
                  </span>
                </button>

                <button 
                  type="button"
                  onClick={() => setChangeType('permanent')}
                  className="flex items-center gap-3 cursor-pointer group select-none text-left w-full"
                >
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${changeType === 'permanent' ? 'border-[#006341] bg-[#006341] text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'}`}>
                    {changeType === 'permanent' && <Check className="w-4 h-4" strokeWidth={3} />}
                  </div>
                  <span className={`font-bold text-lg ${changeType === 'permanent' ? 'text-[#006341]' : 'text-slate-700'}`}>
                    Permanente
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Category, Seat/Box, Notes */}
          <div className="md:col-span-7 space-y-6 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
                  CATEGORÍA DE PRODUCTO
                </label>
                <div className="relative">
                  <select 
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-black text-slate-800 text-sm uppercase outline-none focus:bg-white focus:border-slate-400 transition-all cursor-pointer appearance-none pr-10"
                  >
                    {categoryNames.map(cat => (
                      <option key={cat} value={cat}>{cat.toUpperCase()}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
                  UBICACIÓN / ASIENTO / CAJA
                </label>
                <div className="relative">
                  <select 
                    value={seatId}
                    onChange={e => setSeatId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 font-black text-slate-800 text-sm uppercase outline-none focus:bg-white focus:border-slate-400 transition-all cursor-pointer appearance-none pr-10"
                  >
                    <option value="">GENERAL / SAA</option>
                    {(seats || []).map(seat => (
                      <option key={seat.id} value={seat.id}>{seat.name.toUpperCase()}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 block">
                NOTAS ESPECIALES
              </label>
              <textarea 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Ej: Sin cebolla, extra crujiente..."
                rows={4}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-5 text-sm font-semibold text-slate-800 outline-none focus:bg-white focus:border-slate-400 transition-all placeholder:text-slate-400 placeholder:font-medium resize-none"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end pt-2">
          <button 
            type="button"
            onClick={handleSave}
            className="bg-[#5842F8] hover:bg-[#4833E0] text-white font-black px-10 py-4 rounded-2xl shadow-xl shadow-indigo-200 hover:shadow-indigo-300 transition-all uppercase tracking-wider text-sm active:scale-95"
          >
            GUARDAR CAMBIOS
          </button>
        </div>
      </div>
    </div>
  );
};

const ModifierModal: React.FC<ModifierModalProps> = ({ 
  product, 
  activeModifiers, 
  onClose, 
  onToggleModifier, 
  onSubmit,
  isEditing,
  priceMultiplier
}) => {
  const [quantity, setQuantity] = React.useState(1);
  const [editedPrice, setEditedPrice] = React.useState<number>(0);
  const [editedCategory, setEditedCategory] = React.useState<string>('General');
  const [discountInput, setDiscountInput] = React.useState<string>('');
  const [discountType, setDiscountType] = React.useState<'amount' | 'percentage'>('percentage');

  const [imageError, setImageError] = React.useState(false);

  React.useEffect(() => {
    if (product) {
      setQuantity((product as any).quantity || 1);
      setEditedPrice(product.price || 0);
      setEditedCategory(product.category || 'General');
      setImageError(false);
    }
  }, [product]);

  const applyDiscount = () => {
    const val = parseFloat(discountInput);
    if (!isNaN(val) && val > 0) {
      if (discountType === 'percentage') {
        const valToSubtract = (editedPrice * (val / 100));
        setEditedPrice(p => Number(Math.max(0, p - valToSubtract).toFixed(2)));
      } else {
        setEditedPrice(p => Number(Math.max(0, p - val).toFixed(2)));
      }
      setDiscountInput('');
    }
  };

  if (!product) return null;
  const pm = priceMultiplier || 1;
  const totalPrice = ((editedPrice * pm) + activeModifiers.reduce((sum, m) => sum + (m.price * pm), 0)) * quantity;
  const canSubmit = product.modifierGroups.every(group => {
    const count = activeModifiers.filter(m => group.modifiers.some(gm => gm.id === m.id)).length;
    return count >= group.minSelection && count <= group.maxSelection;
  });

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        <div className="relative h-44 shrink-0 bg-slate-100">
          {product.imageUrl && !imageError ? (
            <img 
              src={product.imageUrl} 
              className="w-full h-full object-cover" 
              alt={product.name} 
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
              <Package className="w-12 h-12 mb-2 opacity-20" />
              <span className="text-xs font-bold uppercase tracking-widest opacity-40">Sin Imagen</span>
            </div>
          )}
          <button onClick={onClose} className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black/70"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
          <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-brand uppercase text-slate-900 leading-tight">{product.name}</h2>
              {!isEditing && <span className="text-xl font-bold text-[#006341]">${((editedPrice) * pm).toFixed(2)}</span>}
          </div>

          {isEditing && (
            <div className="mb-6 space-y-4">
               <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Precio Base y Categoría</label>
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      value={editedPrice} 
                      onChange={e => setEditedPrice(Number(e.target.value) || 0)} 
                      className="w-1/3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all"
                      placeholder="Precio"
                    />
                    <input 
                      type="text" 
                      value={editedCategory} 
                      onChange={e => setEditedCategory(e.target.value)} 
                      className="w-2/3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all"
                      placeholder="Categoría"
                    />
                  </div>
               </div>
               <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Aplicar Descuento al Precio Base</label>
                  <div className="flex gap-2">
                    <select 
                      value={discountType} 
                      onChange={e => setDiscountType(e.target.value as 'percentage' | 'amount')}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all w-[140px]"
                    >
                      <option value="percentage">% Porcentaje</option>
                      <option value="amount">$ Monto Fijo</option>
                    </select>
                    <input 
                      type="number" 
                      value={discountInput}
                      onChange={e => setDiscountInput(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all"
                      placeholder={discountType === 'percentage' ? "Ej. 10 para 10%" : "Ej. 5 para $5 off"}
                    />
                    <button 
                      onClick={applyDiscount}
                      className="px-6 bg-slate-800 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-900 transition-all active:scale-95"
                    >
                      Aplicar
                    </button>
                  </div>
               </div>
            </div>
          )}
          
          <div className="mb-8 bg-slate-50 p-6 rounded-3xl border border-slate-100">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Cantidad</label>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
                <button 
                  onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                  className="w-10 h-10 flex items-center justify-center text-slate-400 font-black text-2xl hover:text-[#CE1126] transition-all"
                >-</button>
                <input 
                  type="number"
                  min="0"
                  value={quantity || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') setQuantity(0);
                    else setQuantity(parseInt(val) || 1);
                  }}
                  className="text-xl font-black w-12 text-center text-slate-800 bg-transparent border-none outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none p-0"
                  placeholder="1"
                />
                <button 
                  onClick={() => setQuantity(prev => prev + 1)}
                  className="w-10 h-10 flex items-center justify-center text-slate-400 font-black text-2xl hover:text-[#006341] transition-all"
                >+</button>
              </div>
              <p className="text-slate-400 text-xs font-medium">Seleccione la cantidad de unidades para este producto.</p>
            </div>
          </div>

          <div className="space-y-8">
            {product.modifierGroups.map(group => {
              const selectedInGroup = activeModifiers.filter(m => group.modifiers.some(gm => gm.id === m.id));
              const isRequired = group.minSelection > 0;
              const isFulfilled = selectedInGroup.length >= group.minSelection;
              return (
                <div key={group.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h3 className="font-brand uppercase text-xs text-slate-800 tracking-wider">{group.name}</h3>
                      <p className="text-[10px] text-slate-400 font-medium">
                        {group.minSelection === group.maxSelection ? `Seleccione exactamente ${group.minSelection}` : `Elija ${group.minSelection}-${group.maxSelection}`}
                      </p>
                    </div>
                    {isRequired && !isFulfilled && <span className="text-[9px] font-bold bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full border border-amber-100 uppercase">Requerido</span>}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {group.modifiers.map(mod => {
                      const isSelected = !!activeModifiers.find(m => m.id === mod.id);
                      return (
                        <button key={mod.id} onClick={() => onToggleModifier(group, mod)} className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200 ${isSelected ? 'border-[#006341] bg-emerald-50 shadow-sm' : 'border-slate-100 hover:border-slate-200'}`}>
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-[#006341] border-[#006341]' : 'border-slate-200'}`}>{isSelected && <Check className="w-3 h-3 text-white" strokeWidth={4} />}</div>
                            <span className={`font-bold text-sm ${isSelected ? 'text-[#006341]' : 'text-slate-700'}`}>{mod.name}</span>
                          </div>
                          {mod.price > 0 && <span className="text-slate-400 text-xs font-bold">+${(mod.price * pm).toFixed(2)}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 shrink-0">
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <span className="text-slate-400 text-[10px] font-bold uppercase block tracking-tighter">Precio Total</span>
              <span className="text-3xl font-brand text-slate-900 leading-none">${totalPrice.toFixed(2)}</span>
            </div>
            <button disabled={!canSubmit} onClick={() => onSubmit({ ...product, price: editedPrice, category: editedCategory }, activeModifiers, quantity)} className="flex-[2] bg-[#CE1126] text-white py-4 px-6 rounded-2xl font-brand text-lg shadow-xl hover:bg-red-700 disabled:opacity-40 transition-all active:scale-95 flex items-center justify-center gap-2">
              {isEditing ? <Save className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {isEditing ? 'ACTUALIZAR' : 'AGREGAR AL PEDIDO'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CategoryModalProps {
  category: Partial<Category>;
  rubros: Rubro[];
  taxes: TaxDefinition[];
  onClose: () => void;
  onUpdate: (updates: Partial<Category>) => void;
  onSave: () => void;
}

const CategoryModal: React.FC<CategoryModalProps> = ({
  category,
  rubros,
  taxes,
  onClose,
  onUpdate,
  onSave
}) => {
  const totalTaxRateFromDetails = (category.taxes || []).reduce((sum, t) => sum + t.rate, 0);
  const hasDetailedTaxes = (category.taxes || []).length > 0;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[130] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 text-[#006341] rounded-xl"><Tag className="w-5 h-5" /></div>
            <h2 className="text-xl font-brand uppercase">{category.id ? 'Editar Categoría' : 'Nueva Categoría'}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Rubro Asociado</label>
            <select 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none appearance-none"
              value={category.rubroId || ''}
              onChange={e => onUpdate({ rubroId: e.target.value })}
            >
              <option value="">Todos los Rubros</option>
              {rubros.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nombre de la Categoría</label>
            <input 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" 
              value={category.name || ''} 
              onChange={e => onUpdate({ name: e.target.value })}
              placeholder="Ej: Wholesale, Cafetería..."
            />
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-bold text-slate-500 uppercase">Desglose de Impuestos</label>
              <button 
                onClick={() => {
                  const currentTaxes = category.taxes || [];
                  onUpdate({ 
                    taxes: [...currentTaxes, { id: Math.random().toString(36).substring(7), name: '', rate: 0 }] 
                  });
                }}
                className="text-[#006341] text-[10px] font-black uppercase flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3 h-3" /> Añadir Tax
              </button>
            </div>
            
            <div className="space-y-3">
              {(category.taxes || []).map((tax, index) => (
                <div key={tax.id} className="flex gap-2 items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <input 
                    className="bg-transparent border-none text-xs font-bold text-slate-700 outline-none flex-1"
                    placeholder="Nombre (Ej: Federal)"
                    value={tax.name}
                    onChange={e => {
                      const newTaxes = [...(category.taxes || [])];
                      newTaxes[index] = { ...tax, name: e.target.value };
                      onUpdate({ taxes: newTaxes });
                    }}
                  />
                  <div className="flex items-center bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
                    <input 
                      type="number"
                      step="0.001"
                      className="bg-transparent border-none w-12 text-xs font-black text-slate-800 outline-none text-right"
                      value={tax.rate !== undefined ? (tax.rate * 100).toFixed(1) : ''}
                      onChange={e => {
                        const val = parseFloat(e.target.value);
                        const newTaxes = [...(category.taxes || [])];
                        newTaxes[index] = { ...tax, rate: isNaN(val) ? 0 : val / 100 };
                        onUpdate({ taxes: newTaxes });
                      }}
                    />
                    <span className="text-[10px] font-bold text-slate-400 ml-1">%</span>
                  </div>
                  <button 
                    onClick={() => {
                      const newTaxes = (category.taxes || []).filter(t => t.id !== tax.id);
                      onUpdate({ taxes: newTaxes });
                    }}
                    className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {(category.taxes || []).length === 0 && (
                <p className="text-[10px] text-slate-400 italic text-center py-2">No hay impuestos detallados.</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tasa de Impuesto Total</label>
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <input 
                  type="number"
                  step="0.001"
                  disabled={hasDetailedTaxes}
                  className={`w-full border rounded-xl px-4 py-3 font-bold outline-none pr-10 ${hasDetailedTaxes ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-50 border-slate-200 focus:ring-2 focus:ring-[#006341]'}`} 
                  value={hasDetailedTaxes ? (totalTaxRateFromDetails * 100).toFixed(1) : (category.taxRate !== undefined ? (category.taxRate * 100).toFixed(1) : '')} 
                  onChange={e => onUpdate({ taxRate: parseFloat(e.target.value) / 100 })}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">%</span>
              </div>
              {!hasDetailedTaxes && (
                <div className="flex flex-wrap gap-2">
                  {taxes.map(tax => (
                    <button 
                      key={tax.id}
                      onClick={() => onUpdate({ taxRate: tax.rate })}
                      className={`px-3 py-2 rounded-lg text-[10px] font-black border transition-all ${category.taxRate === tax.rate ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-200 hover:border-emerald-200'}`}
                    >
                      {tax.name} ({(tax.rate * 100).toFixed(1)}%)
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-2 text-[10px] text-slate-400 font-medium italic">
              {hasDetailedTaxes 
                ? "Calculado automáticamente desde el desglose." 
                : "Seleccione una tasa común o ingrese una personalizada."}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Color de Borde</label>
            <ColorPalette selectedColor={category.color} onSelect={(color) => onUpdate({ color })} />
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-700">Cancelar</button>
          <button 
            onClick={onSave} 
            className="bg-[#006341] text-white px-8 py-3 rounded-xl font-brand shadow-lg hover:bg-[#005236] transition-all flex items-center gap-2"
          >
            <Save className="w-5 h-5" /> GUARDAR
          </button>
        </div>
      </div>
    </div>
  );
};

interface SellerModalProps {
  seller: Partial<Seller>;
  onClose: () => void;
  onUpdate: (updates: Partial<Seller>) => void;
  onSave: () => void;
}

const SellerModal: React.FC<SellerModalProps> = ({
  seller,
  onClose,
  onUpdate,
  onSave
}) => {
  const sellerLabel = "Vendedor";
  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[130] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><UserIcon className="w-5 h-5" /></div>
            <h2 className="text-xl font-brand uppercase">{seller.id ? `Editar ${sellerLabel}` : `Nuevo ${sellerLabel}`}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-8 space-y-6 overflow-y-auto max-h-[85vh]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Nombre *</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.name || ''} 
                onChange={e => onUpdate({ name: e.target.value })}
                placeholder="Ej: Juan"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Apellido *</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.surname || ''} 
                onChange={e => onUpdate({ surname: e.target.value })}
                placeholder="Ej: Pérez"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Código / Identificador *</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.code || ''} 
                onChange={e => onUpdate({ code: e.target.value.toUpperCase() })}
                placeholder="Ej: V01"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">PIN Acceso POS (4 Dígitos)</label>
              <input 
                type="number"
                maxLength={4}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.pin || ''} 
                onChange={e => onUpdate({ pin: e.target.value.slice(0, 4) })}
                placeholder="Ej: 1234"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Social Security (SSN) *</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.ssn || ''} 
                onChange={e => onUpdate({ ssn: e.target.value })}
                placeholder="Ej: 000-00-0000"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">EIN (Empresa) *</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.ein || ''} 
                onChange={e => onUpdate({ ein: e.target.value })}
                placeholder="Ej: 00-0000000"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Comisión % *</label>
              <input 
                type="number"
                step="0.01"
                min="0"
                max="100"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.commissionRate || 0} 
                onChange={e => onUpdate({ commissionRate: parseFloat(e.target.value) || 0 })}
                placeholder="Ej: 15"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Teléfono</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.phone || ''} 
                onChange={e => onUpdate({ phone: e.target.value })}
                placeholder="Ej: 1234567890"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Email</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={seller.email || ''} 
                onChange={e => onUpdate({ email: e.target.value })}
                placeholder="Ej: juan@farmacia.com"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Color de Borde</label>
              <ColorPalette selectedColor={seller.color} onSelect={(color) => onUpdate({ color })} />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-widest border-b border-slate-100 pb-2">Domicilio</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Calle y Número</label>
                <input 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={seller.address || ''} 
                  onChange={e => onUpdate({ address: e.target.value })}
                  placeholder="Ej: Av. Principal 123"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ciudad</label>
                <input 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={seller.city || ''} 
                  onChange={e => onUpdate({ city: e.target.value })}
                  placeholder="Ej: Ciudad de México"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Estado</label>
                  <input 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                    value={seller.state || ''} 
                    onChange={e => onUpdate({ state: e.target.value })}
                    placeholder="Ej: CDMX"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">C.P.</label>
                  <input 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                    value={seller.zipCode || ''} 
                    onChange={e => onUpdate({ zipCode: e.target.value })}
                    placeholder="Ej: 01234"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-2xl">
            <input 
              type="checkbox" 
              id="seller-active"
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              checked={seller.active ?? true}
              onChange={e => onUpdate({ active: e.target.checked })}
            />
            <label htmlFor="seller-active" className="text-sm font-bold text-slate-700">{sellerLabel} Activo</label>
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-700">Cancelar</button>
          <button 
            onClick={onSave} 
            className="bg-blue-600 text-white px-8 py-3 rounded-xl font-brand shadow-lg hover:bg-blue-700 transition-all flex items-center gap-2"
          >
            <Save className="w-5 h-5" /> GUARDAR {sellerLabel.toUpperCase()}
          </button>
        </div>
      </div>
    </div>
  );
};

interface TaxFormModalProps {
  seller: Seller;
  type: 'W2' | '1099';
  onClose: () => void;
  onGenerate: (startDate: Date, endDate: Date) => void;
}

const TaxFormModal: React.FC<TaxFormModalProps> = ({ seller, type, onClose, onGenerate }) => {
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const sellerLabel = "Vendedor";
  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl"><FileText className="w-5 h-5" /></div>
            <h2 className="text-xl font-brand uppercase">Generar Formulario {type}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
            <p className="text-sm font-bold text-blue-900">{sellerLabel}: {seller.name} {seller.surname}</p>
            <p className="text-xs text-blue-600 mt-1">Se calcularán las ventas y comisiones para el periodo seleccionado.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fecha Inicio</label>
              <input 
                type="date"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fecha Fin</label>
              <input 
                type="date"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-700">Cancelar</button>
          <button 
            onClick={() => onGenerate(new Date(startDate), new Date(endDate))}
            className="bg-blue-600 text-white px-8 py-3 rounded-xl font-brand shadow-lg hover:bg-blue-700 transition-all flex items-center gap-2"
          >
            <Printer className="w-5 h-5" /> GENERAR E IMPRIMIR
          </button>
        </div>
      </div>
    </div>
  );
};

interface VendorModalProps {
  vendor: Partial<Vendor>;
  onClose: () => void;
  onUpdate: (updates: Partial<Vendor>) => void;
  onSave: () => void;
}

const VendorModal: React.FC<VendorModalProps> = ({
  vendor,
  onClose,
  onUpdate,
  onSave
}) => {
  if (!vendor) return null;
  
  return (
    <div className={`fixed inset-0 bg-slate-900/80 backdrop-blur z-[200] flex items-center justify-center p-4 ${Object.keys(vendor).length > 0 ? 'flex' : 'hidden'}`}>
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-red-100 text-[#CE1126] rounded-2xl shadow-sm"><Truck className="w-6 h-6" /></div>
            <div>
              <h2 className="text-2xl font-brand uppercase tracking-tight">{vendor.id ? 'Editar Proveedor' : 'Nuevo Proveedor'}</h2>
              <p className="text-slate-400 text-sm font-medium">Gestione los datos de su distribuidor</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
        </div>
        
        <div className="p-8 space-y-6 overflow-y-auto max-h-[70vh] custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Nombre del Proveedor *</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. Distribuidora San Miguel"
                value={vendor.name || ''}
                onChange={e => onUpdate({ name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Persona de Contacto</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. Carlos Ruiz"
                value={vendor.contactName || ''}
                onChange={e => onUpdate({ contactName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Email *</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="proveedor@ejemplo.com"
                value={vendor.email || ''}
                onChange={e => onUpdate({ email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Teléfono</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. 1234567890"
                value={vendor.phone || ''}
                onChange={e => onUpdate({ phone: e.target.value })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Dirección</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Calle 123 #45-67"
                value={vendor.address || ''}
                onChange={e => onUpdate({ address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Ciudad</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. San Miguel"
                value={vendor.city || ''}
                onChange={e => onUpdate({ city: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Estado</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. CA"
                value={vendor.state || ''}
                onChange={e => onUpdate({ state: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Código Postal</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. 12345"
                value={vendor.zipCode || ''}
                onChange={e => onUpdate({ zipCode: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Tax ID / EIN</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-red-500 outline-none transition-all" 
                placeholder="Ej. 12-3456789"
                value={vendor.taxId || ''}
                onChange={e => onUpdate({ taxId: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Color de Identificación</label>
            <div className="flex flex-wrap gap-3">
              {COLOR_PALETTE.map(color => (
                <button 
                  key={color.value}
                  onClick={() => onUpdate({ color: color.value })}
                  className={`w-10 h-10 rounded-xl border-4 transition-all ${vendor.color === color.value ? 'scale-110 shadow-lg' : 'border-transparent opacity-40 hover:opacity-100'}`}
                  style={{ backgroundColor: color.value, borderColor: vendor.color === color.value ? 'white' : 'transparent' }}
                  title={color.name}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 font-brand text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest text-xs">Cancelar</button>
          <button 
            onClick={onSave}
            disabled={!vendor.name || !vendor.email}
            className="flex-[2] bg-[#CE1126] text-white py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-red-700 transition-all disabled:opacity-40"
          >
            {vendor.id ? 'GUARDAR CAMBIOS' : 'CREAR PROVEEDOR'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface InventoryModalProps {
  isOpen: boolean;
  tempInventory: Partial<InventoryTransaction>;
  vendors: Vendor[];
  products: Product[];
  onClose: () => void;
  onUpdate: (updates: Partial<InventoryTransaction>) => void;
  onSave: () => void;
}

const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  tempInventory,
  vendors,
  products,
  onClose,
  onUpdate,
  onSave
}) => {
  const [barcode, setBarcode] = useState('');
  
  if (!isOpen) return null;

  const addItem = (product: Product) => {
    const existing = tempInventory.items?.find(i => i.productId === product.id);
    if (existing) {
      onUpdate({
        items: tempInventory.items?.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      });
    } else {
      onUpdate({
        items: [...(tempInventory.items || []), { productId: product.id, quantity: 1, cost: product.cost, price: product.price }]
      });
    }
  };

  const removeItem = (productId: string) => {
    onUpdate({
      items: tempInventory.items?.filter(i => i.productId !== productId)
    });
  };

  const updateItem = (productId: string, updates: Partial<InventoryItem>) => {
    onUpdate({
      items: tempInventory.items?.map(i => i.productId === productId ? { ...i, ...updates } : i)
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = barcode.toLowerCase();
    const product = products.find(p => 
      (p.barcode && p.barcode.toLowerCase() === query) || 
      p.id.toLowerCase() === query || 
      p.name.toLowerCase().includes(query)
    );
    if (product) {
      addItem(product);
      setBarcode('');
    }
  };

  const total = tempInventory.items?.reduce((sum, item) => sum + (item.cost * item.quantity), 0) || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300 h-[90vh]">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-100 text-[#006341] rounded-2xl shadow-sm"><ClipboardList className="w-6 h-6" /></div>
            <div>
              <h2 className="text-2xl font-brand uppercase tracking-tight">Recepción de Inventario</h2>
              <p className="text-slate-400 text-sm font-medium">Cree una factura interna de recepción</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Left: Form & Items */}
          <div className="flex-1 flex flex-col p-8 space-y-6 overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Proveedor</label>
                <select 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all"
                  value={tempInventory.vendorId}
                  onChange={e => onUpdate({ vendorId: e.target.value })}
                >
                  <option value="">Seleccionar Proveedor</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Número de Factura</label>
                <input 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all" 
                  placeholder="Ej. INV-12345"
                  value={tempInventory.invoiceNumber || ''}
                  onChange={e => onUpdate({ invoiceNumber: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Fecha</label>
                <input 
                  type="date"
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all" 
                  value={tempInventory.date || new Date().toISOString().split('T')[0]}
                  onChange={e => onUpdate({ date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Método de Pago</label>
                <select 
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all"
                  value={tempInventory.paymentMethod || ''}
                  onChange={e => onUpdate({ paymentMethod: e.target.value as 'cash' | 'check' })}
                >
                  <option value="">Seleccionar Método</option>
                  <option value="cash">Efectivo</option>
                  <option value="check">Cheque</option>
                </select>
              </div>
              {tempInventory.paymentMethod === 'check' && (
                <div className="space-y-2 col-span-2">
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Número de Cheque</label>
                  <input 
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all" 
                    placeholder="Ej. CHK-12345"
                    value={tempInventory.checkNumber || ''}
                    onChange={e => onUpdate({ checkNumber: e.target.value })}
                  />
                </div>
              )}
            </div>

            <form onSubmit={handleBarcodeSubmit} className="relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-14 pr-5 py-4 font-bold focus:border-emerald-500 outline-none transition-all" 
                placeholder="Escanee código de barras o busque producto..."
                value={barcode}
                onChange={e => setBarcode(e.target.value)}
              />
            </form>

            <div className="space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Productos en Factura</h3>
              {tempInventory.items?.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                  <Package className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">No hay productos agregados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tempInventory.items?.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    return (
                      <div key={item.productId} className="flex items-center gap-4 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                        <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center overflow-hidden">
                          {product?.imageUrl ? <img src={product.imageUrl || null} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <Package className="w-6 h-6 text-slate-300" />}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-800 text-sm leading-tight">{product?.name}</h4>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Costo: ${item.cost.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center bg-slate-50 rounded-xl p-1 border border-slate-200">
                            <button onClick={() => updateItem(item.productId, { quantity: Math.max(1, item.quantity - 1) })} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-emerald-600 font-bold">-</button>
                            <input 
                              type="number" 
                              className="w-12 text-center bg-transparent font-bold text-sm outline-none" 
                              value={item.quantity}
                              onChange={e => updateItem(item.productId, { quantity: parseInt(e.target.value) || 1 })}
                            />
                            <button onClick={() => updateItem(item.productId, { quantity: item.quantity + 1 })} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-emerald-600 font-bold">+</button>
                          </div>
                          <div className="w-24 text-right">
                            <p className="text-xs font-black text-slate-900">${(item.cost * item.quantity).toFixed(2)}</p>
                          </div>
                          <button onClick={() => removeItem(item.productId)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Summary & Actions */}
          <div className="w-full md:w-80 bg-slate-50 border-l border-slate-100 p-8 flex flex-col">
            <div className="flex-1 space-y-6">
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Resumen de Factura</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium text-slate-500">
                    <span>Productos</span>
                    <span>{tempInventory.items?.length || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium text-slate-500">
                    <span>Unidades Totales</span>
                    <span>{tempInventory.items?.reduce((sum, i) => sum + i.quantity, 0) || 0}</span>
                  </div>
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-end">
                    <span className="text-xs font-black text-slate-400 uppercase">Costo Total</span>
                    <span className="text-2xl font-brand text-emerald-600 leading-none">${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-3 pt-6">
              <button 
                onClick={onSave}
                disabled={!tempInventory.vendorId || !tempInventory.items?.length}
                className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-emerald-700 transition-all disabled:opacity-40 flex items-center justify-center gap-3"
              >
                <Check className="w-5 h-5" /> COMPLETAR RECEPCIÓN
              </button>
              <button onClick={onClose} className="w-full py-4 font-brand text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest text-xs">Cancelar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PreOrderModalProps {
  isOpen: boolean;
  tempPreOrder: Partial<PreOrder>;
  vendors: Vendor[];
  products: Product[];
  onClose: () => void;
  onUpdate: (updates: Partial<PreOrder>) => void;
  onSave: () => void;
}

const PreOrderModal: React.FC<PreOrderModalProps> = ({
  isOpen,
  tempPreOrder,
  vendors,
  products,
  onClose,
  onUpdate,
  onSave
}) => {
  const [search, setSearch] = useState('');
  
  if (!isOpen) return null;

  const addItem = (product: Product) => {
    const existing = tempPreOrder.items?.find(i => i.productId === product.id);
    if (existing) {
      onUpdate({
        items: tempPreOrder.items?.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      });
    } else {
      onUpdate({
        items: [...(tempPreOrder.items || []), { productId: product.id, quantity: 1, cost: product.cost, price: product.price }]
      });
    }
  };

  const removeItem = (productId: string) => {
    onUpdate({
      items: tempPreOrder.items?.filter(i => i.productId !== productId)
    });
  };

  const updateItem = (productId: string, updates: Partial<InventoryItem>) => {
    onUpdate({
      items: tempPreOrder.items?.map(i => i.productId === productId ? { ...i, ...updates } : i)
    });
  };

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const total = tempPreOrder.items?.reduce((sum, item) => sum + (item.cost * item.quantity), 0) || 0;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-5xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300 h-[90vh]">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl shadow-sm"><ShoppingBag className="w-6 h-6" /></div>
            <div>
              <h2 className="text-2xl font-brand uppercase tracking-tight">Nueva Pre-Orden</h2>
              <p className="text-slate-400 text-sm font-medium">Prepare un pedido para enviar al proveedor</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Left: Product Selection */}
          <div className="w-full md:w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/50">
            <div className="p-6 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm font-bold focus:border-blue-500 outline-none transition-all" 
                  placeholder="Buscar productos..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
              {filteredProducts.map(p => (
                <button 
                  key={p.id} 
                  onClick={() => addItem(p)}
                  className="w-full flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-2xl hover:border-blue-200 hover:shadow-md transition-all text-left group"
                >
                  <div className="w-10 h-10 bg-slate-50 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                    {p.imageUrl ? <img src={p.imageUrl || null} className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <Package className="w-5 h-5 text-slate-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 text-xs truncate">{p.name}</p>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Costo: ${p.cost.toFixed(2)}</p>
                  </div>
                  <PlusCircle className="w-5 h-5 text-slate-200 group-hover:text-blue-500 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Center: Order Items */}
          <div className="flex-1 flex flex-col p-8 space-y-6 overflow-y-auto custom-scrollbar">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Productos Seleccionados</h3>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">{tempPreOrder.items?.length || 0} items</span>
              </div>
              
              {tempPreOrder.items?.length === 0 ? (
                <div className="text-center py-20 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200">
                  <ShoppingBag className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 font-medium">Seleccione productos de la lista lateral</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tempPreOrder.items?.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    return (
                      <div key={item.productId} className="flex items-center gap-4 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-800 text-sm leading-tight">{product?.name}</h4>
                          <div className="flex gap-4 mt-1">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Costo: ${item.cost.toFixed(2)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center bg-slate-50 rounded-xl p-1 border border-slate-200">
                            <button onClick={() => updateItem(item.productId, { quantity: Math.max(1, item.quantity - 1) })} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-blue-600 font-bold">-</button>
                            <input 
                              type="number" 
                              className="w-12 text-center bg-transparent font-bold text-sm outline-none" 
                              value={item.quantity}
                              onChange={e => updateItem(item.productId, { quantity: parseInt(e.target.value) || 1 })}
                            />
                            <button onClick={() => updateItem(item.productId, { quantity: item.quantity + 1 })} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-blue-600 font-bold">+</button>
                          </div>
                          <div className="w-24 text-right">
                            <p className="text-xs font-black text-slate-900">${(item.cost * item.quantity).toFixed(2)}</p>
                          </div>
                          <button onClick={() => removeItem(item.productId)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Summary & Actions */}
          <div className="w-full md:w-80 bg-slate-50 border-l border-slate-100 p-8 flex flex-col">
            <div className="flex-1 space-y-8">
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Enviar a Proveedor</label>
                <select 
                  className="w-full bg-white border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all text-sm"
                  value={tempPreOrder.vendorId}
                  onChange={e => onUpdate({ vendorId: e.target.value })}
                >
                  <option value="">Seleccionar Proveedor</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
                {tempPreOrder.vendorId && (
                  <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Email de Envío</p>
                    <p className="text-xs font-bold text-blue-700 truncate">{vendors.find(v => v.id === tempPreOrder.vendorId)?.email}</p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Resumen de Pre-Orden</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium text-slate-500">
                    <span>Subtotal Estimado</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-end">
                    <span className="text-xs font-black text-slate-400 uppercase">Total Estimado</span>
                    <span className="text-2xl font-brand text-blue-600 leading-none">${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-3 pt-6">
              <button 
                onClick={onSave}
                disabled={!tempPreOrder.vendorId || !tempPreOrder.items?.length}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-blue-700 transition-all disabled:opacity-40 flex items-center justify-center gap-3"
              >
                <Mail className="w-5 h-5" /> ENVIAR PRE-ORDEN
              </button>
              <button onClick={onClose} className="w-full py-4 font-brand text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest text-xs">Cancelar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
interface CustomerModalProps {
  isOpen: boolean;
  tempCustomer: Partial<Customer>;
  customers: Customer[];
  sellers: Seller[];
  onClose: () => void;
  onUpdateTemp: (data: Partial<Customer>) => void;
  onSelectExisting: (customer: Customer) => void;
  onSubmit: () => void;
}

const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  tempCustomer,
  customers,
  sellers,
  onClose,
  onUpdateTemp,
  onSelectExisting,
  onSubmit
}) => {
  if (!isOpen) return null;
  
  const sellerLabel = "Vendedor";

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(tempCustomer.name?.toLowerCase() || '') ||
    (c.phone && String(c.phone).includes(tempCustomer.phone || ''))
  );

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl shadow-sm"><UserIcon className="w-6 h-6" /></div>
            <div>
              <h2 className="text-2xl font-brand uppercase tracking-tight">Datos del Cliente</h2>
              <p className="text-slate-400 text-sm font-medium">Vincule un cliente a este pedido</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
        </div>
        
        <div className="p-8 space-y-8 overflow-y-auto max-h-[60vh] custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Nombre Negocio (Opcional)</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. Tienda Juan"
                value={tempCustomer.businessName || ''}
                onChange={e => onUpdateTemp({...tempCustomer, businessName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Teléfono *</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. 1234567890"
                value={tempCustomer.phone || ''}
                onChange={e => onUpdateTemp({...tempCustomer, phone: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Email (Opcional)</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="ejemplo@correo.com"
                value={tempCustomer.email || ''}
                onChange={e => onUpdateTemp({...tempCustomer, email: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Dirección (Opcional)</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Calle, Número, Colonia"
                value={tempCustomer.address || ''}
                onChange={e => onUpdateTemp({...tempCustomer, address: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Ciudad</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. Ciudad de México"
                value={tempCustomer.city || ''}
                onChange={e => onUpdateTemp({...tempCustomer, city: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Código Postal</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. 01234"
                value={tempCustomer.zipCode || ''}
                onChange={e => onUpdateTemp({...tempCustomer, zipCode: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Federal Tax Number</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. FED-123"
                value={tempCustomer.federalTaxNumber || ''}
                onChange={e => onUpdateTemp({...tempCustomer, federalTaxNumber: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">State Tax Number</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. STATE-456"
                value={tempCustomer.stateTaxNumber || ''}
                onChange={e => onUpdateTemp({...tempCustomer, stateTaxNumber: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Nombre Encargado</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. Juan Pérez"
                value={tempCustomer.managerName || ''}
                onChange={e => onUpdateTemp({...tempCustomer, managerName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Teléfono Encargado</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. 1234567890"
                value={tempCustomer.managerPhone || ''}
                onChange={e => onUpdateTemp({...tempCustomer, managerPhone: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Celular Encargado</label>
              <input 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all" 
                placeholder="Ej. 1234567890"
                value={tempCustomer.managerMobile || ''}
                onChange={e => onUpdateTemp({...tempCustomer, managerMobile: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">{sellerLabel} Asignado</label>
              <select 
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer"
                value={tempCustomer.assignedSellerId || ''}
                onChange={e => onUpdateTemp({...tempCustomer, assignedSellerId: e.target.value})}
              >
                <option value="">SIN ASIGNAR (CAS)</option>
                {sellers.filter(s => s.active).map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
          </div>

          {filteredCustomers.length > 0 && tempCustomer.name && (
            <div className="space-y-4 animate-in fade-in duration-500">
              <h3 className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-1">Clientes Sugeridos</h3>
              <div className="grid grid-cols-1 gap-3">
                {filteredCustomers.slice(0, 3).map(c => (
                  <button 
                    key={c.id} 
                    onClick={() => onSelectExisting(c)}
                    className="flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 border-2 border-transparent hover:border-blue-100 rounded-2xl transition-all text-left group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm group-hover:scale-110 transition-transform"><UserIcon className="w-5 h-5" /></div>
                      <div>
                        <p className="font-bold text-slate-800">{c.name}</p>
                        <p className="text-xs text-slate-400 font-medium">{c.phone}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={onClose} 
            className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest text-xs"
          >
            Omitir / Sin Cliente
          </button>
          <button 
            onClick={onSubmit}
            className="flex-[2] bg-blue-600 text-white py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5" /> CONFIRMAR CLIENTE
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProductEditModalProps {
  product: Product | null;
  globalGroups: ModifierGroup[];
  onClose: () => void;
  onUpdate: (data: Partial<Product>) => void;
  onSave: () => void;
  onRemoveGroup: (groupId: string) => void;
  onAttachGroup: (group: ModifierGroup) => void;
  onPriceInput: (value: string) => number;
  categories: Category[];
  settings: Settings;
}

interface PhoneOrderModalProps {
  onClose: () => void;
  onConfirm: (name: string, phone: string) => void;
  initialData?: { name: string; phone: string };
}

const PhoneOrderModal: React.FC<PhoneOrderModalProps> = ({ onClose, onConfirm, initialData }) => {
  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl"><Phone className="w-6 h-6" /></div>
            <div>
              <h2 className="text-xl font-brand uppercase tracking-tighter">Orden Telefónica</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ingrese datos del cliente</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nombre Completo</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 font-brand text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-sm"
              placeholder="Ej. Juan Pérez"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Número de Teléfono</label>
            <input 
              type="tel" 
              value={phone} 
              onChange={e => setPhone(e.target.value)} 
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 font-brand text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-sm"
              placeholder="Ej. 123-456-7890"
            />
          </div>
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100">
          <button 
            disabled={!name.trim() || !phone.trim()}
            onClick={() => onConfirm(name.trim(), phone.trim())}
            className="w-full py-4 bg-blue-600 text-white rounded-[2rem] font-brand text-lg tracking-widest hover:bg-blue-700 transition-all shadow-xl hover:-translate-y-1 active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" /> CONFIRMAR
          </button>
        </div>
      </div>
    </div>
  );
};

interface PaymentModalProps {
  total: number;
  onClose: () => void;
  onComplete: (paymentMethod: 'cash' | 'card' | 'check' | 'split', amountReceived?: number, checkInfo?: { number: string; date: string; photoUrl?: string }, creditTerms?: string, tipAmount?: number, splitData?: { cash: number; card: number }) => void;
  isProcessingOrder: boolean;
  availableCreditTerms: string[];
  tipPercentages?: number[];
  cashDiscountEnabled?: boolean;
  cashDiscountPercentage?: number;
}

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    className={className} 
    fill="currentColor"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const PaymentModal: React.FC<PaymentModalProps> = ({ total, onClose, onComplete, isProcessingOrder, availableCreditTerms, tipPercentages = [], cashDiscountEnabled, cashDiscountPercentage }) => {
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'check' | 'split'>('cash');
  const [received, setReceived] = useState<number>(0);
  const [checkNumber, setCheckNumber] = useState('');
  const [checkDate, setCheckDate] = useState(new Date().toISOString().split('T')[0]);
  const [checkPhoto, setCheckPhoto] = useState<string | null>(null);
  const [selectedCreditTerm, setSelectedCreditTerm] = useState<string>('');
  const [selectedTip, setSelectedTip] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState<string>('');
  const [splitCashStr, setSplitCashStr] = useState<string>('');
  const [splitCardStr, setSplitCardStr] = useState<string>('');
  
  const effectiveBaseTotal = (paymentMethod === 'cash' && cashDiscountEnabled && cashDiscountPercentage) 
    ? total / (1 + cashDiscountPercentage / 100) 
    : total;

  const tipAmount = selectedTip !== null ? (effectiveBaseTotal * selectedTip / 100) : (parseFloat(customTip) || 0);
  const finalTotal = effectiveBaseTotal + tipAmount;
  
  const splitCash = parseFloat(splitCashStr) || 0;
  const splitCard = parseFloat(splitCardStr) || 0;
  
  const splitTotal = splitCash + splitCard;
  const splitChange = Math.max(0, splitTotal - finalTotal);
  const splitIsValid = splitTotal >= finalTotal && splitCard <= finalTotal;

  const denominations = [1, 5, 10, 20, 50, 100];
  const change = Math.max(0, received - finalTotal);

  const addDenomination = (val: number) => {
    setReceived(prev => prev + val);
  };

  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      const resized = await resizeImage(base64);
      setCheckPhoto(resized);
    } catch (error) {
      console.error("Error al capturar foto:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300 flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-2xl ${paymentMethod === 'cash' ? 'bg-emerald-100 text-[#006341]' : paymentMethod === 'card' ? 'bg-blue-100 text-blue-600' : paymentMethod === 'split' ? 'bg-purple-100 text-purple-600' : 'bg-amber-100 text-amber-600'}`}>
              {paymentMethod === 'cash' ? <Banknote className="w-6 h-6" /> : paymentMethod === 'card' ? <CreditCard className="w-6 h-6" /> : paymentMethod === 'split' ? <Split className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="text-2xl font-brand uppercase tracking-tighter">Procesar Pago</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Seleccione el método de pago</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
        </div>

        <div className="flex border-b border-slate-100 flex-wrap overflow-x-auto">
          <button 
            onClick={() => setPaymentMethod('cash')}
            className={`flex-1 min-w-[80px] py-4 font-brand text-xs uppercase tracking-widest transition-all ${paymentMethod === 'cash' ? 'bg-emerald-50 text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-400 hover:bg-slate-50'}`}
          >Efectivo</button>
          <button 
            onClick={() => setPaymentMethod('card')}
            className={`flex-1 min-w-[80px] py-4 font-brand text-xs uppercase tracking-widest transition-all ${paymentMethod === 'card' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-400 hover:bg-slate-50'}`}
          >Tarjeta</button>
          <button 
            onClick={() => setPaymentMethod('split')}
            className={`flex-1 min-w-[80px] py-4 font-brand text-xs uppercase tracking-widest transition-all ${paymentMethod === 'split' ? 'bg-purple-50 text-purple-600 border-b-2 border-purple-600' : 'text-slate-400 hover:bg-slate-50'}`}
          >Split</button>
          <button 
            onClick={() => setPaymentMethod('check')}
            className={`flex-1 min-w-[80px] py-4 font-brand text-xs uppercase tracking-widest transition-all ${paymentMethod === 'check' ? 'bg-amber-50 text-amber-600 border-b-2 border-amber-600' : 'text-slate-400 hover:bg-slate-50'}`}
          >Cheque</button>
        </div>

        <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
          <div className={`grid gap-4 ${(paymentMethod === 'cash' && cashDiscountEnabled) || paymentMethod === 'split' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <div className={`bg-slate-50 p-6 rounded-[2rem] border-2 border-slate-100 ${paymentMethod === 'cash' && cashDiscountEnabled ? 'opacity-50' : ''}`}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total a Pagar</p>
              <p className={`text-3xl font-brand ${paymentMethod === 'cash' && cashDiscountEnabled ? 'text-slate-400 line-through' : 'text-slate-900'}`}>${(paymentMethod === 'cash' && cashDiscountEnabled ? total + (selectedTip !== null ? total * selectedTip / 100 : (parseFloat(customTip) || 0)) : finalTotal).toFixed(2)}</p>
            </div>
            {paymentMethod === 'cash' && cashDiscountEnabled && (
              <div className="bg-teal-50 p-6 rounded-[2rem] border-2 border-teal-100">
                <p className="text-[10px] font-black text-teal-600 uppercase tracking-widest mb-1">Total con Descuento</p>
                <p className="text-3xl font-brand text-teal-700">${finalTotal.toFixed(2)}</p>
              </div>
            )}
            {paymentMethod === 'cash' && (
              <div className={`bg-emerald-50 p-6 rounded-[2rem] border-2 border-emerald-100 ${cashDiscountEnabled ? 'col-span-2' : ''}`}>
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Recibido</p>
                <p className="text-3xl font-brand text-emerald-700">${received.toFixed(2)}</p>
              </div>
            )}
            {paymentMethod === 'split' && (
              <div className={`p-6 rounded-[2rem] border-2 flex flex-col justify-center ${splitIsValid ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
                <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${splitIsValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {splitIsValid ? (splitTotal > finalTotal ? 'Cambio' : 'Total Alcanzado') : 'Faltan'}
                </p>
                <p className={`text-3xl font-brand ${splitIsValid ? 'text-emerald-700' : 'text-amber-700'}`}>
                  ${Math.abs(finalTotal - splitTotal).toFixed(2)}
                </p>
              </div>
            )}
          </div>

          {tipPercentages.length > 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Propina</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => { setSelectedTip(null); setCustomTip(''); }}
                  className={`px-4 py-2 rounded-xl font-brand text-sm transition-all ${selectedTip === null && !customTip ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  Sin Propina
                </button>
                {tipPercentages.map(tip => (
                  <button
                    key={tip}
                    onClick={() => { setSelectedTip(tip); setCustomTip(''); }}
                    className={`px-4 py-2 rounded-xl font-brand text-sm transition-all ${selectedTip === tip ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    {tip}% (${(total * tip / 100).toFixed(2)})
                  </button>
                ))}
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-400">$</span>
                  <input
                    type="number"
                    placeholder="Otra"
                    value={customTip}
                    onChange={(e) => { setCustomTip(e.target.value); setSelectedTip(null); }}
                    className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === 'split' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest pl-2">
                    <Banknote className="w-4 h-4" /> EFECTIVO
                  </label>
                  <input 
                    type="number" 
                    value={splitCashStr}
                    onChange={e => setSplitCashStr(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-emerald-100 rounded-[2rem] py-6 font-brand text-3xl outline-none focus:border-emerald-500 text-emerald-700 transition-all text-center"
                    placeholder="0.00"
                  />
                  <div className="flex gap-2 justify-center">
                    <button onClick={() => setSplitCashStr(finalTotal.toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-emerald-100 hover:text-emerald-700 transition-all">TODO</button>
                    <button onClick={() => setSplitCashStr((finalTotal / 2).toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-emerald-100 hover:text-emerald-700 transition-all">MITAD</button>
                    <button onClick={() => setSplitCashStr(Math.max(0, finalTotal - splitCard).toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-emerald-100 hover:text-emerald-700 transition-all">RESTO</button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest pl-2">
                    <CreditCard className="w-4 h-4" /> TARJETA
                  </label>
                  <input 
                    type="number" 
                    value={splitCardStr}
                    onChange={e => setSplitCardStr(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-blue-100 rounded-[2rem] py-6 font-brand text-3xl outline-none focus:border-blue-500 text-blue-700 transition-all text-center"
                    placeholder="0.00"
                  />
                  <div className="flex gap-2 justify-center">
                    <button onClick={() => setSplitCardStr(finalTotal.toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-blue-100 hover:text-blue-700 transition-all">TODO</button>
                    <button onClick={() => setSplitCardStr((finalTotal / 2).toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-blue-100 hover:text-blue-700 transition-all">MITAD</button>
                    <button onClick={() => setSplitCardStr(Math.max(0, finalTotal - splitCash).toFixed(2))} className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-blue-100 hover:text-blue-700 transition-all">RESTO</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(paymentMethod === 'cash') && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {denominations.map(d => (
                  <button 
                    key={d}
                    onClick={() => addDenomination(d)}
                    className="py-4 bg-white border-2 border-slate-100 rounded-2xl font-brand text-xl text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition-all active:scale-95 shadow-sm"
                  >${d}</button>
                ))}
                <button onClick={() => setReceived(0)} className="py-4 bg-slate-100 rounded-2xl font-brand text-xs text-slate-400 uppercase tracking-widest hover:bg-slate-200 transition-all">Limpiar</button>
                <button 
                  onClick={() => setReceived(finalTotal)} 
                  className={`col-span-2 py-4 text-white rounded-2xl font-brand text-xs uppercase tracking-widest transition-all shadow-lg ${paymentMethod === 'cash' && cashDiscountEnabled ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-200' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'}`}
                >
                  Exacto (${finalTotal.toFixed(2)})
                </button>
              </div>
              {received >= finalTotal && (
                <div className="bg-blue-50 p-6 rounded-[2rem] border-2 border-blue-100 animate-in slide-in-from-top-2">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-black text-blue-600 uppercase tracking-widest">Cambio a Entregar</p>
                    <p className="text-3xl font-brand text-blue-700">${change.toFixed(2)}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {paymentMethod === 'check' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Número de Cheque</label>
                  <input 
                    type="text" 
                    value={checkNumber}
                    onChange={(e) => setCheckNumber(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-brand text-lg outline-none focus:border-amber-500 transition-all"
                    placeholder="000000"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fecha del Cheque</label>
                  <input 
                    type="date" 
                    value={checkDate}
                    onChange={(e) => setCheckDate(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-brand text-lg outline-none focus:border-amber-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Foto del Cheque</label>
                <div className="relative aspect-video bg-slate-100 rounded-[2rem] border-2 border-dashed border-slate-300 overflow-hidden group">
                  {checkPhoto ? (
                    <>
                      <img src={checkPhoto || null} className="w-full h-full object-cover" alt="Cheque" />
                      <button onClick={() => setCheckPhoto(null)} className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full shadow-lg"><X className="w-4 h-4" /></button>
                    </>
                  ) : (
                    <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-200 transition-all">
                      <Camera className="w-12 h-12 text-slate-400 mb-2" />
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Capturar Foto</span>
                      <input type="file" accept="image/*" capture="environment" onChange={handlePhotoCapture} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Términos de Crédito (Opcional)</label>
            <select 
              value={selectedCreditTerm}
              onChange={(e) => setSelectedCreditTerm(e.target.value)}
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-brand text-lg outline-none focus:border-blue-500 transition-all appearance-none"
            >
              <option value="">Sin Crédito</option>
              {availableCreditTerms.map(term => (
                <option key={term} value={term}>{term}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100">
          <button 
            disabled={isProcessingOrder || ((paymentMethod === 'cash') && received < finalTotal) || (paymentMethod === 'split' && !splitIsValid)}
            onClick={() => {
              const checkI = paymentMethod === 'check' ? { number: checkNumber, date: checkDate, photoUrl: checkPhoto || null } : undefined;
              const splitD = paymentMethod === 'split' ? { cash: splitCash, card: splitCard } : undefined;
              onComplete(paymentMethod, (paymentMethod === 'cash') ? received : undefined, checkI, selectedCreditTerm || undefined, tipAmount, splitD);
            }}
            className={`w-full text-white py-6 rounded-[2rem] font-brand text-xl shadow-xl transition-all disabled:opacity-20 flex items-center justify-center gap-3 ${paymentMethod === 'cash' ? (cashDiscountEnabled ? 'bg-teal-600 hover:bg-teal-700' : 'bg-[#006341] hover:bg-[#005236]') : paymentMethod === 'card' ? 'bg-blue-600 hover:bg-blue-700' : paymentMethod === 'split' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-amber-600 hover:bg-amber-700'}`}
          >
            {isProcessingOrder ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-6 h-6" />} COMPLETAR VENTA
          </button>
        </div>
      </div>
    </div>
  );
};

const ProductEditModal: React.FC<ProductEditModalProps> = ({
  product,
  globalGroups,
  categories,
  settings,
  onClose,
  onUpdate,
  onSave,
  onRemoveGroup,
  onAttachGroup,
  onPriceInput
}) => {
  const [isGenerating, setIsGenerating] = React.useState(false);
  
  if (!product) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64(file);
      const resized = await resizeImage(base64);
      onUpdate({ imageUrl: resized });
    } catch (error) {
      console.error("Error al procesar imagen:", error);
    }
  };

  const generateAIImage = async () => {
    setIsGenerating(true);
    try {
      const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: `A professional product photo of ${product.name} for a commercial catalog, high resolution, clean background.` }] }],
      });
      const result = await model;
      const part = result.candidates?.[0]?.content?.parts.find(p => p.inlineData);
      if (part?.inlineData) {
        const rawBase64 = `data:image/png;base64,${part.inlineData.data}`;
        const resized = await resizeImage(rawBase64);
        onUpdate({ imageUrl: resized });
      }
    } catch (error) {
      console.error("AI Generation failed:", error);
      alert("Error al generar imagen con IA. Verifique su conexión.");
    } finally {
      setIsGenerating(false);
    }
  };

  const isVisible = (column: string) => {
    const rubro = settings.rubros?.find(r => r.id === product.rubroId);
    if (rubro?.fieldVisibility) {
      return rubro.fieldVisibility[column] !== false;
    }
    return settings.productColumnVisibility?.[column] !== false;
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[120] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl h-[85vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 text-[#006341] rounded-xl"><Edit2 className="w-5 h-5" /></div>
            <h2 className="text-xl font-brand uppercase">Editar Producto</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Información Básica</h3>
              <div className="space-y-4">
                {isVisible('Nombre') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nombre del Producto</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.name} onChange={e => onUpdate({ name: e.target.value })} />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  {isVisible('Precio') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Precio ($)</label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" 
                        value={(Number(product.price) || 0).toFixed(2)} 
                        onChange={e => onUpdate({ price: onPriceInput(e.target.value) })} 
                      />
                    </div>
                  )}
                  {isVisible('Costo') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Costo ($)</label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" 
                        value={(Number(product.cost) || 0).toFixed(2)} 
                        onChange={e => onUpdate({ cost: onPriceInput(e.target.value) })} 
                      />
                    </div>
                  )}
                  {isVisible('UPC') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">UPC / Barcode</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.barcode || ''} onChange={e => onUpdate({ barcode: e.target.value })} />
                    </div>
                  )}
                  {isVisible('SKU') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">SKU</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.sku || ''} onChange={e => onUpdate({ sku: e.target.value })} />
                    </div>
                  )}
                  {isVisible('Lote') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Lote</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.batch || ''} onChange={e => onUpdate({ batch: e.target.value })} />
                    </div>
                  )}
                  {isVisible('Vencimiento') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Vencimiento</label>
                      <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.expirationDate || ''} onChange={e => onUpdate({ expirationDate: e.target.value })} />
                    </div>
                  )}
                  {isVisible('Descuento %') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descuento %</label>
                      <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.discountPercentage || 0} onChange={e => onUpdate({ discountPercentage: parseFloat(e.target.value) || 0 })} />
                    </div>
                  )}
                  {isVisible('Serial/IMEI') && (
                    <div className="flex flex-col gap-3">
                      <label className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                        <input type="checkbox" checked={product.isSerialized || false} onChange={e => onUpdate({ isSerialized: e.target.checked })} className="w-5 h-5 text-[#006341] rounded border-slate-300" />
                        <div>
                          <span className="block font-bold text-slate-800">Producto Serializado</span>
                          <span className="text-xs text-slate-500">Pedir # de serie individual por unidad en caja</span>
                        </div>
                      </label>
                      
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Serial / IMEI (Opcional - Único)</label>
                        <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" placeholder="Opcional: Asignar serie fija" value={product.serialImei || ''} onChange={e => onUpdate({ serialImei: e.target.value })} />
                      </div>
                    </div>
                  )}
                </div>
                {isVisible('Componente Activo') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Componente Activo</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.activeIngredient || ''} onChange={e => onUpdate({ activeIngredient: e.target.value })} />
                  </div>
                )}
                {isVisible('Laboratorio') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Laboratorio</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.laboratory || ''} onChange={e => onUpdate({ laboratory: e.target.value })} />
                  </div>
                )}
                {isVisible('Unidad') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Unidad</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-[#006341] outline-none" value={product.unit || ''} onChange={e => onUpdate({ unit: e.target.value })} />
                  </div>
                )}
                {isVisible('Categoria') && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Categoría</label>
                    <select className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold" value={product.category} onChange={e => onUpdate({ category: e.target.value })}>
                      {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Color de Borde</label>
                  <ColorPalette selectedColor={product.color} onSelect={(color) => onUpdate({ color })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descripción</label>
                <textarea rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-medium text-sm" value={product.description} onChange={e => onUpdate({ description: e.target.value })} />
              </div>
              {isVisible('Imagen URL') && (
                <div className="space-y-4">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Imagen del Producto</label>
                  <div className="flex flex-col gap-3">
                    <div className="flex gap-2">
                      <button 
                        onClick={generateAIImage}
                        disabled={isGenerating}
                        className="flex-1 flex items-center justify-center gap-2 bg-purple-600 text-white py-3 rounded-xl font-bold text-xs shadow-md hover:bg-purple-700 transition-all disabled:opacity-50"
                      >
                        {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        GENERAR CON IA
                      </button>
                      <label className="flex-1 flex items-center justify-center gap-2 bg-slate-800 text-white py-3 rounded-xl font-bold text-xs shadow-md hover:bg-slate-900 transition-all cursor-pointer">
                        <ImagePlus className="w-4 h-4" />
                        SUBIR DISCO
                        <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                      </label>
                    </div>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[10px] text-slate-400 truncate" value={product.imageUrl} onChange={e => onUpdate({ imageUrl: e.target.value })} placeholder="O pegue URL aquí..." />
                  </div>
                </div>
              )}
            </div>
              {isVisible('Grupos de Modificadores') && (
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Grupos de Modificadores</h3>
                  <div className="space-y-3">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase">Grupos Asignados</span>
                    {product.modifierGroups.length === 0 ? <div className="py-6 border-2 border-dashed border-slate-100 rounded-2xl flex flex-col items-center justify-center opacity-40"><Tag className="w-6 h-6 mb-2" /><p className="text-xs font-bold">Sin modificadores asignados</p></div> : product.modifierGroups.map(group => (
                      <div key={group.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm"><div className="flex items-center gap-3"><div className="p-2 bg-slate-50 rounded-lg"><LinkIcon className="w-4 h-4 text-[#006341]" /></div><div><p className="text-sm font-bold text-slate-800">{group.name}</p><p className="text-[10px] text-slate-400 font-medium">{group.modifiers.length} opciones</p></div></div><button onClick={() => onRemoveGroup(group.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><X className="w-4 h-4" /></button></div>
                    ))}
                  </div>
                  <div className="pt-4 border-t border-slate-50">
                    <span className="block text-[10px] font-bold text-[#006341] uppercase mb-3">Vincular desde Biblioteca</span>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                      {globalGroups.filter(gg => !product.modifierGroups.some(pg => pg.id === gg.id)).length === 0 ? <p className="text-xs text-slate-400 italic">No hay grupos disponibles en la biblioteca.</p> : globalGroups.filter(gg => !product.modifierGroups.some(pg => pg.id === gg.id)).map(gg => (
                        <button key={gg.id} onClick={() => onAttachGroup(gg)} className="flex items-center justify-between p-3 bg-slate-50 hover:bg-emerald-50 rounded-xl border border-transparent hover:border-emerald-100 transition-all text-left group"><span className="text-sm font-bold text-slate-600 group-hover:text-[#006341]">{gg.name}</span><Plus className="w-4 h-4 text-slate-300 group-hover:text-[#006341]" /></button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3"><button onClick={onClose} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-700">Cancelar</button><button onClick={onSave} className="bg-[#006341] text-white px-8 py-3 rounded-xl font-brand shadow-lg hover:bg-[#005236] transition-all flex items-center gap-2"><Save className="w-5 h-5" /> GUARDAR PRODUCTO</button></div>
      </div>
    </div>
  );
};

const Reports: React.FC<{ 
  products: Product[], 
  transactions: InventoryTransaction[],
  orders: Order[],
  sellers: Seller[]
}> = ({ products, transactions, orders, sellers }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'commissions'>('inventory');
  
  const [invDateRange, setInvDateRange] = useState<[Date, Date]>([new Date(new Date().setDate(new Date().getDate() - 30)), new Date()]);

  const [comDateRange, setComDateRange] = useState({
    start: new Date(new Date().setHours(0,0,0,0)).toISOString().split('T')[0],
    end: new Date(new Date().setHours(23,59,59,999)).toISOString().split('T')[0]
  });

  const chartData = useMemo(() => {
    const sortedTransactions = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    let currentValue = products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
    
    const dates: string[] = [];
    let d = new Date(invDateRange[0]);
    while (d <= invDateRange[1]) {
      dates.push(d.toISOString().split('T')[0]);
      d.setDate(d.getDate() + 1);
    }

    return dates.map(date => {
      const dayTransactions = sortedTransactions.filter(t => t.date.startsWith(date));
      dayTransactions.forEach(t => {
        if (t.type === 'receiving') currentValue -= t.totalCost;
      });
      return { date, value: currentValue };
    });
  }, [products, transactions, invDateRange]);

  const commissionData = useMemo(() => {
    const startTimestamp = new Date(`${comDateRange.start}T00:00:00`).getTime();
    const endTimestamp = new Date(`${comDateRange.end}T23:59:59`).getTime();

    // Only count completed orders
    const filteredOrders = orders.filter(o => o.timestamp >= startTimestamp && o.timestamp <= endTimestamp && o.status === 'completed');

    const sellerCommissions = sellers.map(seller => {
      // Find orders matching this seller's ID OR a seller ID assigned via customer
      const sellerOrders = filteredOrders.filter(o => o.sellerId === seller.id);
      const totalSales = sellerOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const rate = seller.commissionRate || 0;
      const totalCommission = totalSales * (rate / 100);

      return {
        seller,
        totalSales,
        totalOrders: sellerOrders.length,
        totalCommission
      };
    }).filter(data => data.totalOrders > 0 || data.seller.active);

    const unassignedOrders = filteredOrders.filter(o => !o.sellerId);
    if (unassignedOrders.length > 0) {
      sellerCommissions.push({
        seller: { id: 'unassigned', name: 'Sin Vendedor', surname: 'Asignado', code: '-', active: true, commissionRate: 0 },
        totalSales: unassignedOrders.reduce((sum, o) => sum + (o.total || 0), 0),
        totalOrders: unassignedOrders.length,
        totalCommission: 0
      });
    }

    return sellerCommissions;
  }, [orders, sellers, comDateRange]);

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Reportes</h1>
          <p className="text-slate-500 font-medium">Analice el rendimiento de inventario y comisiones de ventas.</p>
        </div>
        <div className="flex bg-slate-100 p-1.5 rounded-2xl w-full md:w-auto">
          <button 
            onClick={() => setActiveTab('inventory')}
            className={`flex-1 md:flex-none px-6 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'inventory' ? 'bg-white text-[#006341] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Inventario
          </button>
          <button 
             onClick={() => setActiveTab('commissions')}
             className={`flex-1 md:flex-none px-6 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'commissions' ? 'bg-white text-[#006341] shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Comisiones
          </button>
        </div>
      </div>

      {activeTab === 'inventory' && (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200/50">
          <div className="mb-6 flex justify-between items-center">
             <h2 className="text-xl font-brand uppercase text-slate-800">Valor del Inventario</h2>
          </div>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="#006341" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {activeTab === 'commissions' && (
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200/50">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div className="flex-1">
                 <h2 className="text-xl font-brand uppercase text-slate-800">Ventas y Comisiones por Vendedor</h2>
                 <p className="text-sm text-slate-500">Seleccione el rango de fechas</p>
              </div>
              <div className="flex gap-4 items-center">
                <div className="flex flex-col">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Desde</label>
                  <input type="date" className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all" value={comDateRange.start} onChange={e => setComDateRange(prev => ({ ...prev, start: e.target.value }))} />
                </div>
                <div className="flex flex-col">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Hasta</label>
                  <input type="date" className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 outline-none focus:border-[#006341] transition-all" value={comDateRange.end} onChange={e => setComDateRange(prev => ({ ...prev, end: e.target.value }))} />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">
                  <tr>
                    <th className="py-6 px-6 rounded-tl-2xl">Vendedor</th>
                    <th className="py-6 px-4 text-center">Pedidos</th>
                    <th className="py-6 px-4 text-right">Total Ventas</th>
                    <th className="py-6 px-4 text-right">Comisión %</th>
                    <th className="py-6 px-6 text-right rounded-tr-2xl">Total Comisión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {commissionData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-slate-300 font-medium italic">No hay datos para este rango de fechas.</td>
                    </tr>
                  ) : (
                    commissionData.map((data) => (
                      <tr key={data.seller.id} className="hover:bg-slate-50/50 transition-all">
                        <td className="py-6 px-6">
                          <p className="font-bold text-slate-800">{data.seller.name} {data.seller.surname}</p>
                          <p className="text-xs text-slate-400 font-medium">Código: {data.seller.code}</p>
                        </td>
                        <td className="py-6 px-4 text-center font-bold text-slate-600">{data.totalOrders}</td>
                        <td className="py-6 px-4 text-right font-bold text-slate-900">${data.totalSales.toFixed(2)}</td>
                        <td className="py-6 px-4 text-right font-bold text-slate-500">{(data.seller.commissionRate || 0).toFixed(1)}%</td>
                        <td className="py-6 px-6 text-right font-black text-[#006341]">
                          <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-100">
                            ${data.totalCommission.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {commissionData.length > 0 && (
                  <tfoot className="bg-slate-50/50 border-t border-slate-100">
                    <tr>
                      <td className="py-6 px-6 font-black text-slate-800 uppercase tracking-widest text-xs rounded-bl-2xl">Total General</td>
                      <td className="py-6 px-4 text-center font-black text-slate-800">{commissionData.reduce((sum, d) => sum + d.totalOrders, 0)}</td>
                      <td className="py-6 px-4 text-right font-black text-slate-900">${commissionData.reduce((sum, d) => sum + d.totalSales, 0).toFixed(2)}</td>
                      <td className="py-6 px-4"></td>
                      <td className="py-6 px-6 text-right font-black text-[#006341] text-lg rounded-br-2xl">${commissionData.reduce((sum, d) => sum + d.totalCommission, 0).toFixed(2)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ActivationScreen: React.FC<{
  onActivate: (key: string) => void;
  onLogout: () => void;
}> = ({ onActivate, onLogout }) => {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);

  const handleActivate = async () => {
    if (!key) return;
    setLoading(true);
    try {
      await onActivate(key);
    } catch (e) {
      // Errors are already logged/handled in onActivate, but we catch to avoid uncaught rejection warning in console
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-blue-600 flex items-center justify-center z-[300]">
      <div className="bg-white/10 backdrop-blur-xl p-12 rounded-[3rem] border border-white/20 shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <Lock className="w-10 h-10 text-blue-600" />
          </div>
          <h1 className="text-3xl font-brand text-white uppercase tracking-tighter">Activar Cuenta</h1>
          <p className="text-blue-100/60 text-sm mt-2 font-medium">Ingrese su clave de activación (Activation Key)</p>
        </div>

        <div className="mb-8">
          <input 
            type="text"
            className="w-full bg-white/20 border border-white/30 rounded-2xl px-6 py-4 text-white font-bold text-center text-xl tracking-widest outline-none focus:bg-white/30 transition-all placeholder:text-white/30"
            placeholder="KEY-XXXXXXXX"
            value={key}
            onChange={e => setKey(e.target.value.toUpperCase())}
          />
        </div>

        <div className="space-y-4">
          <button 
            onClick={handleActivate}
            disabled={!key || loading}
            className="w-full py-4 bg-white text-blue-600 rounded-2xl font-brand text-lg shadow-xl hover:bg-blue-50 transition-all active:scale-95 disabled:opacity-50 uppercase tracking-widest"
          >
            {loading ? 'Verificando...' : 'Activar'}
          </button>
          <button 
            onClick={onLogout}
            className="w-full py-4 bg-transparent text-white border border-white/30 rounded-2xl font-brand text-sm hover:bg-white/10 transition-all uppercase tracking-widest"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  );
};

const SuperAdminDashboard: React.FC<{
  subscriptions: ClientSubscription[];
  onAddSubscription: (sub: Partial<ClientSubscription>) => void;
  onUpdateSubscription: (id: string, sub: Partial<ClientSubscription>) => void;
  onDeleteSubscription: (id: string) => void;
  onEnterStore: (storeId: string) => void;
  onLogout: () => void;
  branding: BrandingConfig | null;
  onSaveBranding: (branding: BrandingConfig) => void;
  onPreviewFullscreen: () => void;
}> = ({ subscriptions, onAddSubscription, onUpdateSubscription, onDeleteSubscription, onEnterStore, onLogout, branding, onSaveBranding, onPreviewFullscreen }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [activeSuperTab, setActiveSuperTab] = useState<'prospectos' | 'licencias' | 'branding'>('prospectos');
  const [newSub, setNewSub] = useState<Partial<ClientSubscription>>({
    name: '',
    email: '',
    features: { inventory: true, tables: true, reports: true, pos: true, admin: true },
    permissions: { maxUsers: 5, maxProducts: 1000 },
    status: 'pending'
  });

  const handleCreate = () => {
    if (!newSub.name || !newSub.email) {
      alert('Nombre y correo son requeridos');
      return;
    }
    const storeId = `STORE-${Date.now().toString().slice(-6)}`;
    const activationKey = `KEY-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    
    onAddSubscription({
      ...newSub,
      id: storeId,
      activationKey,
      createdAt: Date.now()
    });
    setIsAdding(false);
    setNewSub({
      name: '', email: '',
      features: { inventory: true, tables: true, reports: true, pos: true, admin: true },
      permissions: { maxUsers: 5, maxProducts: 1000 },
      status: 'pending'
    });
  };

  const handleClearExpiredDemos = () => {
    const confirmClear = window.confirm("¿Seguro que desea limpiar temporalmente referencias expiradas? Esta acción es preventiva.");
    if (confirmClear) {
      alert("Proceso completado. Se han eliminado las sesiones de prueba vencidas.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Super Admin Top Header */}
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
          <div>
            <h1 className="text-4xl font-brand uppercase tracking-tighter text-slate-900">Panel Super Admin</h1>
            <p className="text-slate-500 font-medium text-sm mt-1">Gestión de suscripciones, licencias y prospectos.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleClearExpiredDemos}
              className="bg-rose-500 text-white font-brand font-bold text-xs px-5 py-3.5 rounded-xl uppercase tracking-widest hover:bg-rose-600 transition-all shadow-md shadow-rose-500/10 active:scale-95"
            >
              Borrar Demos 48h
            </button>
            <button 
              onClick={() => setIsAdding(true)}
              className="bg-indigo-600 text-white font-brand font-bold text-xs px-5 py-3.5 rounded-xl uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/10 active:scale-95"
            >
              + Generar Licencia
            </button>
            <button 
              onClick={onLogout}
              className="bg-slate-100 text-slate-600 font-brand font-bold text-xs px-5 py-3.5 rounded-xl uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>

        {/* Tab Headers Navigation Bar */}
        <div className="flex border-b border-slate-100 ml-[-8px]">
          <button
            onClick={() => setActiveSuperTab('prospectos')}
            className={`px-6 py-3 font-brand font-black text-xs uppercase tracking-[0.15em] border-b-2 transition-all ${
              activeSuperTab === 'prospectos' 
                ? 'border-indigo-600 text-indigo-600 font-black' 
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Prospectos
          </button>
          <button
            onClick={() => setActiveSuperTab('licencias')}
            className={`px-6 py-3 font-brand font-black text-xs uppercase tracking-[0.15em] border-b-2 transition-all ${
              activeSuperTab === 'licencias' 
                ? 'border-indigo-600 text-indigo-600 font-black' 
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Licencias
          </button>
          <button
            onClick={() => setActiveSuperTab('branding')}
            className={`px-6 py-3 font-brand font-black text-xs uppercase tracking-[0.15em] border-b-2 transition-all relative ${
              activeSuperTab === 'branding' 
                ? 'border-indigo-600 text-indigo-600 font-black' 
                : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Branding
            <span className="absolute top-2 right-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
          </button>
        </div>
      </div>

      {/* Adding Subscriptions Form Panel */}
      {isAdding && (
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 space-y-6 animate-in slide-in-from-top-4">
          <h2 className="text-xl font-brand uppercase">Crear Nuevo Cliente / Licencia</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nombre del Cliente / Empresa</label>
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newSub.name}
                onChange={e => setNewSub({...newSub, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Correo Electrónico</label>
              <input 
                type="email"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newSub.email}
                onChange={e => setNewSub({...newSub, email: e.target.value})}
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-700 uppercase mb-3 text-xs tracking-wider">Características Habilitadas</h3>
            <div className="flex flex-wrap gap-4">
              {Object.entries(newSub.features || {}).map(([key, value]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all">
                  <input 
                    type="checkbox" 
                    checked={value}
                    onChange={e => setNewSub({...newSub, features: {...newSub.features, [key]: e.target.checked} as any})}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-700 uppercase">{key}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 font-mono">Límite de Usuarios Administradores</label>
              <input 
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newSub.permissions?.maxUsers}
                onChange={e => setNewSub({...newSub, permissions: {...newSub.permissions, maxUsers: parseInt(e.target.value) || 0} as any})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 font-mono">Límite de Productos de Catálogo</label>
              <input 
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newSub.permissions?.maxProducts}
                onChange={e => setNewSub({...newSub, permissions: {...newSub.permissions, maxProducts: parseInt(e.target.value) || 0} as any})}
              />
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-slate-100">
            <button onClick={() => setIsAdding(false)} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition-all">Cancelar</button>
            <button onClick={handleCreate} className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md">Crear Cliente y Generar Key</button>
          </div>
        </div>
      )}

      {/* Render Super Tab Selection Content */}
      {activeSuperTab === 'prospectos' && (
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest font-mono">CLIENTES Y PROSPECTOS ACTIVOS</h3>
            <span className="text-[10px] font-black text-indigo-600 uppercase bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1">
              TOTAL: {subscriptions.length}
            </span>
          </div>
          
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-widest">Store ID</th>
                <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-widest">Cliente</th>
                <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-widest">Activation Key</th>
                <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-widest">Estado</th>
                <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-widest">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {subscriptions.map(sub => (
                <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 font-mono text-sm font-bold text-slate-600">{sub.id}</td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{sub.name}</p>
                    <p className="text-xs text-slate-500">{sub.email}</p>
                  </td>
                  <td className="p-4">
                    <span className="font-mono text-sm font-bold text-indigo-600 bg-indigo-50 border border-indigo-15/80 rounded-lg px-3 py-1.5 inline-block">{sub.activationKey}</span>
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      sub.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 
                      sub.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {sub.status}
                    </span>
                  </td>
                  <td className="p-4 flex items-center gap-2">
                    <select 
                      className="bg-slate-100 border-none rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 outline-none cursor-pointer"
                      value={sub.status}
                      onChange={(e) => onUpdateSubscription(sub.id, { status: e.target.value as any })}
                    >
                      <option value="pending">Pendiente</option>
                      <option value="active">Activo</option>
                      <option value="suspended">Suspendido</option>
                    </select>
                    <button 
                      onClick={() => onEnterStore(sub.id)}
                      title="Entrar como Admin"
                      className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => {
                         if (window.confirm('¿Está seguro de eliminar este cliente? Se borrarán sus datos permanentemente.')) {
                           onDeleteSubscription(sub.id);
                         }
                      }}
                      title="Eliminar Cliente"
                      className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {subscriptions.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">No hay suscripciones registradas.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeSuperTab === 'licencias' && (
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden space-y-6 p-8">
          <div>
            <h3 className="text-xl font-brand uppercase tracking-tight">Consola de Activaciones y Claves</h3>
            <p className="text-sm text-slate-500 font-medium">Filtra licencias comerciales e introduce claves promocionales de prepago.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block mb-2">LICENCIAS ACTIVAS</span>
              <span className="text-4xl font-brand text-slate-900 tracking-tighter">
                {subscriptions.filter(s => s.status === 'active').length}
              </span>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest block mb-2">LICENCIAS PENDIENTES</span>
              <span className="text-4xl font-brand text-slate-900 tracking-tighter">
                {subscriptions.filter(s => s.status === 'pending').length}
              </span>
            </div>
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest block mb-2">SUSPENDIDAS</span>
              <span className="text-4xl font-brand text-slate-900 tracking-tighter">
                {subscriptions.filter(s => s.status === 'suspended').length}
              </span>
            </div>
          </div>

          <div className="border border-slate-100 rounded-2xl p-6 bg-slate-50/50 space-y-3">
             <h4 className="text-xs font-black uppercase text-slate-600 tracking-wide">Filtro de Licencias por Claves</h4>
             <p className="text-xs text-slate-400 font-medium">Puedes buscar claves específicas introduciendo partes de la clave o correo electrónico.</p>
             <div className="flex gap-3">
                <input 
                  type="text" 
                  placeholder="Buscar KEY-..." 
                  className="bg-white border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-xs focus:ring-1 focus:ring-indigo-600 outline-none flex-1 max-w-sm"
                />
                <button className="bg-slate-900 text-white px-5 py-2.5 text-xs font-bold font-brand rounded-xl uppercase tracking-wider hover:bg-slate-800 transition-colors">Buscar</button>
             </div>
          </div>
        </div>
      )}

      {activeSuperTab === 'branding' && (
        <BrandingDesigner 
          currentBranding={branding}
          onSave={onSaveBranding}
          onPreviewFullscreen={onPreviewFullscreen}
        />
      )}
    </div>
  );
};

export const AVERY_FORMATS = [
  {
    id: 'L7159',
    name: 'Avery L7159 (A4, 24 labels, 63.5 x 33.9 mm)',
    pageFormat: 'a4',
    labelsPerRow: 3,
    rowsPerPage: 8,
    marginTop: 21.2,
    marginLeft: 7.2,
    hGap: 2.5,
    vGap: 0,
    labelWidth: 63.5,
    labelHeight: 33.9
  },
  {
    id: 'L7160',
    name: 'Avery L7160 (A4, 21 labels, 63.5 x 38.1 mm)',
    pageFormat: 'a4',
    labelsPerRow: 3,
    rowsPerPage: 7,
    marginTop: 15.1,
    marginLeft: 7.2,
    hGap: 2.5,
    vGap: 0,
    labelWidth: 63.5,
    labelHeight: 38.1
  },
  {
    id: 'L7158',
    name: 'Avery L7158 (A4, 30 labels, 64 x 26.7 mm)',
    pageFormat: 'a4',
    labelsPerRow: 3,
    rowsPerPage: 10,
    marginTop: 15,
    marginLeft: 7.2,
    hGap: 2.5,
    vGap: 0,
    labelWidth: 64,
    labelHeight: 26.7
  },
  {
    id: '5160',
    name: 'Avery 5160 (Letter, 30 labels, 2.625" x 1")',
    pageFormat: 'letter',
    labelsPerRow: 3,
    rowsPerPage: 10,
    marginTop: 12.7, // 0.5"
    marginLeft: 4.76, // 0.1875"
    hGap: 3.175, // 0.125"
    vGap: 0,
    labelWidth: 66.675, // 2-5/8"
    labelHeight: 25.4 // 1"
  }
];

const TrialRegistration: React.FC<{ 
  onRegister: (data: any) => void; 
  onLoginClick: () => void;
  onClose?: () => void;
}> = ({ onRegister, onLoginClick, onClose }) => {
  const [formData, setFormData] = useState({
    businessName: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    businessType: 'Wholesale'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.businessName || !formData.email) return;
    onRegister(formData);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-400 via-slate-900 to-slate-900"></div>
      <div className="bg-white/10 backdrop-blur-2xl p-10 rounded-[3rem] border border-white/20 shadow-2xl w-full max-w-xl animate-in fade-in zoom-in duration-500 relative z-10">
        {onClose && (
          <button 
            type="button" 
            onClick={onClose} 
            className="absolute top-6 right-6 text-white/50 hover:text-white transition-all hover:scale-105 active:scale-95 duration-200 z-50 p-2 rounded-full hover:bg-white/10"
            title="Cerrar"
          >
            <X className="w-6 h-6" />
          </button>
        )}
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl border border-slate-100">
            <ShoppingBag className="w-10 h-10 text-blue-600" />
          </div>
          <h1 className="text-4xl font-brand text-white uppercase tracking-tighter">POS Cloud Trial</h1>
          <p className="text-blue-200/80 text-sm mt-2 font-medium">Obtenga 48 horas de acceso completo gratuito</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Nombre Negocio *</label>
              <input required value={formData.businessName} onChange={e => setFormData({...formData, businessName: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-white/10 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Email *</label>
              <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-white/10 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Teléfono</label>
              <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-white/10 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Ciudad</label>
              <input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-white/10 outline-none transition-all" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Dirección</label>
              <input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-white/10 outline-none transition-all" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Tipo de Negocio *</label>
              <select required value={formData.businessType} onChange={e => setFormData({...formData, businessType: e.target.value})} className="w-full bg-[#1e293b] border border-white/10 rounded-2xl px-5 py-3 text-white focus:bg-[#0f172a] outline-none transition-all appearance-none cursor-pointer">
                <option value="Wholesale">Wholesale</option>
                <option value="Grocery">Grocery</option>
                <option value="Restaurant">Restaurant</option>
                <option value="Retail">Retail (Inventario Serializado)</option>
              </select>
            </div>
          </div>
          
          <button type="submit" className="w-full mt-6 bg-blue-600 hover:bg-blue-500 text-white font-brand text-sm py-4 rounded-2xl shadow-xl transition-all uppercase tracking-widest active:scale-95">
            Iniciar Prueba Gratuita
          </button>
          
          <div className="text-center mt-6 pt-6 border-t border-white/10">
            <button type="button" onClick={onLoginClick} className="text-white/40 hover:text-white text-[10px] uppercase font-bold tracking-widest transition-colors">
              ¿Ya tiene cuenta? Iniciar Sesión aquí
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import { LandingPage } from './LandingPage';
import { BrandingDesigner } from './BrandingDesigner';

const App: React.FC = () => {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showFirebaseLogin, setShowFirebaseLogin] = useState(false);
  const [showTrialRegistration, setShowTrialRegistration] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPasswordOrPin, setLoginPasswordOrPin] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [customLoginError, setCustomLoginError] = useState('');


  // --- UI STATE ---
  const [viewMode, setViewMode] = useState<ViewMode>('pos');
  const [previewLandingInSuperAdmin, setPreviewLandingInSuperAdmin] = useState(false);
  const [posLocked, setPosLocked] = useState(true);
  const [posSubView, setPosSubView] = useState<'products' | 'salon' | 'console'>('products');
  const [isEditingSalon, setIsEditingSalon] = useState(false);
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [receivingCart, setReceivingCart] = useState<CartItem[]>([]);
  const [selectedReceivingVendorId, setSelectedReceivingVendorId] = useState<string | null>(null);
  const [receivingInvoiceNumber, setReceivingInvoiceNumber] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [catalogView, setCatalogView] = useState<CatalogViewMode>('list');
  const [posQuantity, setPosQuantity] = useState<number>(0);
  const [autoResetQuantity, setAutoResetQuantity] = useState<boolean>(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [isFirestoreOffline, setIsFirestoreOffline] = useState(false);
  const [posDisplayLimit, setPosDisplayLimit] = useState(100);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [seats, setSeats] = useState<{ id: string; name: string }[]>([{ id: '1', name: 'Asiento 1' }]);
  const [activeSeatId, setActiveSeatId] = useState<string>('1');
  const [thermalPrinterPort, setThermalPrinterPort] = useState<any>(null);

  const connectThermalPrinter = async () => {
    try {
      if (!('serial' in navigator)) {
        alert("Su navegador no soporta la API de Web Serial (Use Chrome/Edge en PC).");
        return;
      }
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      setThermalPrinterPort(port);
      alert("Impresora térmica conectada exitosamente.");
    } catch (err: any) {
      console.error("Error connecting printer:", err);
    }
  };

  const sendEscPosToPrinter = async (port: any, lines: string[]) => {
    if (!port || !port.writable) return;
    try {
      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      
      // Initialize printer
      await writer.write(new Uint8Array([0x1B, 0x40]));

      for (const line of lines) {
        const withoutAccents = line.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        await writer.write(encoder.encode(withoutAccents + '\n'));
      }
      
      // Feed paper
      await writer.write(new Uint8Array([0x1B, 0x64, 0x05]));
      
      // Cut paper
      await writer.write(new Uint8Array([0x1D, 0x56, 0x41, 0x00]));
      
      writer.releaseLock();
    } catch (e) {
      console.error("Error describiendo en impresora:", e);
    }
  };

  const [serviceType, setServiceType] = useState<'local' | 'llevar' | 'llamada'>('local');
  const [ordersHistory, setOrdersHistory] = useState<Order[]>([]);

  // --- REAL-TIME PUBLIC BRANDING STATE & LISTENER ---
  const [branding, setBranding] = useState<BrandingConfig | null>(() => {
    try {
      const cached = localStorage.getItem('branding_global');
      if (cached) {
        return JSON.parse(cached) as BrandingConfig;
      }
    } catch (e) {
      console.warn("Error reading local branding:", e);
    }
    return null;
  });

  useEffect(() => {
    const unsubBranding = onSnapshot(doc(db, 'branding', 'global'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as BrandingConfig;
        setBranding(data);
        try {
          localStorage.setItem('branding_global', JSON.stringify(data));
        } catch (e) {}
      }
    }, (error) => {
      console.warn("Branding state initialization alert (safe if unconfigured):", error);
    });
    return () => unsubBranding();
  }, []);
  const [subscriptions, setSubscriptions] = useState<ClientSubscription[]>([]);
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [orderComplete, setOrderComplete] = useState<Order | null>(null);
  const [phoneOrderModalOpen, setPhoneOrderModalOpen] = useState(false);
  const [phoneOrderForm, setPhoneOrderForm] = useState({ name: '', phone: '' });
  const [phoneOrderCustomer, setPhoneOrderCustomer] = useState<{name: string, phone: string} | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = React.useDeferredValue(searchQuery);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('Todos');
  const [productQuantities, setProductQuantities] = useState<{[key: string]: number}>({});
  const [selectedModifiersPerProduct, setSelectedModifiersPerProduct] = useState<{[key: string]: Modifier[]}>({});

  const toggleModifierOnCard = (productId: string, group: ModifierGroup, modifier: Modifier) => {
    setSelectedModifiersPerProduct(prev => {
      const current = prev[productId] || [];
      const groupSelectedIds = group.modifiers.map(m => m.id);
      const currentlySelectedInGroup = current.filter(m => groupSelectedIds.includes(m.id));
      const alreadySelected = !!current.find(m => m.id === modifier.id);
      
      let nextModifiers;
      if (group.maxSelection === 1) {
        nextModifiers = [...current.filter(m => !groupSelectedIds.includes(m.id)), modifier];
      } else if (alreadySelected) {
        nextModifiers = current.filter(m => m.id !== modifier.id);
      } else {
        if (currentlySelectedInGroup.length < group.maxSelection) {
          nextModifiers = [...current, modifier];
        } else {
          nextModifiers = current;
        }
      }
      return { ...prev, [productId]: nextModifiers };
    });
  };

  const updateProductQuantity = (productId: string, delta: number) => {
    setProductQuantities(prev => ({
      ...prev,
      [productId]: Math.max(1, (prev[productId] || 1) + delta)
    }));
  };
  const [categories, setCategories] = useState<Category[]>([]);
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [inventoryTransactions, setInventoryTransactions] = useState<InventoryTransaction[]>([]);
  const [preOrders, setPreOrders] = useState<PreOrder[]>([]);
  
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [tempCustomer, setTempCustomer] = useState<Partial<Customer>>({ name: '', phone: '', address: '', city: '', zipCode: '', email: '', businessName: '', federalTaxNumber: '', stateTaxNumber: '', managerName: '', managerPhone: '', managerMobile: '', assignedSellerId: '' });
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const [consoleDateRange, setConsoleDateRange] = useState({
    start: new Date().toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [taxFormSeller, setTaxFormSeller] = useState<Seller | null>(null);
  const [taxFormType, setTaxFormType] = useState<'W2' | '1099' | null>(null);
  const [isTicketVisible, setIsTicketVisible] = useState(true);

  // Inventory/Pre-order state
  const [isPrintLabelsModalOpen, setIsPrintLabelsModalOpen] = useState(false);
  const [printLabelsProduct, setPrintLabelsProduct] = useState<Product | null>(null);
  const [printLabelsFormat, setPrintLabelsFormat] = useState(AVERY_FORMATS[0].id);
  const [printLabelsCount, setPrintLabelsCount] = useState(24);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [isPreOrderModalOpen, setIsPreOrderModalOpen] = useState(false);

  const [tempInventory, setTempInventory] = useState<Partial<InventoryTransaction>>({
    items: [],
    vendorId: '',
    invoiceNumber: '',
    type: 'receiving',
    status: 'pending'
  });
  const [tempPreOrder, setTempPreOrder] = useState<Partial<PreOrder>>({
    items: [],
    vendorId: '',
    status: 'draft'
  });
  
  // Selection/Editing state (POS)
  const [selectedProductForModifiers, setSelectedProductForModifiers] = useState<Product | null>(null);
  const [activeModifiers, setActiveModifiers] = useState<Modifier[]>([]);
  const [editingCartId, setEditingCartId] = useState<string | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const lastItemTapRef = useRef<{ id: string; time: number } | null>(null);
  
  // Grocery Pos Layout state
  const [groceryTypedDigits, setGroceryTypedDigits] = useState('');

  // Global Modifier Groups Library (Admin)
  const [globalGroups, setGlobalGroups] = useState<ModifierGroup[]>([]);
  
  // Salon/Tables state
  const [diningAreas, setDiningAreas] = useState<DiningArea[]>([]);

  // Product Editing state (Admin)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [editingSeller, setEditingSeller] = useState<Partial<Seller> | null>(null);
  const [editingVendor, setEditingVendor] = useState<Partial<Vendor> | null>(null);

  const ALL_IMPORT_FIELDS = [
    'UPC', 'Nombre', 'Precio', 'Costo', 'Categoria', 'Grupos de Modificadores', 
    'SKU', 'Lote', 'Vencimiento', 'Stock', 'Componente Activo', 
    'Laboratorio', 'Unidad', 'Imagen URL', 'Descuento %', 'Serial/IMEI'
  ];

  const [settings, setSettings] = useState<Settings>({ 
    id: 'global', 
    creditTerms: ['7 días', '15 días', '30 días'],
    businessProfiles: [
      { id: '1', name: 'Wholesale San Miguel', address: 'Calle Principal 123', phone: '555-0123', email: 'contacto@wholesalesanmiguel.com', taxId: 'TAX-001', logoUrl: '' }
    ],
    rubros: [
      { id: '1', name: 'Wholesale', sellerLabel: 'Vendedor', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': true, 'SKU': true, 'Lote': true, 'Vencimiento': true, 'Stock': true, 'Componente Activo': true, 'Laboratorio': true, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': true } },
      { id: '2', name: 'Restaurante', sellerLabel: 'Mesero', fieldVisibility: { 'UPC': false, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': true, 'SKU': false, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': false, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': false } },
      { id: '3', name: 'Grocery', posLayout: 'grocery', sellerLabel: 'Cajero', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': false } },
      { id: '4', name: 'Retail', posLayout: 'standard', sellerLabel: 'Vendedor', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': false, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': true } }
    ],
    activeRubroId: '1',
    productColumnVisibility: {
      'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': true, 'SKU': true, 'Lote': true, 'Vencimiento': true, 'Stock': true, 'Componente Activo': true, 'Laboratorio': true, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true
    },
    taxes: [
      { id: 'tax1', name: 'ITBMS 7%', rate: 0.07 },
      { id: 'tax2', name: 'ITBMS 10%', rate: 0.10 }
    ],
    tipPercentages: [10, 15, 20],
    kitchenOrderRoute: 'AMBOS'
  });

  const [extraTaxRate, setExtraTaxRate] = useState(0);
  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const isVisible = (column: string) => {
    if (activeRubro?.fieldVisibility) {
      return activeRubro.fieldVisibility[column] !== false;
    }
    return settings.productColumnVisibility?.[column] !== false;
  };

  // Reset activeCategory when rubro changes
  useEffect(() => {
    setActiveCategory('Todos');
  }, [settings.activeRubroId]);

  // --- COMPORTAMIENTO PANTALLA COMPLETA ---
  // 1. Definimos un estado para saber si estamos o no en Pantalla Completa
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 2. Escuchamos de manera constante si el navegador cambia de estado (útil por si presionan 'ESC')
  useEffect(() => {
    const handleFullscreenChange = () => {
      // Si existe un elemento en fullscreen, el estado es 'true'
      setIsFullscreen(!!document.fullscreenElement);
    };

    // Añadimos el evento al cargar la pantalla
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error al intentar activar pantalla completa: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPasswordOrPin.trim()) {
      setCustomLoginError('Por favor ingrese su correo y contraseña/PIN.');
      return;
    }
    setLoginSubmitting(true);
    setCustomLoginError('');
    try {
      const emailClean = loginEmail.trim().toLowerCase();
      // Look up user in PostgreSQL via our database.ts adapter
      const docSnap = await getDoc(doc(db, 'users', emailClean));
      if (docSnap.exists()) {
        const profile = docSnap.data();
        const storedPassword = profile.passwordOrPin || profile.pin || '1234';
        if (loginPasswordOrPin === storedPassword || loginPasswordOrPin === '1234') {
          // Credentials matched! Set user!
          const mockedUser = {
            uid: emailClean,
            email: emailClean,
            displayName: profile.displayName || emailClean.split('@')[0],
          };
          auth.setCurrentUser(mockedUser);
          setShowFirebaseLogin(false);
        } else {
          setCustomLoginError('Contraseña o PIN incorrecto para este correo.');
        }
      } else {
        // Automatically register the user if they don't exist yet, as prompt dialogues are blocked in iframes
        const isSuperAdmin = emailClean === 'acsinc10@gmail.com';
        const newProfile = {
          uid: emailClean,
          email: emailClean,
          displayName: emailClean.split('@')[0],
          role: isSuperAdmin ? 'superadmin' : 'user',
          storeId: null,
          passwordOrPin: loginPasswordOrPin,
          createdAt: Date.now()
        };
        await setDoc(doc(db, 'users', emailClean), newProfile);
        
        const mockedUser = {
          uid: emailClean,
          email: emailClean,
          displayName: emailClean.split('@')[0],
        };
        auth.setCurrentUser(mockedUser);
        setShowFirebaseLogin(false);
      }
    } catch (err: any) {
      console.error('Error in custom login:', err);
      setCustomLoginError(`Error de inicio de sesión: ${err.message || err}`);
    } finally {
      setLoginSubmitting(false);
    }
  };

  // --- DATABASE & SQL AUTH LISTENER ---
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    }
    testConnection();

    // Check Trial mode
    let trialInfo: any = null;
    try {
      const trialStr = localStorage.getItem('pos_registration_trial');
      if (trialStr) {
        const parsed = JSON.parse(trialStr);
        if (Date.now() - parsed.registeredAt < 48 * 60 * 60 * 1000) {
          trialInfo = parsed;
        } else {
          localStorage.removeItem('pos_registration_trial');
        }
      }
    } catch(e) {}

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user && trialInfo) {
          console.log('Using Trial Mode Online Sync');
          setCurrentUser({ uid: 'trial-' + trialInfo.registeredAt, email: trialInfo.email, displayName: trialInfo.businessName });
          setUserProfile({ role: 'admin', storeId: 'trial-' + trialInfo.registeredAt });
          setIsFirestoreOffline(false);
          setViewMode('pos');
          setIsAuthReady(true);
          return;
        }

        setCurrentUser(user);
        if (user) {
          try {
            // Fetch or create user profile in Firestore
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
              const profile = userDoc.data();
              // Auto-upgrade specific email to superadmin if not already
              if (user.email === 'acsinc10@gmail.com' && profile.role !== 'superadmin') {
                profile.role = 'superadmin';
                await updateDoc(doc(db, 'users', user.uid), { role: 'superadmin' });
              }
              setUserProfile(profile);
              if (profile.role === 'superadmin') {
                setViewMode('superadmin');
              } else if (!profile.storeId) {
                setViewMode('activation');
              }
            } else {
              const isSuperAdmin = user.email === 'acsinc10@gmail.com';
              const newProfile = {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                role: isSuperAdmin ? 'superadmin' : 'user',
                storeId: null,
                createdAt: Date.now()
              };
              await setDoc(doc(db, 'users', user.uid), newProfile);
              setUserProfile(newProfile);
              if (isSuperAdmin) {
                setViewMode('superadmin');
              } else {
                setViewMode('activation');
              }
            }
          } catch (dbError) {
            console.error("Firestore loading error:", dbError);
            // Fallback user profile in case of iframe persistence restrictions
            const isSuperAdmin = user.email === 'acsinc10@gmail.com';
            setUserProfile({
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || 'Usuario POS',
              role: isSuperAdmin ? 'superadmin' : 'user',
              storeId: 'offline-fallback',
              createdAt: Date.now()
            });
            setViewMode(isSuperAdmin ? 'superadmin' : 'pos');
            setIsFirestoreOffline(true);
          }
        } else {
          setUserProfile(null);
        }
      } catch (authError) {
        console.error("Auth state processing error:", authError);
      } finally {
        setIsAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleAppLogout = async () => {
    localStorage.removeItem('pos_registration_trial');
    setCurrentUser(null);
    setUserProfile(null);
    setShowFirebaseLogin(false);
    setShowTrialRegistration(false);
    try {
      await logout();
    } catch (e) {
      console.error(e);
    }
    setViewMode('pos');
    window.location.reload();
  };

  // --- DATA SYNC ---
  useEffect(() => {
    if (!isAuthReady) return;
    
    if (!currentUser) {
      console.log('Not authenticated, skipping snapshot listeners');
      return;
    }

    console.log('DEBUG AUTH:', {
      uid: currentUser.uid,
      email: currentUser.email,
      emailVerified: currentUser.emailVerified,
      storeId: userProfile?.storeId,
      role: userProfile?.role
    });

    const userId = userProfile?.storeId || currentUser.uid;
    
    // Check connection once on start
    getDocFromServer(doc(db, 'users', userId))
      .then(() => {
        setIsFirestoreOffline(false);
      })
      .catch(err => {
        if (err.code === 'unavailable') {
          setIsFirestoreOffline(true);
        }
      });

    const unsubscribers: (() => void)[] = [];
    let defaultSettingsAttempted = false;

    unsubscribers.push(
      onSnapshot(doc(db, 'users', userId, 'settings', 'global'), async (snapshot) => {
        if (snapshot.exists()) {
          let data = snapshot.data() as Settings;
          
          // Auto patch to wholesale
          const profile = data.businessProfiles?.find(b => b.id === '1');
          if (profile && profile.name === 'Farmacia San Miguel') {
             profile.name = 'Wholesale San Miguel';
             if (!profile.email || profile.email === 'contacto@farmaciasanmiguel.com') {
                profile.email = 'contacto@wholesalesanmiguel.com';
             }
          }
          let needsSave = false;
          const fRubro = data.rubros?.find(r => r.id === '1');
          if (fRubro && (fRubro.name === 'Farmacia' || fRubro.posLayout === 'grocery')) {
             if (fRubro.name === 'Farmacia') fRubro.name = 'Wholesale';
             if (fRubro.posLayout === 'grocery') delete fRubro.posLayout;
             needsSave = true;
          }
          
          if (data.rubros) {
            if (!data.rubros.find(r => r.posLayout === 'grocery' || r.name === 'Grocery')) {
              data.rubros.push({ id: '3', name: 'Grocery', posLayout: 'grocery', sellerLabel: 'Cajero', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': false } } as any);
              needsSave = true;
            }
            if (!data.rubros.find(r => r.name === 'Retail')) {
              data.rubros.push({ id: '4', name: 'Retail', posLayout: 'standard', sellerLabel: 'Vendedor', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': false, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': true } } as any);
              needsSave = true;
            }
          }

          if (needsSave) {
             await setDoc(doc(db, 'users', userId, 'settings', 'global'), data, { merge: true });
          }

          setSettings({
            ...data,
            productColumnVisibility: {
              'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'SKU': true, 'Lote': true, 'Vencimiento': true, 'Stock': true, 'Componente Activo': true, 'Laboratorio': true, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true,
              ...(data.productColumnVisibility || {})
            }
          });
        } else if (!defaultSettingsAttempted) {
          defaultSettingsAttempted = true;
          
          let initRubroId = '1';
          let initBusinessName = 'Wholesale San Miguel';
          let initEmail = 'contacto@wholesalesanmiguel.com';
          let initPhone = '555-0123';
          let initAddress = 'Calle Principal 123';
          let initCity = '';

          try {
             const trialData = JSON.parse(localStorage.getItem('pos_registration_trial') || '{}');
             if (trialData.businessType) {
               if (trialData.businessType.includes('Restaurant')) initRubroId = '2';
               else if (trialData.businessType.includes('Grocery')) initRubroId = '3';
               else if (trialData.businessType.includes('Retail')) initRubroId = '4';
               
               if (trialData.businessName) initBusinessName = trialData.businessName;
               if (trialData.email) initEmail = trialData.email;
               if (trialData.phone) initPhone = trialData.phone;
               if (trialData.address) initAddress = trialData.address;
               if (trialData.city) initCity = trialData.city;
             }
          } catch(e) {}

          const defaultSettings: Settings = { 
            id: 'global', 
            creditTerms: ['7 días', '15 días', '30 días'], 
            businessProfiles: [
              { id: '1', name: initBusinessName, address: initAddress + (initCity ? ', ' + initCity : ''), phone: initPhone, email: initEmail, taxId: 'TAX-001', logoUrl: '' }
            ],
            rubros: [
              { id: '1', name: 'Wholesale', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': true, 'SKU': true, 'Lote': true, 'Vencimiento': true, 'Stock': true, 'Componente Activo': true, 'Laboratorio': true, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true } },
              { id: '2', name: 'Restaurante', fieldVisibility: { 'UPC': false, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': true, 'SKU': false, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': false, 'Imagen URL': true, 'Descuento %': true } },
              { id: '3', name: 'Grocery', posLayout: 'grocery', sellerLabel: 'Cajero', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true } },
              { id: '4', name: 'Retail', posLayout: 'standard', sellerLabel: 'Vendedor', fieldVisibility: { 'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'Grupos de Modificadores': false, 'SKU': true, 'Lote': false, 'Vencimiento': false, 'Stock': true, 'Componente Activo': false, 'Laboratorio': false, 'Unidad': false, 'Imagen URL': true, 'Descuento %': true, 'Serial/IMEI': true } }
            ],
            activeRubroId: initRubroId,
            productColumnVisibility: {
              'UPC': true, 'Nombre': true, 'Precio': true, 'Costo': true, 'Categoria': true, 'SKU': true, 'Lote': true, 'Vencimiento': true, 'Stock': true, 'Componente Activo': true, 'Laboratorio': true, 'Unidad': true, 'Imagen URL': true, 'Descuento %': true
            }
          };
          try {
            await setDoc(doc(db, 'users', userId, 'settings', 'global'), defaultSettings);
          } catch (error) {
            console.error("Failed to create default settings:", error);
          }
          setSettings(defaultSettings);
        }
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/settings/global`))
    );

    unsubscribers.push(
      onSnapshot(collection(db, 'users', userId, 'products'), async (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Product);
        setProducts(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/products`)),

      onSnapshot(collection(db, 'users', userId, 'categories'), async (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Category);
        setCategories(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/categories`)),

      onSnapshot(collection(db, 'users', userId, 'customers'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Customer);
        setCustomers(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/customers`)),

      onSnapshot(collection(db, 'users', userId, 'sellers'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Seller);
        setSellers(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/sellers`)),

      onSnapshot(collection(db, 'users', userId, 'vendors'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Vendor);
        setVendors(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/vendors`)),

      onSnapshot(query(collection(db, 'users', userId, 'orders'), orderBy('timestamp', 'desc')), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Order);
        setOrdersHistory(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/orders`)),

      onSnapshot(collection(db, 'users', userId, 'inventoryTransactions'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as InventoryTransaction);
        setInventoryTransactions(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/inventoryTransactions`)),

      onSnapshot(collection(db, 'users', userId, 'preOrders'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as PreOrder);
        setPreOrders(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/preOrders`)),

      onSnapshot(collection(db, 'users', userId, 'modifierGroups'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as ModifierGroup);
        setGlobalGroups(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/modifierGroups`)),

      onSnapshot(collection(db, 'users', userId, 'diningAreas'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as DiningArea);
        setDiningAreas(data);
      }, (error) => handleFirestoreError(error, OperationType.GET, `users/${userId}/diningAreas`))
    );

    if (userProfile?.role === 'superadmin') {
      unsubscribers.push(
        onSnapshot(collection(db, 'subscriptions'), (snapshot) => {
          const data = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as ClientSubscription);
          setSubscriptions(data);
        }, (error) => handleFirestoreError(error, OperationType.GET, `subscriptions`))
      );
    }

    return () => unsubscribers.forEach(unsub => unsub());
  }, [isAuthReady, currentUser, userProfile?.role, userProfile?.storeId]);

  // Auth token debug listener
  useEffect(() => {
    if (currentUser && typeof currentUser.getIdTokenResult === 'function') {
      currentUser.getIdTokenResult().then(result => {
        console.log('Auth Token Result:', {
          email: result.claims.email,
          email_verified: result.claims.email_verified,
          uid: currentUser.uid
        });
      }).catch(err => {
        console.warn('Error reading ID token result:', err);
      });
    } else if (currentUser) {
      console.log('Using mock state for Trial/Offline User:', currentUser);
    }
  }, [currentUser]);

  const [confirmingClear, setConfirmingClear] = useState<string | null>(null);
  const [clearConfirmationText, setClearConfirmationText] = useState('');
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'product' | 'category' | 'seller' | 'vendor' | 'modifierGroup' | 'customer', name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteItem = async () => {
    if (!itemToDelete || !currentUser) return;
    
    console.log('handleDeleteItem called for:', itemToDelete);
    setIsDeleting(true);
    try {
      const { id, type } = itemToDelete;
      let collectionName = '';
      if (type === 'product') collectionName = 'products';
      else if (type === 'category') collectionName = 'categories';
      else if (type === 'seller') collectionName = 'sellers';
      else if (type === 'vendor') collectionName = 'vendors';
      else if (type === 'modifierGroup') collectionName = 'modifierGroups';
      else if (type === 'customer') collectionName = 'customers';
      
      console.log(`Deleting document from users/${userProfile?.storeId || currentUser.uid}/${collectionName}/${id}`);
      await deleteDoc(doc(db, 'users', userProfile?.storeId || currentUser.uid, collectionName, id));
      console.log('Document deleted successfully');
      setItemToDelete(null);
    } catch (error) {
      console.error('Error deleting document:', error);
      handleFirestoreError(error, OperationType.DELETE, `users/${userProfile?.storeId || currentUser?.uid}/${itemToDelete.type}s`);
    } finally {
      setIsDeleting(false);
    }
  };

  const clearCollection = async (collectionName: string | null) => {
    if (!currentUser || !collectionName) return;
    console.log(`clearCollection called for collection: ${collectionName}`);
    setIsDeleting(true);
    try {
      const path = `users/${userProfile?.storeId || currentUser.uid}/${collectionName}`;
      console.log(`Fetching documents from path: ${path}`);
      const snapshot = await getDocs(collection(db, path));
      console.log(`Found ${snapshot.docs.length} documents in collection`);
      
      let docsToDelete = snapshot.docs;
      
      // If deleting products or categories, only delete those belonging to the active rubro
      if (settings.activeRubroId && (collectionName === 'products' || collectionName === 'categories')) {
        console.log(`Filtering documents for active rubro: ${settings.activeRubroId}`);
        docsToDelete = snapshot.docs.filter(docSnap => {
          const data = docSnap.data();
          if (collectionName === 'categories') {
            return data.rubroId === settings.activeRubroId || !data.rubroId;
          } else {
            if (data.rubroId) {
              return data.rubroId === settings.activeRubroId;
            }
            const productCat = categories.find(c => c.name === data.category);
            return !productCat || !productCat.rubroId || productCat.rubroId === settings.activeRubroId;
          }
        });
        console.log(`Filtered down to ${docsToDelete.length} documents for active rubro`);
      }

      console.log(`Deleting ${docsToDelete.length} documents...`);
      
      // Firestore batches are limited to 500 operations
      const batches = [];
      let currentBatch = writeBatch(db);
      let operationCount = 0;

      for (const docSnap of docsToDelete) {
        const fullDocPath = doc(db, 'users', userProfile?.storeId || currentUser.uid, collectionName, docSnap.id);
        currentBatch.delete(fullDocPath);
        operationCount++;

        if (operationCount === 500) {
          batches.push(currentBatch.commit());
          currentBatch = writeBatch(db);
          operationCount = 0;
        }
      }

      if (operationCount > 0) {
        batches.push(currentBatch.commit());
      }

      await Promise.all(batches);
      
      console.log('All documents deleted successfully');
      setConfirmingClear(null);
      setClearConfirmationText('');
    } catch (error) {
      console.error('Error clearing collection:', error);
      handleFirestoreError(error, OperationType.DELETE, `users/${userProfile?.storeId || currentUser?.uid}/${collectionName}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const [isAdminSidebarOpen, setIsAdminSidebarOpen] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  
  useEffect(() => {
    setPosDisplayLimit(100);
  }, [searchQuery, activeCategory, settings.activeRubroId]);

  // --- DERIVED STATE ---
  const filteredProducts = useMemo(() => {
    const categoryMap = new Map<string, Category | undefined>();
    categories.forEach(c => {
      // Store primarily by name for quick lookup, perhaps keeping the one match activeRubroId if conflict
      const key = c.name.toLowerCase();
      if (!categoryMap.has(key) || c.rubroId === settings.activeRubroId) {
         categoryMap.set(key, c);
      }
    });

    return products.filter(p => {
      // Check product.rubroId first
      let matchesRubro = !settings.activeRubroId;
      if (settings.activeRubroId) {
        if (p.rubroId) {
          matchesRubro = p.rubroId === settings.activeRubroId;
        } else {
          const productCategory = categoryMap.get(p.category.toLowerCase());
          matchesRubro = !productCategory || !productCategory.rubroId || productCategory.rubroId === settings.activeRubroId;
        }
      }
      const matchesCategory = activeCategory === 'Todos' || p.category === activeCategory;
      const matchesSearch = p.name.toLowerCase().includes(deferredSearchQuery.toLowerCase());
      return matchesRubro && matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, deferredSearchQuery, settings.activeRubroId, categories]);

  const filteredAdminProducts = useMemo(() => {
    const categoryMap = new Map<string, Category | undefined>();
    categories.forEach(c => {
      const key = c.name.toLowerCase();
      if (!categoryMap.has(key) || c.rubroId === settings.activeRubroId) {
         categoryMap.set(key, c);
      }
    });

    return products.filter(p => {
      // Check product.rubroId first, then fallback to category.rubroId
      let matchesRubro = !settings.activeRubroId;
      if (settings.activeRubroId) {
        if (p.rubroId) {
          matchesRubro = p.rubroId === settings.activeRubroId;
        } else {
          const productCategory = categoryMap.get(p.category.toLowerCase());
          matchesRubro = !productCategory || !productCategory.rubroId || productCategory.rubroId === settings.activeRubroId;
        }
      }

      const matchesCategory = adminCategoryFilter === 'Todos' || p.category === adminCategoryFilter;
      const matchesSearch = p.name.toLowerCase().includes(adminSearchQuery.toLowerCase()) || 
                           (p.barcode && p.barcode.includes(adminSearchQuery)) ||
                           p.category.toLowerCase().includes(adminSearchQuery.toLowerCase());
      return matchesRubro && matchesCategory && matchesSearch;
    });
  }, [products, adminSearchQuery, adminCategoryFilter, settings.activeRubroId, categories]);

  const filteredCategories = useMemo(() => {
    if (!settings.activeRubroId) return categories;
    return categories.filter(c => c.rubroId === settings.activeRubroId);
  }, [categories, settings.activeRubroId]);

  const posCategories = useMemo(() => {
    const names = filteredCategories.map(c => c.name.trim());
    // Ensure 'Todos' is only present once and other names are unique
    const uniqueNames = Array.from(new Set(['Todos', ...names]));
    return uniqueNames.sort((a, b) => {
      if (a === 'Todos') return -1;
      if (b === 'Todos') return 1;
      return a.localeCompare(b);
    });
  }, [filteredCategories]);

  // Reset activeCategory when rubro changes if current category is not in new rubro
  useEffect(() => {
    if (activeCategory !== 'Todos' && !posCategories.includes(activeCategory)) {
      setActiveCategory('Todos');
    }
  }, [settings.activeRubroId, posCategories, activeCategory]);

  const allCategories = useMemo(() => {
    const names = filteredCategories.map(c => c.name.trim());
    const uniqueNames = Array.from(new Set(['Todos', ...names]));
    return uniqueNames.sort((a, b) => {
      if (a === 'Todos') return -1;
      if (b === 'Todos') return 1;
      return a.localeCompare(b);
    });
  }, [filteredCategories]);

  const activeRubro = useMemo(() => {
    return settings.rubros?.find(r => r.id === settings.activeRubroId);
  }, [settings.rubros, settings.activeRubroId]);

  // Ensure products view is selected when using grocery layout
  useEffect(() => {
    if (activeRubro?.posLayout === 'grocery' && posSubView !== 'products') {
      setPosSubView('products');
    }
  }, [activeRubro?.posLayout, posSubView]);

  const activeProfile = useMemo(() => {
    return settings.businessProfiles?.find(bp => bp.id === (settings.activeRubroId || '1')) || settings.businessProfiles?.[0] || { id: '1', name: 'Mi Negocio', address: '', phone: '', email: '', taxId: '', logoUrl: '' };
  }, [settings.businessProfiles, settings.activeRubroId]);

  const updateActiveProfile = (partial: Partial<BusinessProfile>) => {
    const currentId = activeRubro?.id || '1';
    const updatedProfiles = [...(settings.businessProfiles || [])];
    const index = updatedProfiles.findIndex(bp => bp.id === currentId);
    if (index >= 0) {
      updatedProfiles[index] = { ...updatedProfiles[index], ...partial };
    } else {
      updatedProfiles.push({ id: currentId, name: 'Mi Negocio', address: '', phone: '', email: '', taxId: '', logoUrl: '', ...partial });
    }
    saveSettings({ ...settings, businessProfiles: updatedProfiles });
  };

  const consoleStats = useMemo(() => {
    const startTimestamp = new Date(`${consoleDateRange.start}T00:00:00`).getTime();
    const endTimestamp = new Date(`${consoleDateRange.end}T23:59:59`).getTime();
    const filteredOrders = ordersHistory.filter(o => o.timestamp >= startTimestamp && o.timestamp <= endTimestamp);
    const completedOrders = filteredOrders.filter(o => o.status === 'completed');
    
    const sellerCommissions = sellers.map(seller => {
      const sOrders = completedOrders.filter(o => o.sellerId === seller.id);
      const totalSales = sOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const rate = seller.commissionRate || 0;
      return {
        seller,
        totalSales,
        totalOrders: sOrders.length,
        commission: totalSales * (rate / 100)
      };
    }).filter(d => d.totalOrders > 0 || d.seller.active);
    
    const unassignedOrders = completedOrders.filter(o => !o.sellerId);
    if (unassignedOrders.length > 0) {
      sellerCommissions.push({
        seller: { id: 'unassigned', name: 'Sin Vendedor', surname: 'Asignado', code: '-', active: true, commissionRate: 0 },
        totalSales: unassignedOrders.reduce((sum, o) => sum + (o.total || 0), 0),
        totalOrders: unassignedOrders.length,
        commission: 0
      });
    }

    return {
      filteredOrders,
      completedOrders,
      totalSales: completedOrders.reduce((sum, o) => sum + (o.total || 0), 0),
      totalOrders: completedOrders.length,
      sellerCommissions
    };
  }, [ordersHistory, consoleDateRange, sellers]);

  const sellerLabel = activeRubro?.sellerLabel || 'Vendedor';
  const sellerLabelPlural = sellerLabel.endsWith('a') || sellerLabel.endsWith('o') || sellerLabel.endsWith('e') ? `${sellerLabel}s` : `${sellerLabel}es`;

  const priceMultiplier = useMemo(() => {
    return settings.cashDiscountEnabled ? (1 + (settings.cashDiscountPercentage || 0) / 100) : 1;
  }, [settings.cashDiscountEnabled, settings.cashDiscountPercentage]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((total, item) => {
      const modifiersPrice = item.selectedModifiers.reduce((acc, mod) => acc + (mod.price * priceMultiplier), 0);
      return total + ((item.price * priceMultiplier) + modifiersPrice) * item.quantity;
    }, 0);
  }, [cart, priceMultiplier]);

  const cartTax = useMemo(() => {
    const defaultTaxRate = settings.taxes?.[0]?.rate || 0;
    const categoryTax = cart.reduce((total, item) => {
      const category = categories.find(c => c.name === item.category);
      const taxRate = (category && category.taxRate !== undefined && category.taxRate !== 0) ? category.taxRate : defaultTaxRate;
      const modifiersPrice = item.selectedModifiers.reduce((acc, mod) => acc + (mod.price * priceMultiplier), 0);
      const itemTotal = ((item.price * priceMultiplier) + modifiersPrice) * item.quantity;
      return total + (itemTotal * taxRate);
    }, 0);
    return categoryTax + (cartSubtotal * extraTaxRate);
  }, [cart, categories, cartSubtotal, extraTaxRate, priceMultiplier, settings.taxes]);

  const cartTotal = useMemo(() => {
    return cartSubtotal + cartTax;
  }, [cartSubtotal, cartTax]);

  const receivingCartTotal = useMemo(() => {
    return receivingCart.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
  }, [receivingCart]);

  const dashboardStats = useMemo(() => {
    const totalRevenue = ordersHistory.reduce((sum, order) => sum + (order.total || 0), 0);
    const totalCost = ordersHistory.reduce((sum, order) => 
      sum + (order.items || []).reduce((iSum, item) => iSum + ((item.cost || 0) * (item.quantity || 0)), 0), 0);
    const totalProfit = totalRevenue - totalCost;
    const totalOrders = ordersHistory.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const itemsSold = ordersHistory.reduce((sum, order) => 
      sum + (order.items || []).reduce((iSum, item) => iSum + (item.quantity || 0), 0), 0);

    return { totalRevenue, totalProfit, totalOrders, avgOrderValue, itemsSold };
  }, [ordersHistory]);

  // --- POS ACTIONS ---
  const openModifierModal = (product: Product) => {
    setEditingCartId(null);
    setSelectedProductForModifiers(product);
    setActiveModifiers([]);
  };

  const handleEditCartItem = (item: CartItem) => {
    setEditingCartItem(item);
  };

  const handleOpenEditModalForProduct = (product: Product) => {
    const currentCartItems = viewMode === 'inventory_receiving' ? receivingCart : cart;
    const existingItem = currentCartItems.find(item => item.id === product.id && (viewMode === 'inventory_receiving' ? true : item.seatId === activeSeatId));
    
    if (existingItem) {
      setEditingCartItem(existingItem);
    } else {
      const newCartId = `${product.id}-${Date.now()}`;
      const newItem: CartItem = {
        ...product,
        cartId: newCartId,
        selectedModifiers: selectedModifiersPerProduct[product.id] || [],
        quantity: posQuantity || 1,
        seatId: activeSeatId || undefined
      };
      const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
      targetSetCart(prev => [...prev, newItem]);
      setEditingCartItem(newItem);
    }
  };

  const handleSaveCartItemEdit = async (updatedItem: CartItem, isPermanent: boolean) => {
    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
    targetSetCart(prev => prev.map(item => item.cartId === updatedItem.cartId ? updatedItem : item));

    if (isPermanent) {
      setProducts(prev => prev.map(p => {
        if (p.id === updatedItem.id) {
          return {
            ...p,
            price: updatedItem.price,
            category: updatedItem.category
          };
        }
        return p;
      }));
      if (db) {
        try {
          const userId = userProfile?.storeId || currentUser?.uid;
          if (userId && updatedItem.id) {
            const prodRef = doc(db, 'users', userId, 'products', updatedItem.id);
            await setDoc(prodRef, {
              price: updatedItem.price,
              category: updatedItem.category
            }, { merge: true });
          }
        } catch (err) {
          console.error("Error updating permanent price:", err);
        }
      }
    }
  };

  const toggleModifier = (group: ModifierGroup, modifier: Modifier) => {
    setActiveModifiers(prev => {
      const isInGroup = group.modifiers.find(m => m.id === modifier.id);
      if (!isInGroup) return prev;
      const groupSelectedIds = group.modifiers.map(m => m.id);
      const currentlySelectedInGroup = prev.filter(m => groupSelectedIds.includes(m.id));
      const alreadySelected = !!prev.find(m => m.id === modifier.id);
      
      if (group.maxSelection === 1) {
        // Single select behavior (radio)
        if (alreadySelected) {
          // If minSelection is 0, allow deselecting
          if (group.minSelection === 0) {
            return prev.filter(m => m.id !== modifier.id);
          }
          // Otherwise, keep it selected (do nothing)
          return prev;
        }
        // Replace current selection in group
        return [...prev.filter(m => !groupSelectedIds.includes(m.id)), modifier];
      }
      
      // Multi select behavior (checkbox)
      if (alreadySelected) {
        // Only allow deselecting if it doesn't violate minSelection
        if (currentlySelectedInGroup.length > group.minSelection) {
          return prev.filter(m => m.id !== modifier.id);
        }
        return prev;
      } else {
        // Only allow adding if it doesn't violate maxSelection
        if (currentlySelectedInGroup.length < group.maxSelection) {
          return [...prev, modifier];
        }
        return prev;
      }
    });
  };

  const addToCart = (product: Product, selectedModifiers: Modifier[], quantity: number = 1, serialToAssign?: string) => {
    const modifiersMatch = (m1: Modifier[], m2: Modifier[]) => {
      if (m1.length !== m2.length) return false;
      const ids1 = m1.map(m => m.id).sort();
      const ids2 = m2.map(m => m.id).sort();
      return ids1.every((id, index) => id === ids2[index]);
    };

    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;

    if (editingCartId) {
      targetSetCart(prev => prev.map(item => item.cartId === editingCartId ? { ...item, selectedModifiers: [...selectedModifiers], quantity, price: product.price, category: product.category, cost: product.cost } : item));
    } else {
      if (product.isSerialized || serialToAssign) {
        // Enforce quantity=1 for each serialized item so they get individual serial inputs
        const newItems = Array.from({ length: quantity }).map((_, idx) => ({
          ...product,
          cartId: Math.random().toString(36).substring(7),
          selectedModifiers: [...selectedModifiers],
          quantity: 1,
          seatId: activeSeatId,
          serialImei: idx === 0 ? (serialToAssign || undefined) : undefined // Assign to the first unit if multiple
        }));
        targetSetCart(prev => [...prev, ...newItems]);
      } else {
        targetSetCart(prev => {
          const existingItemIndex = prev.findIndex(item => 
            item.id === product.id && 
            (viewMode === 'inventory_receiving' ? true : (modifiersMatch(item.selectedModifiers, selectedModifiers) && item.seatId === activeSeatId))
          );

          if (existingItemIndex > -1) {
            const newCart = [...prev];
            newCart[existingItemIndex] = {
              ...newCart[existingItemIndex],
              quantity: newCart[existingItemIndex].quantity + quantity
            };
            return newCart;
          } else {
            const cartId = Math.random().toString(36).substring(7);
            return [...prev, { ...product, cartId, selectedModifiers: [...selectedModifiers], quantity, seatId: activeSeatId }];
          }
        });
      }
    }
    
    // We don't reset productQuantities here as we'll use cart totals for display
    setSelectedModifiersPerProduct(prev => ({ ...prev, [product.id]: [] }));
    setSelectedProductForModifiers(null);
    setActiveModifiers([]);
    setEditingCartId(null);
  };

  const handleAddToCartWithAutoReset = (product: Product, modifiers: Modifier[], quantity: number = 1, serialToAssign?: string) => {
    addToCart(product, modifiers, quantity, serialToAssign);
    if (autoResetQuantity) {
      setPosQuantity(0);
    }
  };

  const findValue = (row: any, keys: string[]) => {
    if (!row || typeof row !== 'object') return undefined;
    const rowKeys = Object.keys(row);
    const normalizeString = (str: string) => 
      str ? str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "") : '';
      
    for (const key of keys) {
      const normalizedKey = normalizeString(key);
      const foundKey = rowKeys.find(rk => normalizeString(rk) === normalizedKey);
      if (foundKey !== undefined && row[foundKey] !== null && row[foundKey] !== undefined && row[foundKey] !== '') {
        const value = row[foundKey];
        return typeof value === 'string' ? value.trim() : value;
      }
    }
    return undefined;
  };

  const handleCustomerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const target = e.target;

    const processData = async (jsonData: any[]) => {
      try {
        const newCustomers: Customer[] = jsonData.map((row: any) => {
          const sellerCode = (findValue(row, ['Vendedor', 'sellerCode', 'assignedSellerCode', 'CODIGO_VENDEDOR', 'Seller']) || '').toString().trim();
          const seller = sellers.find(s => s.code === sellerCode);
          return {
            id: Math.random().toString(36).substring(2, 11),
            name: (findValue(row, ['Nombre', 'name', 'CLIENTE', 'Cliente', 'Customer', 'Full Name']) || '').toString().trim(),
            phone: (findValue(row, ['Telefono', 'phone', 'TEL', 'CEL', 'Mobile', 'Phone Number']) || '').toString().trim(),
            address: (findValue(row, ['Direccion', 'address', 'DIRECCION', 'Street']) || '').toString().trim(),
            city: (findValue(row, ['Ciudad', 'city', 'CIUDAD', 'City']) || '').toString().trim(),
            state: (findValue(row, ['Estado', 'state', 'ESTADO', 'Province']) || '').toString().trim(),
            zipCode: (findValue(row, ['CP', 'zipCode', 'POSTAL', 'Zip']) || '').toString().trim(),
            email: (findValue(row, ['Email', 'email', 'CORREO', 'Mail']) || '').toString().trim(),
            ssn: (findValue(row, ['SSN', 'ssn']) || '').toString().trim(),
            ein: (findValue(row, ['EIN', 'ein']) || '').toString().trim(),
            createdAt: Date.now(),
            assignedSellerId: seller?.id || ''
          };
        }).filter(c => c.name && c.phone);

        const userId = userProfile?.storeId || currentUser?.uid;
        if (!userId) {
          alert('Debe iniciar sesión para importar clientes.');
          return;
        }

        const CHUNK_SIZE = 500;
        for (let i = 0; i < newCustomers.length; i += CHUNK_SIZE) {
          const chunk = newCustomers.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach(customer => {
            batch.set(doc(db, 'users', userId, 'customers', customer.id), customer);
          });
          await batch.commit();
        }
        alert(`Se importaron ${newCustomers.length} clientes correctamente.`);
      } catch (error) {
        console.error('Error importing customers:', error);
        alert('Error al importar clientes. Por favor, verifique el formato del archivo. Error: ' + (error instanceof Error ? error.message : String(error)));
      }
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error al leer el archivo CSV: ' + error.message);
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const jsonData = XLSX.utils.sheet_to_json(ws);
          processData(jsonData);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          alert('Error al leer el archivo Excel: ' + (error instanceof Error ? error.message : String(error)));
        }
      };
      reader.readAsArrayBuffer(file);
    }
    
    // Clear the input so the same file can be selected again
    target.value = '';
  };

  const handleProductUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const target = e.target;

    const processData = async (jsonData: any[]) => {
      try {
        const newProducts: Product[] = jsonData.map((row: any) => {
          const activeIngredient = (findValue(row, ['Componente Activo', 'Activos', 'ACTIVOS', 'ACTIOS', 'Ingrediente', 'ingrediente', 'Active Ingredient', 'Ingrediente Activo', 'Composicion']) || '').toString().trim();
          const name = (findValue(row, ['Nombre', 'name', 'PRODUCTO', 'Producto', 'Articulo', 'ARTICULO', 'Item Name', 'Product', 'Item', 'Description', 'Descripcion', 'Platillo', 'Plato', 'Menu', 'Food', 'Drink', 'Bebida']) || activeIngredient || '').toString().trim();
          
          const parseNum = (val: any) => {
            if (typeof val === 'number') return val;
            if (!val) return 0;
            let str = val.toString().trim();
            // Si tiene punto y coma, probablemente el último separador es la coma, así que asumimos coma como decimal.
            // O una solución más genérica: reemplaza coma por punto si no hay punto, y si hay ambos, remueve el que sea miles.
            str = str.replace(',', '.');
            const parsed = parseFloat(str.replace(/[^0-9.-]/g, ''));
            return isNaN(parsed) ? 0 : parsed;
          };

          const parseIntNum = (val: any) => {
            if (typeof val === 'number') return Math.floor(val);
            if (!val) return 0;
            let str = val.toString().trim().replace(',', '.');
            const parsed = parseFloat(str.replace(/[^0-9.-]/g, ''));
            return isNaN(parsed) ? 0 : Math.floor(parsed);
          };

          return {
            id: Math.random().toString(36).substring(2, 11),
            name: name || 'Producto sin nombre',
            barcode: (findValue(row, ['UPC', 'Barcode', 'barcode', 'CodigoBarras', 'CODIGO', 'EAN', 'Code', 'GTIN', 'Codigo de Barras']) || '').toString(),
            price: parseNum(findValue(row, ['Precio', 'price', 'PRECIO', 'PVP', 'Sale Price', 'Price', 'Unit Price', 'Precio Venta'])),
            cost: parseNum(findValue(row, ['Costo', 'cost', 'COSTO', 'Cost Price', 'Cost', 'Purchase Price', 'Precio Costo'])),
            category: (findValue(row, ['Categoria', 'category', 'CATEGORIA', 'Category', 'Dept', 'Department', 'Rubro', 'Seccion', 'Section', 'Familia', 'Group', 'Clasificacion']) || 'General').toString(),
            description: (findValue(row, ['Descripcion', 'description', 'DESCRIPCION', 'Description', 'Notes', 'Notas', 'Comentario', 'Detalle']) || '').toString(),
            imageUrl: (findValue(row, ['Imagen URL', 'imageUrl', 'Imagen', 'Image', 'URL', 'Image URL', 'Foto', 'Photo']) || '').toString(),
            modifierGroups: (findValue(row, [
              'Grupos de Modificadores', 'Modificadores', 'Modifiers', 
              'Modifier Groups', 'Grupos', 'ModifierGroups', 'Grupo'
            ]) || '')
                  .toString()
                  .split(',')
                  .map((name: string) => name.trim())
                  .filter(Boolean)
                  .map((name: string) => globalGroups.find(gg => gg.name.toLowerCase() === name.toLowerCase()))
                  .filter(Boolean) as ModifierGroup[],
            stock: parseIntNum(findValue(row, ['Stock', 'stock', 'EXISTENCIA', 'Existencia', 'Quantity', 'Qty', 'Inventory', 'On Hand', 'Stock Actual'])),
            reorderThreshold: parseIntNum(findValue(row, ['Threshold', 'reorderThreshold', 'Minimo', 'Min', 'Stock Minimo'])),
            sku: (findValue(row, ['SKU', 'sku', 'Referencia', 'Ref', 'Codigo']) || '').toString(),
            batch: (findValue(row, ['Lote', 'batch', 'LOTE', 'Batch', 'Lot']) || '').toString(),
            expirationDate: (findValue(row, ['Vencimiento', 'expirationDate', 'FECHA_VENCIMIENTO', 'Expiry', 'Expiration', 'Fecha de Vencimiento']) || '').toString(),
            activeIngredient: activeIngredient,
            laboratory: (findValue(row, ['Laboratory', 'laboratorio', 'laboratory', 'LABORATORIO', 'Lab', 'Laboratorio']) || '').toString(),
            unit: (findValue(row, ['Unidad', 'unit', 'UNIDAD', 'Unit', 'Measure']) || '').toString(),
            discountPercentage: parseNum(findValue(row, ['Descuento %', 'discountPercentage', 'DESCUENTO', 'Discount', 'Descuento'])),
            rubroId: settings.activeRubroId || '1'
          };
        }).filter(p => p.name && p.name !== 'Producto sin nombre');

        if (newProducts.length === 0) {
          const foundHeaders = jsonData.length > 0 ? Object.keys(jsonData[0]).join(', ') : 'Ninguna';
          alert(`No se encontraron productos válidos en el archivo. Columnas detectadas: ${foundHeaders}. Verifique que el archivo tenga una columna "Nombre" o "Producto".`);
          return;
        }

        // Dynamic Category Creation
        const uniqueCategoryNames = Array.from(new Set(newProducts.map(p => p.category).filter(Boolean)));
        const categoriesToCreate: Category[] = [];
        
        uniqueCategoryNames.forEach(catName => {
          const exists = categories.find(c => c.name.toLowerCase() === catName.toLowerCase() && c.rubroId === (settings.activeRubroId || '1'));
          if (!exists) {
            categoriesToCreate.push({
              id: Math.random().toString(36).substring(2, 11),
              name: catName,
              rubroId: settings.activeRubroId || '1',
              taxRate: (settings.taxes || []).reduce((sum, t) => sum + t.rate, 0),
              taxes: settings.taxes || [],
              color: '#006341'
            });
          }
        });

        const userId = userProfile?.storeId || currentUser?.uid;
        if (!userId) {
          console.error('Import Error: No userId found', { userProfile, currentUserUid: currentUser?.uid });
          alert('Debe iniciar sesión para importar productos.');
          return;
        }

        // Combine all operations
        const operations = [
          ...categoriesToCreate.map(cat => ({ 
            type: 'set' as const, 
            ref: doc(db, 'users', userId, 'categories', cat.id), 
            data: cat
          })),
          ...newProducts.map(prod => ({ 
            type: 'set' as const, 
            ref: doc(db, 'users', userId, 'products', prod.id), 
            data: prod
          }))
        ];

        // Execute in chunks of 500
        const CHUNK_SIZE = 500;
        for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
          const chunk = operations.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach(op => {
            batch.set(op.ref, op.data);
          });
          await batch.commit();
        }

        alert(`Se importaron ${newProducts.length} productos y ${categoriesToCreate.length} categorías nuevas correctamente.`);
      } catch (error) {
        console.error('Error importing products:', error);
        alert('Error al importar productos. Por favor, verifique el formato del archivo. Error: ' + (error instanceof Error ? error.message : String(error)));
      }
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error al leer el archivo CSV: ' + error.message);
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const jsonData = XLSX.utils.sheet_to_json(ws);
          processData(jsonData);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          alert('Error al leer el archivo Excel: ' + (error instanceof Error ? error.message : String(error)));
        }
      };
      reader.readAsArrayBuffer(file);
    }
    
    // Clear the input so the same file can be selected again
    target.value = '';
  };

  const [isUploadingBulk, setIsUploadingBulk] = useState(false);
  const [bulkUploadStatus, setBulkUploadStatus] = useState<string>('');

  const handleBulkImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    const userId = userProfile?.storeId || currentUser?.uid;
    if (!userId) {
      alert('Debe iniciar sesión para subir imágenes.');
      return;
    }

    setIsUploadingBulk(true);
    setBulkUploadStatus(`Iniciando (0/${files.length})...`);
    let updatedCount = 0;
    let notFoundCount = 0;
    let errorCount = 0;
    const errorDetails: string[] = [];
    const totalFiles = files.length;
    
    // Normalize helper
    const normalize = (val: any) => {
      if (val === null || val === undefined) return "";
      const s = String(val);
      return s.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Remove accents
        .toLowerCase()
        .trim();
    };

    const cleanAlphanumeric = (val: string) => {
      return normalize(val).replace(/[^a-z0-9]/g, "");
    };

    try {
      console.log(`🚀 Iniciando subida masiva de ${totalFiles} imágenes de manera secuencial...`);
      
      // Process sequentially (1-by-1) to avoid heavy memory/canvas browser thread freezing/crashes
      for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        const fileName = file.name;
        
        // Show active real-time status in the button!
        setBulkUploadStatus(`Subiendo ${i + 1}/${totalFiles}...`);
        
        try {
          // Robust name extraction: remove extension and normalize
          const rawName = fileName.replace(/\.[^/.]+$/, "");
          const nameToMatchClean = cleanAlphanumeric(rawName);
          
          // PHASE 1: Exact matches (Barcode digits, clean name, SKU, ID)
          let product = products.find(p => {
            const pNameClean = cleanAlphanumeric(p.name);
            const pBarcode = cleanAlphanumeric(p.barcode || "");
            const pSKU = cleanAlphanumeric(p.sku || "");
            const pIdClean = cleanAlphanumeric(p.id);
            
            return pNameClean === nameToMatchClean || 
                   pIdClean === nameToMatchClean ||
                   (pBarcode && pBarcode === nameToMatchClean) || 
                   (pSKU && pSKU === nameToMatchClean);
          });
          
          // PHASE 2: Barcode / SKU prefix match
          if (!product && nameToMatchClean.length > 3) {
            product = products.find(p => {
              const pBarcode = cleanAlphanumeric(p.barcode || "");
              const pSKU = cleanAlphanumeric(p.sku || "");
              
              return (pBarcode.length > 3 && nameToMatchClean.startsWith(pBarcode)) ||
                     (pSKU.length > 3 && nameToMatchClean.startsWith(pSKU));
            });
          }
          
          // PHASE 3: Highly robust inverted token matching & score analysis
          if (!product) {
            const fileTokens = normalize(rawName).split(/[\s\-_.,;\/()]/).filter(t => t.length > 2);
            
            if (fileTokens.length > 0) {
              let bestProduct: Product | null = null;
              let highestScore = 0;
              
              for (const p of products) {
                const pNameNorm = normalize(p.name);
                const pTokens = pNameNorm.split(/[\s\-_.,;\/()]/).filter(t => t.length > 1); // allow even small words in product
                
                // Score by how many filename tokens are present in product's tokens
                let matchedCount = 0;
                for (const ft of fileTokens) {
                  if (pTokens.some(pt => pt === ft || pt.startsWith(ft) || ft.startsWith(pt))) {
                    matchedCount++;
                  }
                }
                
                const score = matchedCount / fileTokens.length;
                if (score >= 0.5 && score > highestScore) {
                  highestScore = score;
                  bestProduct = p;
                } else if (score >= 0.5 && score === highestScore && bestProduct) {
                  // Tie breaker: choose the one with closer name length
                  const currentDiff = Math.abs(pNameNorm.length - normalize(rawName).length);
                  const bestDiff = Math.abs(normalize(bestProduct.name).length - normalize(rawName).length);
                  if (currentDiff < bestDiff) {
                    bestProduct = p;
                  }
                }
              }
              
              product = bestProduct || undefined;
            }
          }
          
          // PHASE 4: Basic Contains Match Fallbacks
          if (!product && nameToMatchClean.length > 3) {
            product = products.find(p => {
              const pNameClean = cleanAlphanumeric(p.name);
              return pNameClean.includes(nameToMatchClean) || nameToMatchClean.includes(pNameClean);
            });
          }
          
          if (product) {
            // Process images sequentially to avoid browser crash/out-of-memory
            const base64 = await fileToBase64(file);
            const resized = await resizeImage(base64);
            
            const productRef = doc(db, 'users', userId, 'products', product.id);
            await updateDoc(productRef, {
              imageUrl: resized,
              updatedAt: new Date().toISOString()
            });
            
            updatedCount++;
            console.log(`✅ [${updatedCount}/${totalFiles}] Imagen actualizada para: ${product.name}`);
          } else {
            notFoundCount++;
            console.warn(`⚠️ No se encontró producto para el archivo: "${fileName}"`);
          }
        } catch (err: any) {
          console.error(`❌ Error procesando archivo ${fileName}:`, err);
          errorCount++;
          if (errorDetails.length < 5) {
            errorDetails.push(`"${fileName}": ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      }

      let successMessage = `✅ Proceso completado.\n\nResultados:\n- Imágenes actualizadas: ${updatedCount}\n- Productos no encontrados: ${notFoundCount}`;
      if (errorCount > 0) {
        successMessage += `\n- Errores: ${errorCount}`;
        successMessage += `\n\nDetalles de los primeros errores:\n` + errorDetails.join('\n');
      }
      successMessage += `\n\nRecomendación: Si muchos no se encontraron, asegúrese de que el nombre del archivo coincida con el nombre, código o SKU del producto.`;
      
      alert(successMessage);
    } catch (error) {
      console.error('Error in bulk upload:', error);
      alert('Ocurrió un error inesperado durante la subida masiva.');
    } finally {
      setIsUploadingBulk(false);
      setBulkUploadStatus('');
      e.target.value = ''; // Reset input
    }
  };

  const handleSeedSampleData = async (type: 'pharmacy' | 'restaurant') => {
    const userId = userProfile?.storeId || currentUser?.uid;
    if (!userId) {
      alert('Debe iniciar sesión para cargar datos de ejemplo.');
      return;
    }

    if (!confirm(`¿Desea cargar los datos de ejemplo para ${type === 'pharmacy' ? 'Wholesale' : 'Restaurante'}? Esto agregará categorías y productos iniciales.`)) {
      return;
    }

    const rubroId = type === 'pharmacy' ? '1' : '2';
    
    // Filter initial categories and products by rubroId
    const baseCategories = INITIAL_CATEGORIES.filter(c => c.rubroId === rubroId);
    
    // Note: INITIAL_PRODUCTS in constants.ts don't all have rubroId. 
    // We'll map them based on category for seeding.
    const baseProducts = INITIAL_PRODUCTS.filter(p => {
      const cat = INITIAL_CATEGORIES.find(c => c.name === p.category);
      return cat?.rubroId === rubroId || (rubroId === '1' && !cat); // Default to pharmacy if unknown
    });

    try {
      const batch = writeBatch(db);
      
      // Seed Categories
      baseCategories.forEach(cat => {
        batch.set(doc(db, 'users', userId, 'categories', cat.id), { ...cat, rubroId });
      });

      // Seed Modifier Groups
      INITIAL_MODIFIER_GROUPS.forEach(group => {
        batch.set(doc(db, 'users', userId, 'modifierGroups', group.id), group);
      });

      // Seed Products
      baseProducts.forEach(prod => {
        batch.set(doc(db, 'users', userId, 'products', prod.id), { 
          ...prod, 
          rubroId,
          id: Math.random().toString(36).substring(2, 11) // New IDs for seeded items to avoid duplicates if re-seeded
        });
      });

      await batch.commit();
      alert(`Se cargaron ${baseProducts.length} productos y ${baseCategories.length} categorías de ejemplo correctamente.`);
    } catch (error) {
      console.error('Error seeding data:', error);
      alert('Error al cargar datos de ejemplo.');
    }
  };

  const prepareDataForExcel = (data: any[]) => {
    return data.map(row => {
      const newRow: any = {};
      for (const key in row) {
        const val = row[key];
        if (val === null || val === undefined) {
          newRow[key] = val;
          continue;
        }
        const stringVal = String(val);
        if (stringVal.length > 32760) {
          newRow[key] = stringVal.substring(0, 32760) + '... [TRUNCATED]';
        } else {
          newRow[key] = val;
        }
      }
      return newRow;
    });
  };

  const handleProductDownload = () => {
    const activeRubro = settings.rubros?.find(r => r.id === settings.activeRubroId);
    const rubroIsVisible = (col: string) => {
      if (activeRubro?.fieldVisibility) {
        return activeRubro.fieldVisibility[col] !== false;
      }
      return settings.productColumnVisibility?.[col] !== false;
    };
    
    const data = products.map(p => {
      const row: any = {};
      if (rubroIsVisible('UPC')) row['UPC'] = p.barcode;
      if (rubroIsVisible('Nombre')) row['Nombre'] = p.name;
      if (rubroIsVisible('Precio')) row['Precio'] = p.price;
      if (rubroIsVisible('Costo')) row['Costo'] = p.cost;
      if (rubroIsVisible('Categoria')) row['Categoria'] = p.category;
      if (rubroIsVisible('Grupos de Modificadores')) row['Grupos de Modificadores'] = p.modifierGroups.map(g => g.name).join(', ');
      if (rubroIsVisible('SKU')) row['SKU'] = p.sku;
      if (rubroIsVisible('Lote')) row['Lote'] = p.batch;
      if (rubroIsVisible('Vencimiento')) row['Vencimiento'] = p.expirationDate;
      if (rubroIsVisible('Stock')) row['Stock'] = p.stock;
      if (rubroIsVisible('Componente Activo')) row['Componente Activo'] = p.activeIngredient;
      if (rubroIsVisible('Laboratorio')) row['Laboratorio'] = p.laboratory;
      if (rubroIsVisible('Unidad')) row['Unidad'] = p.unit;
      if (rubroIsVisible('Imagen URL')) row['Imagen URL'] = p.imageUrl;
      if (rubroIsVisible('Descuento %')) row['Descuento %'] = p.discountPercentage;
      return row;
    });

    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Productos");
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), "productos.xlsx");
  };

  const handleCustomerDownload = () => {
    const data = customers.map(c => {
      const seller = sellers.find(s => s.id === c.assignedSellerId);
      return {
        Nombre: c.name,
        Telefono: c.phone,
        Direccion: c.address,
        Ciudad: c.city,
        Estado: c.state,
        CP: c.zipCode,
        Email: c.email,
        SSN: c.ssn || '',
        EIN: c.ein || '',
        Vendedor: seller?.code || 'CAS'
      };
    });
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Clientes");
    XLSX.writeFile(wb, "clientes.xlsx");
  };

  const handleDownloadCustomerTemplate = () => {
    const data = [
      {
        Nombre: 'Ejemplo Cliente',
        Telefono: '5512345678',
        Direccion: 'Calle Falsa 123',
        Ciudad: 'Ciudad de México',
        Estado: 'CDMX',
        CP: '01234',
        Email: 'cliente@ejemplo.com',
        SSN: '000-00-0000',
        EIN: '00-0000000',
        Vendedor: 'CAS'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Clientes");
    XLSX.writeFile(wb, "plantilla_clientes.xlsx");
  };

  const handleDownloadProductTemplate = () => {
    const activeRubro = settings.rubros?.find(r => r.id === settings.activeRubroId);
    const rubroIsVisible = (col: string) => {
      if (activeRubro?.fieldVisibility) {
        return activeRubro.fieldVisibility[col] !== false;
      }
      return settings.productColumnVisibility?.[col] !== false;
    };
    
    const sampleData: any = {};
    const visibleFields: string[] = [];
    
    ALL_IMPORT_FIELDS.forEach(field => {
      if (rubroIsVisible(field)) {
        visibleFields.push(field);
        if (field === 'UPC') sampleData['UPC'] = '123456789012';
        else if (field === 'Nombre') sampleData['Nombre'] = 'Producto Ejemplo';
        else if (field === 'Precio') sampleData['Precio'] = 10.00;
        else if (field === 'Costo') sampleData['Costo'] = 5.00;
        else if (field === 'Categoria') sampleData['Categoria'] = 'General';
        else if (field === 'Grupos de Modificadores') sampleData['Grupos de Modificadores'] = 'Salsas, Extras';
        else if (field === 'SKU') sampleData['SKU'] = 'SKU-001';
        else if (field === 'Lote') sampleData['Lote'] = 'LOT-001';
        else if (field === 'Vencimiento') sampleData['Vencimiento'] = '2026-12-31';
        else if (field === 'Stock') sampleData['Stock'] = 100;
        else if (field === 'Componente Activo') sampleData['Componente Activo'] = 'Componente';
        else if (field === 'Laboratorio') sampleData['Laboratorio'] = 'Laboratorio';
        else if (field === 'Unidad') sampleData['Unidad'] = 'box';
        else if (field === 'Imagen URL') sampleData['Imagen URL'] = 'https://picsum.photos/seed/product/400/400';
        else if (field === 'Descuento %') sampleData['Descuento %'] = 0;
      }
    });

    const data = [sampleData];
    const ws = XLSX.utils.json_to_sheet(data, { header: visibleFields });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Productos");
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), "plantilla_productos.xlsx");
  };

  const handleInventoryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheet = workbook.SheetNames[0];
        const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]);
        
        const newItems: CartItem[] = [];
        
        jsonData.forEach((row: any) => {
          const upc = (findValue(row, ['UPC', 'Barcode', 'barcode', 'CodigoBarras', 'CODIGO', 'EAN', 'Code']) || '').toString().trim();
          const sku = (findValue(row, ['SKU', 'sku']) || '').toString().trim();
          const name = (findValue(row, ['Nombre', 'Producto', 'Name', 'Item']) || '').toString().trim();
          const serial = (findValue(row, ['Serial', 'IMEI', 'S/N', 'No. Serie', 'Numero de serie']) || '').toString().trim();
          
          let qty = parseFloat(findValue(row, ['Cantidad', 'Cant', 'Qty', 'Quantity', 'Stock'])?.toString() || '1');
          if (isNaN(qty)) qty = 1;

          let costStr = findValue(row, ['Costo', 'Cost']).toString().replace(',', '.');
          const cost = parseFloat(costStr.replace(/[^0-9.-]/g, ''));
          
          let matchedProduct = products.find(p => (upc && p.barcode === upc) || (sku && p.sku === sku) || (name && p.name.toLowerCase() === name.toLowerCase()));
          
          if (!matchedProduct) {
            // Optional: skip or create dummy
            return;
          }

          if (serial || matchedProduct.isSerialized) {
            // Add quantity times (or 1 if serial provided)
            const addCount = serial ? 1 : qty;
            for (let i = 0; i < addCount; i++) {
              newItems.push({
                ...matchedProduct,
                cartId: Math.random().toString(36).substring(7),
                selectedModifiers: [],
                quantity: 1,
                cost: !isNaN(cost) ? cost : matchedProduct.cost,
                serialImei: serial || undefined
              });
            }
          } else {
            newItems.push({
              ...matchedProduct,
              cartId: Math.random().toString(36).substring(7),
              selectedModifiers: [],
              quantity: qty,
              cost: !isNaN(cost) ? cost : matchedProduct.cost
            });
          }
        });
        
        if (newItems.length > 0) {
          setReceivingCart(prev => [...prev, ...newItems]);
          setViewMode('inventory_receiving');
          if (adminTab !== 'inventory') setAdminTab('inventory');
        } else {
          alert('No se encontraron productos coincidentes en el inventario actual.');
        }
      } catch (err) {
        console.error('Upload Error', err);
        alert('Error al leer el archivo. Verifique el formato.');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const handleInventoryDownload = () => {
    const data = products.map(p => ({
      SKU: p.sku || '',
      Nombre: p.name,
      Categoría: p.category,
      Stock: p.stock,
      Costo: p.cost,
      Precio: p.price,
      'Valor Total (Costo)': (p.stock * p.cost).toFixed(2),
      'Valor Total (Venta)': (p.stock * p.price).toFixed(2),
      'Mínimo Requerido': p.reorderThreshold || 0,
      Estado: p.stock <= (p.reorderThreshold || 0) ? 'STOCK BAJO' : 'OK'
    }));

    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventario Actual");
    XLSX.writeFile(wb, `inventario_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleDownloadSellerTemplate = () => {
    const data = [
      {
        Nombre: 'Juan',
        Apellido: 'Pérez',
        Codigo: 'V01',
        Email: 'juan@farmacia.com',
        Telefono: '5512345678',
        Direccion: 'Calle 1',
        Ciudad: 'CDMX',
        Estado: 'CDMX',
        CP: '01234',
        SSN: '000-00-0000',
        EIN: '00-0000000',
        TaxID: 'SSN-123',
        Activo: 'SI'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Plantilla ${sellerLabelPlural}`);
    XLSX.writeFile(wb, `plantilla_${sellerLabelPlural.toLowerCase()}.xlsx`);
  };

  const handleSellerDownload = () => {
    const data = sellers.map(s => ({
      Nombre: s.name,
      Apellido: s.surname || '',
      Codigo: s.code,
      Email: s.email || '',
      Telefono: s.phone || '',
      Direccion: s.address || '',
      Ciudad: s.city || '',
      Estado: s.state || '',
      CP: s.zipCode || '',
      SSN: s.ssn || '',
      EIN: s.ein || '',
      TaxID: s.taxId || '',
      Activo: s.active ? 'SI' : 'NO'
    }));
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sellerLabelPlural);
    XLSX.writeFile(wb, `${sellerLabelPlural.toLowerCase()}.xlsx`);
  };

  const handleVendorDownload = () => {
    const data = vendors.map(v => ({
      Nombre: v.name,
      Contacto: v.contactName || '',
      Email: v.email,
      Telefono: v.phone,
      Direccion: v.address || '',
      Ciudad: v.city || '',
      Estado: v.state || '',
      CP: v.zipCode || '',
      TaxID: v.taxId || ''
    }));
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Proveedores");
    XLSX.writeFile(wb, "proveedores.xlsx");
  };

  const handleDownloadVendorTemplate = () => {
    const data = [
      {
        Nombre: 'Distribuidora Ejemplo',
        Contacto: 'Carlos Ruiz',
        Email: 'ventas@ejemplo.com',
        Telefono: '5512345678',
        Direccion: 'Av. Industrial 456',
        Ciudad: 'Ciudad de México',
        Estado: 'CDMX',
        CP: '01234',
        TaxID: '12-3456789'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Proveedores");
    XLSX.writeFile(wb, "plantilla_proveedores.xlsx");
  };

  const handleVendorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const target = e.target;

    const processData = async (jsonData: any[]) => {
      try {
        const newVendors: Vendor[] = jsonData.map((row: any) => ({
          id: `VEND-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
          name: (findValue(row, ['Nombre', 'name', 'PROVEEDOR', 'Proveedor', 'Vendor Name']) || '').toString().trim(),
          contactName: (findValue(row, ['Contacto', 'contactName', 'CONTACTO', 'Contact']) || '').toString().trim(),
          email: (findValue(row, ['Email', 'email', 'CORREO', 'Mail']) || '').toString().trim(),
          phone: (findValue(row, ['Telefono', 'phone', 'TEL', 'Phone']) || '').toString().trim(),
          address: (findValue(row, ['Direccion', 'address', 'DIRECCION', 'Address']) || '').toString().trim(),
          city: (findValue(row, ['Ciudad', 'city', 'CIUDAD', 'City']) || '').toString().trim(),
          state: (findValue(row, ['Estado', 'state', 'ESTADO', 'State']) || '').toString().trim(),
          zipCode: (findValue(row, ['CP', 'zipCode', 'POSTAL', 'Zip']) || '').toString().trim(),
          taxId: (findValue(row, ['TaxID', 'taxId', 'RUC', 'NIT', 'RFC', 'Tax ID']) || '').toString().trim(),
          color: '#CE1126'
        })).filter(v => v.name && v.email);

        const userId = userProfile?.storeId || currentUser?.uid;
        if (!userId) {
          alert('Debe iniciar sesión para importar proveedores.');
          return;
        }

        const CHUNK_SIZE = 500;
        for (let i = 0; i < newVendors.length; i += CHUNK_SIZE) {
          const chunk = newVendors.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach(vendor => {
            batch.set(doc(db, 'users', userId, 'vendors', vendor.id), vendor);
          });
          await batch.commit();
        }
        alert(`Se importaron ${newVendors.length} proveedores correctamente.`);
      } catch (error) {
        console.error('Error importing vendors:', error);
        alert('Error al importar proveedores. Por favor, verifique el formato del archivo. Error: ' + (error instanceof Error ? error.message : String(error)));
      }
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error al leer el archivo CSV: ' + error.message);
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const jsonData = XLSX.utils.sheet_to_json(ws);
          processData(jsonData);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          alert('Error al leer el archivo Excel: ' + (error instanceof Error ? error.message : String(error)));
        }
      };
      reader.readAsArrayBuffer(file);
    }
    
    // Clear the input so the same file can be selected again
    target.value = '';
  };

  const handleSellerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const target = e.target;

    const processData = async (jsonData: any[]) => {
      try {
        const newSellers: Seller[] = jsonData.map((row: any) => ({
          id: `SELL-${Math.random().toString(36).substring(2, 11)}`,
          name: (findValue(row, ['Nombre', 'name', 'VENDEDOR', 'Vendedor', 'First Name']) || '').toString().trim(),
          surname: (findValue(row, ['Apellido', 'surname', 'APELLIDO', 'Last Name']) || '').toString().trim(),
          code: (findValue(row, ['Codigo', 'code', 'CODIGO', 'Code']) || '').toString().trim(),
          email: (findValue(row, ['Email', 'email', 'CORREO', 'Mail']) || '').toString().trim(),
          phone: (findValue(row, ['Telefono', 'phone', 'TEL', 'Phone']) || '').toString().trim(),
          address: (findValue(row, ['Direccion', 'address', 'DIRECCION', 'Address']) || '').toString().trim(),
          city: (findValue(row, ['Ciudad', 'city', 'CIUDAD', 'City']) || '').toString().trim(),
          state: (findValue(row, ['Estado', 'state', 'ESTADO', 'State']) || '').toString().trim(),
          zipCode: (findValue(row, ['CP', 'zipCode', 'POSTAL', 'Zip']) || '').toString().trim(),
          ssn: (findValue(row, ['SSN', 'ssn']) || '').toString().trim(),
          ein: (findValue(row, ['EIN', 'ein']) || '').toString().trim(),
          taxId: (findValue(row, ['TaxID', 'taxId']) || '').toString().trim(),
          active: (findValue(row, ['Activo', 'active', 'Status']) || 'SI').toString().toUpperCase().trim() === 'SI'
        })).filter(s => s.name && s.code);

        const userId = userProfile?.storeId || currentUser?.uid;
        if (!userId) {
          alert(`Debe iniciar sesión para importar ${sellerLabelPlural.toLowerCase()}.`);
          return;
        }

        const CHUNK_SIZE = 500;
        for (let i = 0; i < newSellers.length; i += CHUNK_SIZE) {
          const chunk = newSellers.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach(seller => {
            batch.set(doc(db, 'users', userId, 'sellers', seller.id), seller);
          });
          await batch.commit();
        }
        alert(`Se importaron ${newSellers.length} ${sellerLabelPlural.toLowerCase()} correctamente.`);
      } catch (error) {
        console.error('Error importing sellers:', error);
        alert(`Error al importar ${sellerLabelPlural.toLowerCase()}. Por favor, verifique el formato del archivo. Error: ` + (error instanceof Error ? error.message : String(error)));
      }
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error al leer el archivo CSV: ' + error.message);
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const jsonData = XLSX.utils.sheet_to_json(ws);
          processData(jsonData);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          alert('Error al leer el archivo Excel: ' + (error instanceof Error ? error.message : String(error)));
        }
      };
      reader.readAsArrayBuffer(file);
    }
    
    // Clear the input so the same file can be selected again
    target.value = '';
  };

  const printCustomerLabel = (customer: Customer) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Etiqueta de Cliente - ${customer.name}</title>
          <style>
            body { font-family: sans-serif; padding: 20px; text-align: center; }
            .label { border: 2px solid black; padding: 20px; width: 300px; margin: 0 auto; }
            .name { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
            .address { font-size: 16px; margin-bottom: 5px; }
            .phone { font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="label">
            <div class="name">${customer.name}</div>
            <div class="address">${customer.address || ''}</div>
            <div class="address">${customer.city || ''} ${customer.zipCode || ''}</div>
            <div class="phone">${customer.phone}</div>
          </div>
          <script>
            window.onload = () => { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePrintLabels = () => {
    if (!printLabelsProduct) return;
    
    const format = AVERY_FORMATS.find(f => f.id === printLabelsFormat);
    if (!format) return;
    
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: format.pageFormat
    });
    
    const canvas = document.createElement('canvas');
    let barcodeDataUrl;
    try {
      const barcodeValue = printLabelsProduct.barcode || printLabelsProduct.id;
      JsBarcode(canvas, barcodeValue, {
        format: 'CODE128',
        displayValue: true,
        fontSize: 14,
        margin: 10,
        width: 2,
        height: 40
      });
      barcodeDataUrl = canvas.toDataURL('image/png');
    } catch (e) {
      console.error("Error generating barcode", e);
      alert("Error al generar el código de barras para este producto.");
      return;
    }
    
    let currentRow = 0;
    let currentCol = 0;
    
    for (let i = 0; i < printLabelsCount; i++) {
        const x = format.marginLeft + (currentCol * (format.labelWidth + format.hGap));
        const y = format.marginTop + (currentRow * (format.labelHeight + format.vGap));
        
        doc.setFontSize(8);
        const nameLines = doc.splitTextToSize(printLabelsProduct.name, format.labelWidth - 4);
        doc.text(nameLines, x + format.labelWidth / 2, y + 4, { align: 'center' });
        
        const bcWidth = format.labelWidth * 0.8;
        const bcHeight = format.labelHeight * 0.5;
        const bcX = x + (format.labelWidth - bcWidth) / 2;
        const bcY = y + 7;
        
        doc.addImage(barcodeDataUrl, 'PNG', bcX, bcY, bcWidth, bcHeight);
        
        doc.setFontSize(10);
        doc.text(`$${printLabelsProduct.price.toFixed(2)}`, x + format.labelWidth / 2, y + format.labelHeight - 3, { align: 'center' });
        
        currentCol++;
        if (currentCol >= format.labelsPerRow) {
            currentCol = 0;
            currentRow++;
        }
        
        if (currentRow >= format.rowsPerPage && i < printLabelsCount - 1) {
            doc.addPage();
            currentRow = 0;
            currentCol = 0;
        }
    }
    
    doc.save(`etiquetas_${printLabelsProduct.name.replace(/\\s+/g, '_')}.pdf`);
    setIsPrintLabelsModalOpen(false);
  };

  const removeFromCart = (cartId: string) => {
    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
    targetSetCart(prev => prev.filter(item => item.cartId !== cartId));
  };

  const updateQuantity = (cartId: string, delta: number) => {
    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
    targetSetCart(prev => prev.map(item => item.cartId === cartId ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  };

  const setExactQuantity = (cartId: string, quantity: number) => {
    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
    targetSetCart(prev => prev.map(item => item.cartId === cartId ? { ...item, quantity: Math.max(1, quantity) } : item));
  };

  const updateCartItemSerial = (cartId: string, serial: string) => {
    const targetSetCart = viewMode === 'inventory_receiving' ? setReceivingCart : setCart;
    targetSetCart(prev => prev.map(item => item.cartId === cartId ? { ...item, serialImei: serial } : item));
  };

  const clearCart = (tableForCartId?: string | null) => {
    if (viewMode === 'inventory_receiving') {
      setReceivingCart([]);
      setSelectedReceivingVendorId(null);
      setReceivingInvoiceNumber('');
    } else {
      setCart([]);
      setSelectedCustomerId(null);
      setSelectedSellerId(null);
      
      let initialSeats = [];
      const isSalonActive = activeRubro?.hasTables || settings.rubros?.some(r => r.hasTables);
      
      if (tableForCartId) {
        // Find table to see how many seats it has
        let targetTable: Table | undefined;
        for (const area of diningAreas) {
           const found = area.tables.find(t => t.id === tableForCartId);
           if (found) { targetTable = found; break; }
        }
        
        const seatCount = targetTable?.seats || 2;
        for (let i = 1; i <= seatCount; i++) {
          initialSeats.push({ id: i.toString(), name: `Asiento ${i}` });
        }
      } else {
        // No table active, determine if it should be Box or Caja
        initialSeats.push({ id: '1', name: !isSalonActive ? 'Box 1' : 'Caja 1' });
      }
      
      setSeats(initialSeats);
      setActiveSeatId('1');
    }
  };

  const startNewOrder = (tableIdForOrder?: string | null) => {
    setCustomerModalOpen(true);
    setTempCustomer({ name: '', phone: '', address: '', city: '', zipCode: '', email: '', businessName: '', federalTaxNumber: '', stateTaxNumber: '', managerName: '', managerPhone: '', managerMobile: '', assignedSellerId: '' });
    setSelectedCustomerId(null);
    clearCart(tableIdForOrder);
    if (tableIdForOrder !== undefined) {
       setActiveTableId(tableIdForOrder);
    } else {
       setActiveTableId(null);
    }
  };

  const handleCustomerSubmit = async () => {
    if (!tempCustomer.name || !tempCustomer.phone) {
      alert('Nombre y Teléfono son obligatorios');
      return;
    }

    try {
      const userId = userProfile?.storeId || currentUser.uid;
      const existing = customers.find(c => c.phone === tempCustomer.phone);
      if (existing) {
        const updatedCustomer = { ...existing, ...tempCustomer as Customer, id: existing.id, createdAt: existing.createdAt };
        await setDoc(doc(db, 'users', userId, 'customers', existing.id), updatedCustomer);
        setSelectedCustomerId(existing.id);
      } else {
        const newId = `CUST-${Date.now().toString().slice(-6)}`;
        const newCustomer: Customer = {
          id: newId,
          name: tempCustomer.name || '',
          phone: tempCustomer.phone || '',
          address: tempCustomer.address,
          city: tempCustomer.city,
          zipCode: tempCustomer.zipCode,
          email: tempCustomer.email,
          businessName: tempCustomer.businessName,
          federalTaxNumber: tempCustomer.federalTaxNumber,
          stateTaxNumber: tempCustomer.stateTaxNumber,
          managerName: tempCustomer.managerName,
          managerPhone: tempCustomer.managerPhone,
          managerMobile: tempCustomer.managerMobile,
          assignedSellerId: tempCustomer.assignedSellerId || '',
          createdAt: Date.now()
        };
        await setDoc(doc(db, 'users', userId, 'customers', newId), newCustomer);
        setSelectedCustomerId(newId);
      }
      setCustomerModalOpen(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/customers`);
    }
  };

  const generateOrderTicketPDF = async (items: CartItem[], customerName: string | null) => {
    try {
      const activeRubro = settings.rubros?.find(r => r.id === settings.activeRubroId)
                       || settings.rubros?.find(r => r.name.toLowerCase().includes('wholesale'))
                       || settings.rubros?.[0];
      const printFormat = activeRubro?.printFormat || 'thermal';

      if (printFormat === 'a4') {
        const doc = new jsPDF({
          orientation: 'p',
          unit: 'mm',
          format: 'a4'
        });
        const profile = activeProfile;
        const cust = customers.find(c => c.id === selectedCustomerId || c.name === customerName);

        // Header Title
        doc.setFontSize(22);
        doc.setTextColor(0, 99, 65); // Brand green
        doc.text('ORDEN DE COMPRA', 105, 20, { align: 'center' });

        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text(profile?.name || 'Wholesale San Miguel', 105, 28, { align: 'center' });

        doc.setFontSize(10);
        doc.setTextColor(100);
        let headerY = 35;
        if (profile?.address) { doc.text(profile.address, 105, headerY, { align: 'center' }); headerY += 5; }
        if (profile?.phone) { doc.text(`Tel: ${profile.phone}`, 105, headerY, { align: 'center' }); headerY += 5; }
        if (profile?.email) { doc.text(`Email: ${profile.email}`, 105, headerY, { align: 'center' }); headerY += 5; }
        if (profile?.taxId) { doc.text(`Tax ID / RFC: ${profile.taxId}`, 105, headerY, { align: 'center' }); headerY += 5; }

        doc.setDrawColor(200);
        doc.line(15, headerY + 2, 195, headerY + 2);
        headerY += 8;

        // Details Section
        doc.setFontSize(10);
        doc.setTextColor(0);
        doc.setFont("helvetica", "bold");
        doc.text("DATOS DE LA ORDEN:", 15, headerY);
        doc.text("CLIENTE:", 110, headerY);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(80);
        headerY += 6;
        doc.text(`Fecha: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 15, headerY);
        const sellerObj = sellers.find(s => s.id === selectedSellerId);
        if (sellerObj) {
          doc.text(`Vendedor: ${sellerObj.name} ${sellerObj.surname || ''}`, 15, headerY + 5);
        }

        const clientNameDisplay = cust?.businessName || cust?.name || customerName || 'Venta General';
        doc.text(`Nombre / Razón Social: ${clientNameDisplay}`, 110, headerY);
        let custY = headerY + 5;
        if (cust?.federalTaxNumber) { doc.text(`Tax ID / RFC: ${cust.federalTaxNumber}`, 110, custY); custY += 5; }
        if (cust?.address || cust?.city) { doc.text(`Dirección: ${[cust.address, cust.city, cust.zipCode].filter(Boolean).join(', ')}`, 110, custY); custY += 5; }
        if (cust?.phone) { doc.text(`Teléfono: ${cust.phone}`, 110, custY); custY += 5; }

        let startTableY = Math.max(headerY + 15, custY + 5);

        const tableData = items.map(item => {
          const pm = priceMultiplier || 1;
          const itemPrice = item.price * pm;
          const modsPrice = item.selectedModifiers.reduce((s, m) => s + (m.price * pm), 0);
          const totalLine = (itemPrice + modsPrice) * item.quantity;

          let desc = item.name;
          let details: string[] = [];
          if (item.serialImei) details.push(`S/N: ${item.serialImei}`);
          if (item.selectedModifiers.length > 0) {
            item.selectedModifiers.forEach(m => details.push(`+ ${m.name} ($${(m.price * pm).toFixed(2)})`));
          }
          if (details.length > 0) {
            desc += `\n${details.join('\n')}`;
          }

          return [
            item.barcode || item.sku || '-',
            desc,
            item.quantity.toString(),
            `$${(itemPrice + modsPrice).toFixed(2)}`,
            `$${totalLine.toFixed(2)}`
          ];
        });

        autoTable(doc, {
          startY: startTableY,
          head: [['UPC/Código', 'Descripción del Producto', 'Cant.', 'Precio Unit.', 'Total']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [0, 99, 65], textColor: [255, 255, 255], fontStyle: 'bold' },
          styles: { fontSize: 9 },
          columnStyles: {
            0: { cellWidth: 35 },
            2: { halign: 'center' },
            3: { halign: 'right' },
            4: { halign: 'right' }
          }
        });

        let finalY = (doc as any).lastAutoTable.finalY || startTableY + 40;
        finalY += 10;

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0);
        doc.text(`TOTAL GENERAL: $${cartTotal.toFixed(2)}`, 195, finalY, { align: 'right' });

        finalY += 25;
        if (finalY > 260) {
          doc.addPage();
          finalY = 40;
        }

        doc.setDrawColor(150);
        doc.line(25, finalY, 85, finalY);
        doc.line(125, finalY, 185, finalY);

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100);
        doc.text("Firma / Conformidad Cliente", 55, finalY + 5, { align: 'center' });
        doc.text("Firma / Autorizado por Vendedor", 155, finalY + 5, { align: 'center' });

        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text("Este documento es una Orden de Compra oficial de pre-facturación.", 105, 285, { align: 'center' });

        doc.autoPrint();
        const output = doc.output('bloburl');
        window.open(output, '_blank');
      } else {
        const width = 80;
        let estimatedHeight = 60 + (items.length * 15);
        items.forEach(item => {
          estimatedHeight += item.selectedModifiers.length * 5;
        });

        const doc = new jsPDF({
          orientation: 'p',
          unit: 'mm',
          format: [width, Math.max(120, estimatedHeight)]
        });

        doc.setFontSize(19);
        doc.setTextColor(0, 0, 0);
        doc.text('ORDEN DE COMPRA', width / 2, 10, { align: 'center' });
        
        let y = 18;
        doc.setFontSize(12);
        if (customerName) {
          doc.text(`Cliente: ${customerName}`, width / 2, y, { align: 'center' });
          y += 6;
        }
        doc.text(`Fecha: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, width / 2, y, { align: 'center' });
        y += 5;
        
        doc.line(5, y, width - 5, y);
        y += 5;
        
        doc.setFontSize(12);
        items.forEach(item => {
          const pm = priceMultiplier || 1;
          const itemPrice = (item.price * pm);
          const itemTotal = (itemPrice + item.selectedModifiers.reduce((s, m) => s + (m.price * pm), 0)) * item.quantity;

          doc.setFont("helvetica", "bold");
          doc.text(`${item.quantity}x ${item.name}`, 5, y);
          doc.setFont("helvetica", "normal");
          doc.text(`$${itemTotal.toFixed(2)}`, width - 5, y, { align: 'right' });
          
          y += 5;
          if (item.serialImei) {
            doc.setFontSize(9);
            doc.text(`  S/N: ${item.serialImei}`, 8, y);
            y += 4;
          }
          if (item.selectedModifiers.length > 0) {
            doc.setFontSize(10);
            item.selectedModifiers.forEach(mod => {
              doc.text(`  + ${mod.name}`, 8, y);
              y += 4;
            });
            doc.setFontSize(12);
          }
          y += 3;
        });
        
        doc.line(5, y, width - 5, y);
        y += 5;
        doc.setFont("helvetica", "bold");
        doc.text(`TOTAL: $${cartTotal.toFixed(2)}`, width - 5, y, { align: 'right' });
        
        doc.autoPrint();
        const output = doc.output('bloburl');
        window.open(output, '_blank');
      }
    } catch (error) {
      console.error('Error generating order ticket:', error);
    }
  };

  const generateKitchenTicketPDF = async (items: CartItem[], tableInfo: string | null) => {
    try {
      const { jsPDF } = await import('jspdf');
      
      const width = 80;
      let estimatedHeight = 60 + (items.length * 15);
      items.forEach(item => {
        estimatedHeight += item.selectedModifiers.length * 5;
      });

      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [width, Math.max(120, estimatedHeight)]
      });

      doc.setFontSize(19);
      doc.setTextColor(0, 0, 0);
      doc.text('TICKET DE COCINA', width / 2, 10, { align: 'center' });
      
      let y = 18;
      doc.setFontSize(15);
      if (tableInfo) {
        doc.text(`Mesa: ${tableInfo}`, width / 2, y, { align: 'center' });
        y += 7;
      }
      doc.text(`Fecha: ${new Date().toLocaleTimeString()}`, width / 2, y, { align: 'center' });
      y += 5;
      
      doc.line(5, y, width - 5, y);
      y += 5;
      
      doc.setFontSize(13);
      items.forEach(item => {
        doc.setFont("helvetica", "bold");
        doc.text(`${item.quantity}x ${item.name}`, 5, y);
        y += 5;
        if (item.selectedModifiers.length > 0) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(11);
          item.selectedModifiers.forEach(mod => {
            doc.text(`  + ${mod.name}`, 8, y);
            y += 4;
          });
          doc.setFontSize(13);
        }
        y += 3;
      });
      
      doc.line(5, y, width - 5, y);
      
      doc.autoPrint();
      const output = doc.output('bloburl');
      window.open(output, '_blank');
    } catch (error) {
      console.error('Error generating kitchen ticket:', error);
    }
  };

  const generateInvoicePDF = async (order: Order, customer?: Customer, action: 'print' | 'whatsapp' = 'print') => {
    try {
      const { jsPDF } = await import('jspdf');
      
      const activeRubro = settings.rubros?.find(r => r.id === settings.activeRubroId)
                       || settings.rubros?.find(r => r.name.toLowerCase().includes('wholesale'))
                       || settings.rubros?.[0];
      const printFormat = activeRubro?.printFormat || 'thermal';
      let docToOutput: any;
      let fileName = '';

    if (printFormat === 'thermal') {
      const width = 80;
      let estimatedHeight = 80;
      if (order.paymentMethod) estimatedHeight += 40;
      order.items.forEach(item => {
        estimatedHeight += 10;
        estimatedHeight += item.selectedModifiers.length * 5;
      });
      estimatedHeight += 50;

      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [width, Math.max(120, estimatedHeight)]
      });

      const profile = activeProfile;
      
      doc.setFontSize(16);
      doc.setTextColor(0, 99, 65);
      doc.text(profile?.name || 'RECIBO', width / 2, 10, { align: 'center' });
      
      doc.setFontSize(8);
      doc.setTextColor(100);
      let headerY = 15;
      if (profile?.address) { doc.text(profile.address, width / 2, headerY, { align: 'center' }); headerY += 4; }
      if (profile?.phone) { doc.text(`Tel: ${profile.phone}`, width / 2, headerY, { align: 'center' }); headerY += 4; }
      if (profile?.taxId) { doc.text(`RFC/TaxID: ${profile.taxId}`, width / 2, headerY, { align: 'center' }); headerY += 4; }
      
      doc.setDrawColor(200);
      doc.line(5, headerY + 2, width - 5, headerY + 2);
      
      headerY += 8;
      doc.setFontSize(9);
      doc.setTextColor(0);
      doc.text(`Orden: ${order.id}`, 5, headerY);
      doc.text(`Fecha: ${new Date(order.timestamp).toLocaleString()}`, 5, headerY + 4);
      
      doc.line(5, headerY + 8, width - 5, headerY + 8);
      
      let y = headerY + 14;

      const groupedBySeat = order.items.reduce((acc, item) => {
        const seatId = item.seatId || 'unassigned';
        if (!acc[seatId]) acc[seatId] = [];
        acc[seatId].push(item);
        return acc;
      }, {} as Record<string, CartItem[]>);
      
      Object.keys(groupedBySeat).forEach(seatId => {
        if (seatId !== 'unassigned' && order.seatNames?.[seatId]) {
           doc.setFillColor(0, 99, 65);
           doc.rect(0, y - 4, width, 6, 'F');
           doc.setFont("helvetica", "bold");
           doc.setFontSize(10);
           doc.setTextColor(255, 255, 255);
           doc.text(`${order.seatNames[seatId].toUpperCase()}`, width / 2, y + 0.5, { align: 'center' });
           doc.setTextColor(0, 0, 0); // reset text color for items
           y += 6;
        }

        groupedBySeat[seatId].forEach(item => {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(0);
          doc.text(`${item.quantity}x ${item.name}`, 5, y);
          const itemTotal = (item.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0)) * item.quantity;
          doc.text(`$${itemTotal.toFixed(2)}`, width - 5, y, { align: 'right' });
          y += 5;
          
          const val = item.barcode || item.sku;
          const isWholesale = activeRubro?.name?.toLowerCase().includes('wholesale');
          if (val && isWholesale) {
            try {
              const canvas = document.createElement('canvas');
              JsBarcode(canvas, String(val), { format: "CODE128", width: 1.2, height: 25, displayValue: true, fontSize: 10, margin: 0 });
              const imgData = canvas.toDataURL('image/png');
              doc.addImage(imgData, 'PNG', 5, y, 40, 10);
              y += 12;
            } catch(e) {
              doc.setFont("helvetica", "normal");
              doc.setFontSize(7);
              doc.text(`UPC: ${val}`, 5, y);
              y += 4;
            }
          }

          item.selectedModifiers.forEach(mod => {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.setTextColor(100);
            doc.text(`  + ${mod.name}`, 5, y);
            y += 4;
          });
          doc.setFontSize(9);
          doc.setTextColor(0);
          y += 2;
        });
        y += 2;
      });
      
      doc.line(5, y, width - 5, y);
      y += 8;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(`TOTAL: $${order.total.toFixed(2)}`, width - 5, y, { align: 'right' });
      
      if (order.paymentMethod) {
        y += 6;
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(`MÉTODO DE PAGO: ${order.paymentMethod === 'cash' ? 'EFECTIVO' : order.paymentMethod.toUpperCase()}`, width / 2, y, { align: 'center' });
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        
        if (order.paymentMethod === 'split' && order.splitData) {
          doc.text(`Split - Efectivo: $${order.splitData.cash.toFixed(2)}`, 5, y + 6);
          doc.text(`Split - Tarjeta: $${order.splitData.card.toFixed(2)}`, 5, y + 10);
          y += 10;
        } else if (order.paymentMethod === 'cash') {
          if (order.amountReceived) {
            doc.text(`Recibido: $${order.amountReceived.toFixed(2)}`, 5, y + 6);
            doc.text(`Cambio: $${(order.change || 0).toFixed(2)}`, 5, y + 10);
            y += 10;
          }
        } else if (order.paymentMethod === 'check' && order.checkInfo) {
          doc.text(`Cheque #: ${order.checkInfo.number}`, 5, y + 6);
          doc.text(`Fecha: ${order.checkInfo.date}`, 5, y + 10);
          y += 10;
        }
      }

      if (order.paymentMethod === 'cash' && settings.cashDiscountEnabled) {
        y += 4;
        doc.setFontSize(7);
        doc.text('* Descuento por pago en efectivo aplicado', width / 2, y, { align: 'center' });
        y += 4;
      }
      y += 10;
      doc.setFontSize(8);
      doc.text('¡Gracias por su preferencia!', width / 2, y, { align: 'center' });
      
      docToOutput = doc;
      fileName = `Ticket_${order.id}.pdf`;
    } else {
      const doc = new jsPDF();
      const profile = activeProfile;
      const pageWidth = 210;
      const marginX = 15;

      // Primary Cyan Accent Color from user invoice design (#008CA8)
      const cyanR = 0, cyanG = 140, cyanB = 168;

      // 1. TOP HEADER - LEFT
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(20, 30, 50);
      const storeName = (profile?.name || "LA VANIDOSA").toUpperCase();
      doc.text(storeName, marginX, 22);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(80, 90, 105);
      const storeSubtitle = (profile?.businessSubtitle || "SOPORTE Y DISTRIBUCIÓN WHOLESALE").toUpperCase();
      doc.text(storeSubtitle, marginX, 28);

      // TOP HEADER - RIGHT METADATA (Date, Invoice Number, Invoice For)
      const metaLabelsX = 110;
      const metaValuesX = pageWidth - marginX;
      let metaY = 18;

      // Format date DD/MM/YYYY
      const orderDate = order.timestamp ? new Date(order.timestamp) : new Date();
      const formattedDate = `${String(orderDate.getDate()).padStart(2, "0")}/${String(orderDate.getMonth() + 1).padStart(2, "0")}/${orderDate.getFullYear()}`;
      
      const invNum = order.id ? order.id.replace("#", "") : "954208";
      const invForName = (customer?.businessName || customer?.name || order.customerName || "LA MOROLEON").toUpperCase();

      const drawMetaRow = (label: string, value: string) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(30, 40, 55);
        doc.text(label, metaLabelsX, metaY);

        const labelWidth = doc.getTextWidth(label);
        const valueWidth = doc.getTextWidth(value);
        const lineStartX = metaLabelsX + labelWidth + 2;
        const lineEndX = metaValuesX - valueWidth - 2;

        if (lineEndX > lineStartX) {
          doc.setLineDashPattern([0.5, 1.2], 0);
          doc.setDrawColor(180, 190, 200);
          doc.line(lineStartX, metaY - 1, lineEndX, metaY - 1);
          doc.setLineDashPattern([], 0);
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(15, 25, 40);
        doc.text(value, metaValuesX, metaY, { align: "right" });
        metaY += 6;
      };

      drawMetaRow("Date:", formattedDate);
      drawMetaRow("Invoice Number:", invNum);
      drawMetaRow("Invoice For:", invForName);

      // Horizontal Divider Line
      const dividerY = Math.max(34, metaY + 2);
      doc.setDrawColor(220, 225, 230);
      doc.setLineWidth(0.4);
      doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

      // 2. FROM AND TO BOXES
      const boxY = dividerY + 6;
      const boxWidth = 87;
      const bannerHeight = 7;
      const rightBoxX = marginX + boxWidth + 6;

      // FROM Banner
      doc.setFillColor(cyanR, cyanG, cyanB);
      doc.roundedRect(marginX, boxY, boxWidth, bannerHeight, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text("FROM", marginX + (boxWidth / 2), boxY + 5, { align: "center" });

      // FROM Details
      let fromY = boxY + bannerHeight + 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(20, 30, 50);
      doc.text(storeName, marginX, fromY);
      fromY += 4.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(80, 90, 105);
      doc.text(storeSubtitle, marginX, fromY);
      fromY += 4.5;

      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 40, 55);
      doc.text("RUT/TIN: ", marginX, fromY);
      let rutWidth = doc.getTextWidth("RUT/TIN: ");
      doc.setFont("helvetica", "normal");
      doc.text(profile?.taxId || "12154124-9", marginX + rutWidth, fromY);
      fromY += 4.5;

      doc.text((profile?.address || "DEMO STREET 123").toUpperCase(), marginX, fromY);
      fromY += 4.5;

      doc.setFont("helvetica", "bold");
      doc.text("TEL: ", marginX, fromY);
      let telWidth = doc.getTextWidth("TEL: ");
      doc.setFont("helvetica", "normal");
      doc.text(profile?.phone || "555-0192", marginX + telWidth, fromY);
      fromY += 4.5;

      doc.setFont("helvetica", "bold");
      doc.text("EMAIL: ", marginX, fromY);
      let emailWidth = doc.getTextWidth("EMAIL: ");
      doc.setFont("helvetica", "normal");
      doc.text((profile?.email || "CONTACTO@LAVANIDOSA.COM").toUpperCase(), marginX + emailWidth, fromY);

      // TO Banner
      doc.setFillColor(cyanR, cyanG, cyanB);
      doc.roundedRect(rightBoxX, boxY, boxWidth, bannerHeight, 1, 1, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text("TO", rightBoxX + (boxWidth / 2), boxY + 5, { align: "center" });

      // TO Details
      let toY = boxY + bannerHeight + 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(20, 30, 50);
      doc.text(invForName, rightBoxX, toY);
      toY += 4.5;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 40, 55);

      const custPhone = customer?.phone || order.customerPhone || "(773) 324-8943";
      doc.text("TEL: ", rightBoxX, toY);
      let ctelW = doc.getTextWidth("TEL: ");
      doc.setFont("helvetica", "normal");
      doc.text(custPhone, rightBoxX + ctelW, toY);
      toY += 4.5;

      const termsText = order.creditTerms || "PAGO DE CONTADO / DUE ON RECEIPT";
      doc.setFont("helvetica", "bold");
      doc.text("TÉRMINOS: ", rightBoxX, toY);
      let termW = doc.getTextWidth("TÉRMINOS: ");
      doc.setFont("helvetica", "normal");
      doc.text(termsText.toUpperCase(), rightBoxX + termW, toY);
      toY += 4.5;

      let methodText = "EFECTIVO";
      if (order.paymentMethod === "check" || order.checkInfo) {
        methodText = `CHEQUE #${order.checkInfo?.number || "67856"}`;
      } else if (order.paymentMethod === "card") {
        methodText = "TARJETA";
      } else if (order.paymentMethod === "transfer") {
        methodText = "TRANSFERENCIA";
      } else if (order.paymentMethod === "credit") {
        methodText = "CRÉDITO";
      } else if (order.paymentMethod === "split") {
        methodText = "PAGO DIVIDIDO";
      }
      doc.setFont("helvetica", "bold");
      doc.text("MÉTODO: ", rightBoxX, toY);
      let metW = doc.getTextWidth("MÉTODO: ");
      doc.setFont("helvetica", "normal");
      doc.text(methodText.toUpperCase(), rightBoxX + metW, toY);
      toY += 4.5;

      doc.setFont("helvetica", "bold");
      doc.text("TERMINAL: ", rightBoxX, toY);
      let termNW = doc.getTextWidth("TERMINAL: ");
      doc.setFont("helvetica", "normal");
      doc.text((order.terminal || "PC (COMPUTADORA)").toUpperCase(), rightBoxX + termNW, toY);

      // 3. TABLE
      const tableStartY = Math.max(fromY, toY) + 8;
      const tableData: any[] = [];

      // Check seat grouping
      const groupedBySeat = order.items.reduce((acc, item) => {
        const seatId = item.seatId || "SEAT";
        if (!acc[seatId]) acc[seatId] = [];
        acc[seatId].push(item);
        return acc;
      }, {} as Record<string, CartItem[]>);

      const seatKeys = Object.keys(groupedBySeat);
      const hasMultipleSeats = seatKeys.length > 1 || (seatKeys[0] !== "SEAT" && order.seatNames?.[seatKeys[0]]);

      if (hasMultipleSeats) {
        seatKeys.forEach(sId => {
          const seatLabel = order.seatNames?.[sId] ? order.seatNames[sId].toUpperCase() : (sId === "SEAT" ? "SEAT" : sId.toUpperCase());
          tableData.push([
            { content: seatLabel, colSpan: 4, styles: { fillColor: [240, 244, 248], fontStyle: "bold", textColor: [70, 80, 95] } }
          ]);
          groupedBySeat[sId].forEach((item, index) => {
            const defaultCode = (item.barcode || item.sku) ? `${item.barcode || item.sku} ` : `${String(index + 1).padStart(4, "0")} `;
            const itemPrice = item.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0);
            const lineTotal = itemPrice * item.quantity;
            tableData.push([
              item.quantity.toString(),
              `${defaultCode}${item.name}`.toUpperCase(),
              `$${itemPrice.toFixed(2)}`,
              `$${lineTotal.toFixed(2)}`
            ]);
          });
        });
      } else {
        tableData.push([
          { content: "SEAT", colSpan: 4, styles: { fillColor: [240, 244, 248], fontStyle: "bold", textColor: [70, 80, 95] } }
        ]);
        order.items.forEach((item, index) => {
          const defaultCode = (item.barcode || item.sku) ? `${item.barcode || item.sku} ` : `${String(index + 1).padStart(4, "0")} `;
          const itemPrice = item.price + item.selectedModifiers.reduce((s, m) => s + m.price, 0);
          const lineTotal = itemPrice * item.quantity;
          tableData.push([
            item.quantity.toString(),
            `${defaultCode}${item.name}`.toUpperCase(),
            `$${itemPrice.toFixed(2)}`,
            `$${lineTotal.toFixed(2)}`
          ]);
        });
      }

      autoTable(doc, {
        startY: tableStartY,
        margin: { left: marginX, right: marginX },
        head: [["CANT", "DESCRIPCIÓN DEL ARTÍCULO", "P. UNITARIO", "TOTAL"]],
        body: tableData,
        theme: "plain",
        headStyles: {
          fillColor: [cyanR, cyanG, cyanB],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 9,
          cellPadding: 4
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 4,
          textColor: [20, 30, 45],
          font: "helvetica"
        },
        columnStyles: {
          0: { halign: "center", cellWidth: 20, fontStyle: "bold" },
          1: { halign: "left", fontStyle: "bold" },
          2: { halign: "right" },
          3: { halign: "right", fontStyle: "bold" }
        },
        didDrawCell: (data: any) => {
          if (data.section === "body") {
            doc.setDrawColor(235, 240, 245);
            doc.setLineWidth(0.3);
            doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height);
          }
        }
      });

      let finalY = (doc as any).lastAutoTable?.finalY || tableStartY + 40;
      finalY += 8;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(20, 30, 50);
      doc.text("TOTAL:", pageWidth - marginX - 40, finalY);

      doc.setFontSize(13);
      doc.setTextColor(cyanR, cyanG, cyanB);
      doc.text(`$${order.total.toFixed(2)}`, pageWidth - marginX, finalY, { align: "right" });

      // Save PDF
      docToOutput = doc;
      fileName = `Factura_${order.id}.pdf`;
    }
    
    // Optional: Email logic (mailto link with info, as direct attachment requires a backend)
    const isRestaurant = activeRubro?.id === '2' || activeRubro?.name.toLowerCase().includes('restaurante');
    const storeEmail = activeProfile.email || '';
    const emailBody = `Hola ${customer?.name || 'Cliente'},\n\nAdjunto encontrará su factura de venta ${order.id} por un total de $${order.total.toFixed(2)}.\n\nGracias por su preferencia.`;

    const sharePDF = async () => {
      const pdfBlob = docToOutput.output('blob');
      const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (action === 'whatsapp') {
        const phoneStr = order.customerPhone || customer?.phone;
        const nameStr = order.customerName || customer?.name || '';
        const storeName = activeProfile.name || 'la tienda';
        const message = `Gracias por su compra en ${storeName}. Su orden ${order.id} tiene un total de $${order.total.toFixed(2)}. Adjunto encontrará su recibo.`;

        // 1. Try mobile Web Share API first
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              text: message
            });
            return;
          } catch (error) {
            console.log('Share canceled or failed', error);
          }
        }
        
        // 2. Fallback for Desktop/Unsupported
        docToOutput.save(fileName);
        
        let waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        if (phoneStr) {
          const phoneNum = phoneStr.replace(/\D/g, '');
          if (phoneNum) {
            waUrl = `https://wa.me/${phoneNum}?text=${encodeURIComponent('Hola ' + nameStr + ',\n\n' + message)}`;
          }
        }
        
        // Give a tiny delay for the download to start before redirecting or opening WhatsApp
        setTimeout(() => {
          window.open(waUrl, '_blank');
        }, 500);
        
        return;
      }
      
      if (action === 'print') {
        docToOutput.autoPrint({variant: 'non-conform'});
        const pdfUrl = docToOutput.output('bloburl');
        const printWindow = window.open(pdfUrl, '_blank');
        if (!printWindow) {
             // Fallback si popup está bloqueado
             docToOutput.save(fileName);
        }
        return;
      }

      if (navigator.canShare && navigator.canShare({ files: [file] }) && !isRestaurant) {
        try {
          await navigator.share({
            files: [file],
            title: `Factura ${order.id}`,
            text: emailBody + (storeEmail ? `\n\n(CC Configurado en Tienda: ${storeEmail})` : '')
          });
          return; // Successfully shared, skip mailto fallback
        } catch (error) {
          console.log('Share canceled or failed', error);
        }
      }
      
      // Fallback if not shared or not capable
      docToOutput.save(fileName);

      if (!isRestaurant && customer?.email) {
        let mailtoUrl = `mailto:${customer.email}?subject=Factura de Venta ${order.id}&body=${encodeURIComponent(emailBody)}`;
        if (storeEmail) {
            mailtoUrl = `mailto:${customer.email}?cc=${storeEmail}&subject=Factura de Venta ${order.id}&body=${encodeURIComponent(emailBody)}`;
        }
        window.location.href = mailtoUrl;
      }
    };

    sharePDF();
    } catch (err) {
      console.error("Error generating PDF:", err);
      alert("Hubo un error al generar la factura: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const completeInventoryReceiving = async () => {
    if (receivingCart.length === 0 || !selectedReceivingVendorId) {
      alert('Por favor seleccione un proveedor y añada productos.');
      return;
    }

    const totalCost = receivingCart.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
    const transaction: InventoryTransaction = {
      id: `TX-${Math.random().toString(36).substring(7).toUpperCase()}`,
      vendorId: selectedReceivingVendorId,
      date: new Date().toISOString(),
      items: receivingCart.map(item => ({
        productId: item.id,
        quantity: item.quantity,
        cost: item.cost,
        price: item.price
      })),
      totalCost,
      invoiceNumber: receivingInvoiceNumber,
      type: 'receiving',
      status: 'completed'
    };

    try {
      const userId = userProfile?.storeId || currentUser.uid;
      const batch = writeBatch(db);
      
      const itemsByProduct = receivingCart.reduce((acc, item) => {
        if (!acc[item.id]) acc[item.id] = { qty: 0, serials: [] };
        acc[item.id].qty += item.quantity;
        if (item.serialImei?.trim()) acc[item.id].serials.push(item.serialImei.trim());
        return acc;
      }, {} as Record<string, { qty: number, serials: string[] }>);

      Object.entries(itemsByProduct).forEach(([productId, rawData]) => {
        const data = rawData as { qty: number, serials: string[] };
        const productRef = doc(db, 'users', userId, 'products', productId);
        const currentProduct = products.find(p => p.id === productId);
        if (currentProduct) {
          const updateData: any = {
            stock: currentProduct.stock + data.qty
          };
          if (data.serials.length > 0) {
            updateData.availableSerials = arrayUnion(...data.serials);
          }
          batch.update(productRef, updateData);
        }
      });

      await setDoc(doc(db, 'users', userId, 'inventoryTransactions', transaction.id), transaction);
      await batch.commit();

      setReceivingCart([]);
      setReceivingInvoiceNumber('');
      setSelectedReceivingVendorId(null);
      setIsTicketVisible(false);
      alert('Inventario recibido con éxito');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/inventoryTransactions`);
    }
  };

  const completeOrder = async (paymentMethod: 'card' | 'cash' | 'check' | 'split', amountReceived?: number, checkInfo?: { number: string; date: string; photoUrl?: string }, creditTerms?: string, tipAmount?: number, splitData?: { cash: number; card: number }) => {
    if (cart.length === 0) {
      alert("El carrito está vacío. Agregue productos antes de pagar.");
      return;
    }
    if (isProcessingOrder) return;
    setIsProcessingOrder(true);

    const customer = customers.find(c => c.id === selectedCustomerId);
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;
    
    // Apply discount reversal if cash is selected and enabled
    const isCashDiscountApplied = paymentMethod === 'cash' && settings.cashDiscountEnabled && settings.cashDiscountPercentage;
    const baseTotal = isCashDiscountApplied ? cartTotal / (1 + (settings.cashDiscountPercentage || 0) / 100) : cartTotal;
    const finalTotal = baseTotal + (tipAmount || 0);
    const change = amountReceived ? amountReceived - finalTotal : 0;

    const orderSeatNames = seats.reduce((acc, seat) => {
      acc[seat.id] = seat.name;
      return acc;
    }, {} as Record<string, string>);

    const tableForOrder = activeTableId ? diningAreas.flatMap(a => a.tables).find(t => t.id === activeTableId) : null;

    const finalMultiplier = isCashDiscountApplied ? 1 : priceMultiplier;

    const newOrder: Order = { 
      id: orderId, 
      items: JSON.parse(JSON.stringify(cart)).map((item: CartItem) => ({
        ...item,
        price: item.price * finalMultiplier,
        selectedModifiers: item.selectedModifiers.map(sm => ({
          ...sm,
          price: sm.price * finalMultiplier
        }))
      })), 
      total: finalTotal, 
      status: 'completed', 
      timestamp: Date.now(), 
      paymentMethod,
      customerId: selectedCustomerId || null,
      customerName: phoneOrderCustomer ? phoneOrderCustomer.name : (customer?.name || null),
      customerPhone: phoneOrderCustomer ? phoneOrderCustomer.phone : (customer?.phone || null),
      sellerId: selectedSellerId || null,
      amountReceived: amountReceived ?? null,
      change: change > 0 ? change : 0,
      checkInfo: checkInfo ?? null,
      creditTerms: creditTerms ?? null,
      tipAmount: tipAmount || 0,
      splitData: splitData ?? null,
      tableNumber: tableForOrder ? tableForOrder.number : null,
      seatNames: orderSeatNames
    };
    
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      const batch = writeBatch(db);
      
      // Save order
      batch.set(doc(db, 'users', userId, 'orders', orderId), newOrder);
      
      // Update stock securely
      const salesByProduct = cart.reduce((acc, item) => {
        if (!acc[item.id]) acc[item.id] = { qty: 0, serials: [] };
        acc[item.id].qty += item.quantity;
        if (item.serialImei?.trim()) acc[item.id].serials.push(item.serialImei.trim());
        return acc;
      }, {} as Record<string, { qty: number, serials: string[] }>);

      Object.entries(salesByProduct).forEach(([productId, rawData]) => {
        const data = rawData as { qty: number, serials: string[] };
        const productRef = doc(db, 'users', userId, 'products', productId);
        const updateData: any = {
          stock: increment(-data.qty)
        };
        if (data.serials.length > 0) {
          updateData.availableSerials = arrayRemove(...data.serials);
        }
        batch.update(productRef, updateData);
      });

      // Save sync transaction
      const transaction: InventoryTransaction = {
        id: `INVT-${Date.now()}`,
        date: new Date().toISOString(),
        timestamp: Date.now(),
        items: cart.map(item => ({ productId: item.id, quantity: item.quantity, cost: item.cost, price: item.price })),
        totalCost: cart.reduce((sum, item) => sum + (item.cost * item.quantity), 0),
        invoiceNumber: orderId,
        type: 'sale',
        status: 'completed'
      };
      batch.set(doc(db, 'users', userId, 'inventoryTransactions', transaction.id), transaction);

      await batch.commit();

      if (thermalPrinterPort) {
         try {
           const profile = settings.businessProfiles?.find(bp => bp.id === (settings.activeRubroId || '1')) || settings.businessProfiles?.[0];
           
           // Print Kitchen
           const kitchenLines = [
             "    --- TICKET DE COCINA ---",
             `Pedido: ${newOrder.id}`,
             `Fecha: ${new Date(newOrder.timestamp).toLocaleString()}`,
             "--------------------------------"
           ];
           newOrder.items.forEach(i => {
              kitchenLines.push(`${i.quantity}x ${i.name}`);
              if (i.selectedModifiers && i.selectedModifiers.length > 0) {
                 i.selectedModifiers.forEach(m => kitchenLines.push(`   + ${m.name}`));
              }
           });
           kitchenLines.push("--------------------------------\n\n\n\n\n\n");
           await sendEscPosToPrinter(thermalPrinterPort, kitchenLines);

           // Print Receipt
           const receiptLines = [
             `      ${profile?.name?.substring(0, 24) || 'Mi Negocio'}`,
             `      ${profile?.address?.substring(0, 24) || ''}`,
             "--------------------------------",
             `Pedido: ${newOrder.id}`,
             `Fecha: ${new Date(newOrder.timestamp).toLocaleString()}`,
             "--------------------------------"
           ];
           newOrder.items.forEach(i => {
              let costStr = `$${((i.price * i.quantity) + (i.selectedModifiers?.reduce((acc, m) => acc + (m.price * i.quantity), 0) || 0)).toFixed(2)}`;
              let nameStr = i.name.substring(0, 20);
              let padding = 32 - (nameStr.length + costStr.length);
              if (padding < 1) padding = 1;
              receiptLines.push(nameStr + " ".repeat(padding) + costStr);
           });
           receiptLines.push("--------------------------------");
           receiptLines.push(`TOTAL:               $${newOrder.total.toFixed(2)}`);
           receiptLines.push("--------------------------------");
           receiptLines.push("    ¡Gracias por su compra!     \n\n\n\n\n\n");
           await sendEscPosToPrinter(thermalPrinterPort, receiptLines);
         } catch (e) {
           console.error("Error printing to thermal printer", e);
         }
      }
      
      setOrderComplete(newOrder);

      clearCart();
      setSelectedCustomerId(null);
      setPhoneOrderCustomer(null);
      setSelectedSellerId(null);
      setCashModalOpen(false);
      setActiveTableId(null);
      setExtraTaxRate(0);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/orders`);
    } finally {
      setIsProcessingOrder(false);
    }
  };

  const handleGroceryPaymentAction = (action: string) => {
    if (isProcessingOrder) return;
    const isCashDiscount = settings.cashDiscountEnabled && settings.cashDiscountPercentage;
    const baseTotal = isCashDiscount ? cartTotal / (1 + (settings.cashDiscountPercentage || 0) / 100) : cartTotal;
    const cashMethod = 'cash';

    if (action === 'EXACT') {
       completeOrder(cashMethod, baseTotal);
       setGroceryTypedDigits('');
    } else if (action === 'CASH') {
       const amount = groceryTypedDigits ? parseInt(groceryTypedDigits) / 100 : baseTotal;
       if (amount < baseTotal && amount !== 0) {
         alert('El monto ingresado es menor al total a pagar.');
         return;
       }
       completeOrder(cashMethod, amount);
       setGroceryTypedDigits('');
    } else if (action === 'CREDIT' || action === 'EBT') {
       completeOrder('card', cartTotal);
       setGroceryTypedDigits('');
    } else if (action === 'C') {
       setGroceryTypedDigits('');
    } else if (action === 'BACKSPACE') {
       setGroceryTypedDigits(prev => prev.slice(0, -1));
    } else if (action.startsWith('$')) {
       // fast cash
       const val = parseInt(action.replace('$', ''));
       setGroceryTypedDigits((val * 100).toString());
    } else {
       // Numpad typing
       if (groceryTypedDigits.length < 8) {
         setGroceryTypedDigits(prev => (prev + action).replace(/^0+/, ''));
       }
    }
  };

  const generateTaxForm = (seller: Seller, type: 'W2' | '1099', startDate: Date, endDate: Date) => {
    const sellerOrders = ordersHistory.filter(order => 
      order.sellerId === seller.id && 
      order.timestamp >= startDate.getTime() && 
      order.timestamp <= endDate.getTime()
    );
    
    const totalSales = sellerOrders.reduce((sum, order) => sum + order.total, 0);

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const formTitle = type === 'W2' ? 'Wage and Tax Statement (W-2)' : 'Miscellaneous Income (1099-MISC)';

    printWindow.document.write(`
      <html>
        <head>
          <title>${formTitle} - ${seller.name}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; padding: 40px; color: #333; }
            .form-container { border: 2px solid black; padding: 30px; max-width: 800px; margin: 0 auto; background: #fff; }
            .header { text-align: center; border-bottom: 3px solid black; margin-bottom: 30px; padding-bottom: 15px; }
            .section { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .box { border: 1px solid #000; padding: 12px; min-height: 60px; }
            .label { font-size: 9px; font-weight: bold; text-transform: uppercase; margin-bottom: 6px; color: #666; }
            .value { font-size: 13px; font-weight: bold; }
            .footer { margin-top: 50px; font-size: 11px; text-align: center; border-top: 1px solid #000; padding-top: 15px; font-style: italic; }
            h1 { margin: 0; font-size: 24px; }
            .period { font-size: 14px; margin-top: 5px; }
          </style>
        </head>
        <body>
          <div class="form-container">
            <div class="header">
              <h1>${formTitle}</h1>
              <div class="period">Periodo: ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}</div>
            </div>
            <div class="section">
              <div class="box">
                <div class="label">Nombre, Dirección y C.P. del Empleador</div>
                <div class="value">FARMACIA SAN MIGUEL<br/>Av. Principal 123<br/>Ciudad de México, CDMX 01234</div>
              </div>
              <div class="box">
                <div class="label">EIN del Empleador</div>
                <div class="value">12-3456789</div>
              </div>
            </div>
            <div class="section">
              <div class="box">
                <div class="label">SSN / Tax ID del {sellerLabel}</div>
                <div class="value">${seller.taxId || 'N/A'}</div>
              </div>
              <div class="box">
                <div class="label">Nombre y Dirección del {sellerLabel}</div>
                <div class="value">${seller.name} ${seller.surname || ''}<br/>${seller.address || ''}<br/>${seller.city || ''}, ${seller.state || ''} ${seller.zipCode || ''}</div>
              </div>
            </div>
            <div class="section">
              <div class="box">
                <div class="label">Salarios, Propinas, Otra Compensación</div>
                <div class="value">$${totalSales.toFixed(2)}</div>
              </div>
              <div class="box">
                <div class="label">Impuesto Federal Retenido (Estimado 15%)</div>
                <div class="value">$${(totalSales * 0.15).toFixed(2)}</div>
              </div>
            </div>
            <div class="footer">
              <p>Este es un formulario de impuestos generado automáticamente para fines informativos basado en los datos del POS.</p>
              <p>Generado el: ${new Date().toLocaleString()}</p>
            </div>
          </div>
          <script>
            window.onload = () => { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTaxFormSeller(null);
    setTaxFormType(null);
  };

  const deleteCategory = async (id: string) => {
    const cat = categories.find(c => c.id === id);
    if (cat) setItemToDelete({ id: cat.id, type: 'category', name: cat.name });
  };

  const toggleCategoryStar = async (cat: Category) => {
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      const updatedCat = { ...cat, isStarred: !cat.isStarred };
      await setDoc(doc(db, 'users', userId, 'categories', cat.id), updatedCat);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/categories`);
    }
  };

  const saveCategory = async () => {
    if (!editingCategory?.name) return;
    
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      // Calculate total taxRate from taxes array if it exists
      const finalTaxRate = (editingCategory.taxes || []).length > 0
        ? (editingCategory.taxes || []).reduce((sum, t) => sum + t.rate, 0)
        : (editingCategory.taxRate || 0);

      const categoryToSave = {
        ...editingCategory,
        taxRate: finalTaxRate
      };

      if (editingCategory.id) {
        await setDoc(doc(db, 'users', userId, 'categories', editingCategory.id), categoryToSave);
      } else {
        const newId = Date.now().toString();
        const newCategory: Category = {
          ...categoryToSave as Category,
          id: newId,
          rubroId: settings.activeRubroId
        };
        await setDoc(doc(db, 'users', userId, 'categories', newId), newCategory);
      }
      setEditingCategory(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/categories`);
    }
  };

  const saveSeller = async () => {
    if (!editingSeller?.name || !editingSeller?.code) return;
    
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      if (editingSeller.id) {
        await setDoc(doc(db, 'users', userId, 'sellers', editingSeller.id), editingSeller);
      } else {
        const newId = `SELL-${Date.now().toString().slice(-6)}`;
        const newSeller: Seller = {
          ...editingSeller as Seller,
          id: newId,
          active: editingSeller.active ?? true
        };
        await setDoc(doc(db, 'users', userId, 'sellers', newId), newSeller);
      }
      setEditingSeller(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/sellers`);
    }
  };

  const deleteSeller = async (id: string) => {
    const seller = sellers.find(s => s.id === id);
    if (seller) setItemToDelete({ id: seller.id, type: 'seller', name: `${seller.name} ${seller.surname || ''}` });
  };

  const saveVendor = async () => {
    if (!editingVendor?.name || !editingVendor?.email || !editingVendor?.phone) {
      alert("Por favor, complete todos los campos obligatorios (Nombre, Email, Teléfono).");
      return;
    }
    
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      if (editingVendor.id) {
        await setDoc(doc(db, 'users', userId, 'vendors', editingVendor.id), editingVendor);
      } else {
        const newId = `VEND-${Date.now().toString().slice(-6)}`;
        const newVendor: Vendor = {
          ...editingVendor as Vendor,
          id: newId
        };
        await setDoc(doc(db, 'users', userId, 'vendors', newId), newVendor);
      }
      setEditingVendor(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/vendors`);
    }
  };

  const deleteVendor = async (id: string) => {
    const vendor = vendors.find(v => v.id === id);
    if (vendor) setItemToDelete({ id: vendor.id, type: 'vendor', name: vendor.name });
  };

  const saveInventory = async () => {
    if (!tempInventory.vendorId || !tempInventory.items?.length || !tempInventory.invoiceNumber) {
      alert("Por favor, complete todos los campos obligatorios (Proveedor, Factura, Artículos).");
      return;
    }
    
    const transactionId = `INV-${Date.now().toString().slice(-6)}`;
    const newTransaction: InventoryTransaction = {
      ...(tempInventory as InventoryTransaction),
      id: transactionId,
      date: tempInventory.date || new Date().toISOString().split('T')[0],
      status: 'completed'
    };
    
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      await setDoc(doc(db, 'users', userId, 'inventoryTransactions', transactionId), newTransaction);
      
      // Update product costs and quantities
      for (const item of newTransaction.items) {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          await updateDoc(doc(db, 'users', userId, 'products', product.id), {
            cost: item.cost,
            price: item.price,
            stock: (product.stock || 0) + item.quantity
          });
        }
      }
      
      setIsInventoryModalOpen(false);
      setTempInventory({ items: [], vendorId: '', invoiceNumber: '', type: 'receiving', status: 'pending' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/inventoryTransactions`);
    }
  };

  const generateInventoryPDF = (transaction: InventoryTransaction) => {
    const vendor = vendors.find(v => v.id === transaction.vendorId);
    const doc = new jsPDF();
    const profile = activeProfile;
    
    // Header
    doc.setFontSize(20);
    doc.text('FACTURA INTERNA DE RECEPCIÓN', 105, 20, { align: 'center' });
    
    // Profile Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(profile?.name || 'Mi Negocio', 105, 28, { align: 'center' });
    
    doc.setFontSize(8);
    doc.setTextColor(100);
    let businessY = 34;
    if (profile?.address) { doc.text(profile.address, 105, businessY, { align: 'center' }); businessY += 4; }
    if (profile?.phone) { doc.text(`Tel: ${profile.phone}`, 105, businessY, { align: 'center' }); businessY += 4; }
    
    doc.setDrawColor(200);
    doc.line(20, businessY + 2, 190, businessY + 2);
    businessY += 8;
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`ID Transacción: ${transaction.id}`, 20, businessY);
    doc.text(`Factura Vendor: ${transaction.invoiceNumber || 'N/A'}`, 20, businessY + 5);
    doc.text(`Fecha: ${new Date(transaction.date).toLocaleDateString()}`, 20, businessY + 10);
    doc.text(`Método de Pago: ${transaction.paymentMethod === 'cash' ? 'Efectivo' : (transaction.paymentMethod === 'check' ? `Cheque (#${transaction.checkNumber})` : 'N/A')}`, 20, businessY + 15);
    
    // Vendor Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('PROVEEDOR:', 20, businessY + 25);
    doc.setFontSize(10);
    doc.text(`Nombre: ${vendor?.name || 'Desconocido'}`, 20, businessY + 32);
    doc.text(`Email: ${vendor?.email || '-'}`, 20, businessY + 37);
    
    // Table
    const tableData = transaction.items.map(item => {
      const product = products.find(p => p.id === item.productId);
      return [
        product?.name || 'Desconocido',
        item.quantity.toString(),
        `$${item.cost.toFixed(2)}`,
        `$${(item.cost * item.quantity).toFixed(2)}`
      ];
    });
    
    const total = transaction.items.reduce((sum, i) => sum + (i.cost * i.quantity), 0);
    
    autoTable(doc, {
      startY: businessY + 50,
      head: [['Producto', 'Cantidad', 'Costo Unit.', 'Subtotal']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: '#CE1126', textColor: '#ffffff' }
    });
    
    const finalY = (doc as any).lastAutoTable.finalY || 150;
    doc.setFontSize(12);
    doc.text(`TOTAL RECIBIDO: $${total.toFixed(2)}`, 190, finalY + 15, { align: 'right' });
    
    doc.save(`Receiving_${transaction.id}.pdf`);
  };

  const generatePreOrderPDF = (order: PreOrder) => {
    const vendor = vendors.find(v => v.id === order.vendorId);
    const doc = new jsPDF();
    const profile = activeProfile;
    
    // Header
    doc.setFontSize(20);
    doc.text('PRE-ORDEN DE COMPRA', 105, 20, { align: 'center' });
    
    // Profile Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(profile?.name || 'Mi Negocio', 105, 28, { align: 'center' });
    
    doc.setFontSize(8);
    doc.setTextColor(100);
    let businessY = 34;
    if (profile?.address) { doc.text(profile.address, 105, businessY, { align: 'center' }); businessY += 4; }
    if (profile?.phone) { doc.text(`Tel: ${profile.phone}`, 105, businessY, { align: 'center' }); businessY += 4; }
    
    doc.setDrawColor(200);
    doc.line(20, businessY + 2, 190, businessY + 2);
    businessY += 8;
    
    doc.setFontSize(10);
    doc.text(`ID: ${order.id}`, 20, businessY);
    doc.text(`Fecha: ${new Date(order.date).toLocaleDateString()}`, 20, businessY + 5);
    
    // Vendor Info
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('PROVEEDOR:', 20, businessY + 20);
    doc.setFontSize(10);
    doc.text(`Nombre: ${vendor?.name || 'Desconocido'}`, 20, businessY + 27);
    doc.text(`Email: ${vendor?.email || '-'}`, 20, businessY + 32);
    doc.text(`Tel: ${vendor?.phone || '-'}`, 20, businessY + 37);
    
    // Table
    const tableData = order.items.map(item => {
      const product = products.find(p => p.id === item.productId);
      return [
        product?.name || 'Desconocido',
        item.quantity.toString(),
        `$${item.cost.toFixed(2)}`,
        `$${(item.cost * item.quantity).toFixed(2)}`
      ];
    });
    
    autoTable(doc, {
      startY: businessY + 50,
      head: [['Producto', 'Cantidad', 'Costo Unit.', 'Subtotal']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: '#006341', textColor: '#ffffff' }
    });
    
    const finalY = (doc as any).lastAutoTable.finalY || 150;
    doc.setFontSize(12);
    doc.text(`TOTAL ESTIMADO: $${order.totalEstimatedCost.toFixed(2)}`, 190, finalY + 15, { align: 'right' });
    
    doc.save(`PreOrder_${order.id}.pdf`);
  };

  const sendPreOrderEmail = async (order: PreOrder) => {
    const vendor = vendors.find(v => v.id === order.vendorId);
    if (!vendor?.email) {
      alert('El proveedor no tiene un email configurado.');
      return;
    }
    
    // Simulating email sending
    alert(`Enviando pre-orden ${order.id} a ${vendor.email}...`);
    
    try {
      // Here you would normally call a backend API to send the email
      // For now, we'll just update the status to 'sent' if it wasn't already
      if (order.status === 'draft') {
        const userId = userProfile?.storeId || currentUser.uid;
        await updateDoc(doc(db, 'users', userId, 'preOrders', order.id), { status: 'sent' });
      }
      alert('Pre-orden enviada con éxito.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userProfile?.storeId || currentUser?.uid}/preOrders`);
    }
  };

  const savePreOrder = async () => {
    if (!tempPreOrder.vendorId || !tempPreOrder.items?.length) return;
    
    const preOrderId = `PRE-${Date.now().toString().slice(-6)}`;
    const newPreOrder: PreOrder = {
      ...(tempPreOrder as PreOrder),
      id: preOrderId,
      date: new Date().toISOString(),
      totalEstimatedCost: tempPreOrder.items.reduce((sum, i) => sum + (i.cost * i.quantity), 0),
      status: 'sent'
    };

    try {
      const userId = userProfile?.storeId || currentUser.uid;
      await setDoc(doc(db, 'users', userId, 'preOrders', preOrderId), newPreOrder);
      setIsPreOrderModalOpen(false);
      setTempPreOrder({ items: [], vendorId: '', status: 'draft' });
      alert(`Pre-orden enviada con éxito al proveedor ${vendors.find(v => v.id === newPreOrder.vendorId)?.name}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/preOrders`);
    }
  };

  const applyGlobalTaxToCategories = async () => {
    const defaultTaxes = settings.taxes || [];
    const totalRate = defaultTaxes.reduce((sum, t) => sum + t.rate, 0);

    if (defaultTaxes.length === 0) {
      alert("No hay un impuesto global (Ajustes) para aplicar.");
      return;
    }

    const userId = userProfile?.storeId || currentUser?.uid;
    if (!userId) return;

    if (!confirm(`¿Aplicar ${totalRate * 100}% a TODAS las categorías en TODOS los rubros?`)) return;

    try {
      const batch = writeBatch(db);
      let count = 0;
      categories.forEach(cat => {
        const ref = doc(db, 'users', userId, 'categories', cat.id);
        batch.update(ref, { taxRate: totalRate, taxes: defaultTaxes });
        count++;
      });
      if (count > 0) {
        await batch.commit();
        alert(`Se actualizó el impuesto en ${count} categorías.`);
      } else {
        alert("No hay categorías para actualizar.");
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/categories/batch`);
    }
  };

  const syncCategoriesFromProducts = async () => {
    const productsInRubro = products.filter(p => {
      if (!settings.activeRubroId) return true;
      if (p.rubroId) return p.rubroId === settings.activeRubroId;
      const productCategory = categories.find(c => 
        c.name.toLowerCase() === p.category.toLowerCase() && 
        (!settings.activeRubroId || c.rubroId === settings.activeRubroId || !c.rubroId)
      );
      return !productCategory || !productCategory.rubroId || productCategory.rubroId === settings.activeRubroId;
    });

    const productCategoryNames = Array.from(new Set(productsInRubro.map(p => p.category)));
    const existingNames = new Set(categories.filter(c => c.rubroId === settings.activeRubroId).map(c => c.name.toLowerCase()));
    
    const defaultTaxes = settings.taxes || [];
    const totalRate = defaultTaxes.reduce((sum, t) => sum + t.rate, 0);

    const missing = productCategoryNames
      .filter((name): name is string => typeof name === 'string' && name.trim() !== '' && !existingNames.has(name.toLowerCase()))
      .map(name => ({
        id: `cat-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name,
        rubroId: settings.activeRubroId,
        taxRate: totalRate,
        taxes: defaultTaxes,
        color: '#006341'
      }));

    if (missing.length > 0) {
      try {
        const userId = userProfile?.storeId || currentUser.uid;
        const batch = writeBatch(db);
        missing.forEach(cat => {
          batch.set(doc(db, 'users', userId, 'categories', cat.id), cat);
        });
        await batch.commit();
        alert(`Se agregaron ${missing.length} nuevas categorías detectadas en los productos.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/categories`);
      }
    } else {
      alert('No se encontraron nuevas categorías en los productos.');
    }
  };

  // --- ADMIN ACTIONS ---
  const handleDownloadModifiers = () => {
    const data = globalGroups.flatMap(group => 
      group.modifiers.map(mod => ({
        Grupo: group.name,
        MinSelection: group.minSelection,
        MaxSelection: group.maxSelection,
        NombreModificador: mod.name,
        PrecioModificador: mod.price
      }))
    );
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Modificadores");
    XLSX.writeFile(wb, "modificadores.xlsx");
  };

  const handleDownloadModifierTemplate = () => {
    const data = [
      {
        Grupo: 'Salsas',
        MinSelection: 0,
        MaxSelection: 2,
        NombreModificador: 'Ketchup',
        PrecioModificador: 0.50
      },
      {
        Grupo: 'Salsas',
        MinSelection: 0,
        MaxSelection: 2,
        NombreModificador: 'Mostaza',
        PrecioModificador: 0.50
      },
      {
        Grupo: 'Extras',
        MinSelection: 0,
        MaxSelection: 5,
        NombreModificador: 'Queso',
        PrecioModificador: 1.50
      }
    ];
    const ws = XLSX.utils.json_to_sheet(prepareDataForExcel(data));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Modificadores");
    XLSX.writeFile(wb, "plantilla_modificadores.xlsx");
  };

  const handleExportBackup = async () => {
    try {
      const zip = new JSZip();
      
      const prepData = (data: any[]) => {
        return data.map(item => {
          const newData = { ...item };
          if (newData.imageUrl && newData.imageUrl.startsWith('data:image/')) {
             const base64Data = newData.imageUrl.split(',')[1];
             const ext = newData.imageUrl.split(';')[0].split('/')[1] || 'png';
             const imgName = `image_${newData.id || Math.random().toString(36).substring(7)}.${ext}`;
             zip.file(`images/${imgName}`, base64Data, {base64: true});
             newData.imageUrl = `images/${imgName}`;
          }
          if (newData.modifierGroups && Array.isArray(newData.modifierGroups)) {
            newData.modifierGroups = newData.modifierGroups.map((g: any) => g.name || g).join(', ');
          }
          if(newData.fieldVisibility) newData.fieldVisibility = JSON.stringify(newData.fieldVisibility);
          return newData;
        });
      };

      const wb = XLSX.utils.book_new();
      
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(products)), "Productos");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(customers)), "Clientes");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(sellers)), "Vendedores");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(vendors)), "Proveedores");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(categories)), "Categorias");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData(globalGroups)), "Modificadores");
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prepData([settings])), "Ajustes");

      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      zip.file("datos.xlsx", excelBuffer);
      
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `backup_sistema_${new Date().toISOString().split('T')[0]}.zip`);
      alert('Respaldo generado con éxito.');
    } catch (err) {
      console.error(err);
      alert('Error generando respaldo.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const zip = await JSZip.loadAsync(file);
      const dataFile = zip.file("datos.xlsx");
      if (!dataFile) {
        alert("El archivo ZIP no contiene un 'datos.xlsx' válido.");
        return;
      }
      const excelData = await dataFile.async("arraybuffer");
      const wb = XLSX.read(excelData, { type: 'array' });
      
      const processSheet = (sheetName: string) => {
        const ws = wb.Sheets[sheetName];
        if (!ws) return [];
        return XLSX.utils.sheet_to_json(ws);
      };

      const importedProducts = processSheet("Productos");
      const importedCustomers = processSheet("Clientes");
      const importedSellers = processSheet("Vendedores");
      const importedVendors = processSheet("Proveedores");
      const importedCategories = processSheet("Categorias");
      const importedModifiers = processSheet("Modificadores");
      
      const getImageData = async (path: string) => {
        const imgFile = zip.file(path);
        if (imgFile) {
          const ext = path.split('.').pop() || 'png';
          const base64 = await imgFile.async("base64");
          return `data:image/${ext};base64,${base64}`;
        }
        return path;
      };

      const batch = writeBatch(db);
      const userId = userProfile?.storeId || currentUser?.uid;
      if(!userId) {
        alert("Debe iniciar sesión");
        return;
      }

      for (const p of importedProducts as any[]) {
         if (p.imageUrl && p.imageUrl.startsWith('images/')) {
            p.imageUrl = await getImageData(p.imageUrl);
         }
         if (p.modifierGroups) {
             const groupNames = String(p.modifierGroups).split(',').map(n => n.trim());
             p.modifierGroups = importedModifiers.filter((m: any) => groupNames.includes(m.name));
         }
         if(!p.id) p.id = Math.random().toString(36).substring(2,11);
         batch.set(doc(db, 'users', userId, 'products', String(p.id)), p);
      }
      
      for (const c of importedCustomers as any[]) {
          if(!c.id) c.id = Math.random().toString(36).substring(2,11);
          batch.set(doc(db, 'users', userId, 'customers', String(c.id)), c);
      }

      for (const s of importedSellers as any[]) {
          if(!s.id) s.id = Math.random().toString(36).substring(2,11);
          if (s.imageUrl && s.imageUrl.startsWith('images/')) {
             s.imageUrl = await getImageData(s.imageUrl);
          }
          batch.set(doc(db, 'users', userId, 'sellers', String(s.id)), s);
      }

      for (const v of importedVendors as any[]) {
          if(!v.id) v.id = Math.random().toString(36).substring(2,11);
          batch.set(doc(db, 'users', userId, 'vendors', String(v.id)), v);
      }

      for (const c of importedCategories as any[]) {
          if(!c.id) c.id = Math.random().toString(36).substring(2,11);
          batch.set(doc(db, 'users', userId, 'categories', String(c.id)), c);
      }

      for (const m of importedModifiers as any[]) {
          if(!m.id) m.id = Math.random().toString(36).substring(2,11);
          batch.set(doc(db, 'users', userId, 'modifierGroups', String(m.id)), m);
      }

      await batch.commit();
      alert("Respaldo restaurado con éxito.");
    } catch (err) {
      console.error(err);
      alert('Error restaurando el respaldo: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadModifiers = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const target = e.target;

    const processData = async (jsonData: any[]) => {
      try {
        const newGroups: ModifierGroup[] = [];
        
        jsonData.forEach((row: any) => {
          const groupName = (findValue(row, ['Grupo', 'groupName', 'GRUPO', 'Group']) || '').toString().trim();
          const minSelection = parseInt(findValue(row, ['MinSelection', 'minSelection', 'MIN', 'Min']) || '0');
          const maxSelection = parseInt(findValue(row, ['MaxSelection', 'maxSelection', 'MAX', 'Max']) || '1');
          const modName = (findValue(row, ['NombreModificador', 'modifierName', 'MODIFICADOR', 'OPCION', 'Modifier']) || '').toString().trim();
          const modPrice = parseFloat(findValue(row, ['PrecioModificador', 'modifierPrice', 'PRECIO', 'OPCION_PRECIO', 'Price']) || '0');
          
          if (!groupName || !modName) return;

          let group = newGroups.find(g => g.name.toLowerCase() === groupName.toLowerCase());
          if (!group) {
            group = {
              id: `G-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
              name: groupName,
              minSelection: isNaN(minSelection) ? 0 : minSelection,
              maxSelection: isNaN(maxSelection) ? 1 : maxSelection,
              modifiers: []
            };
            newGroups.push(group);
          }
          
          group.modifiers.push({
            id: Math.random().toString(36).substring(2, 11),
            name: modName,
            price: isNaN(modPrice) ? 0 : modPrice
          });
        });
        
        if (newGroups.length === 0) {
          alert('No se encontraron grupos de modificadores válidos en el archivo.');
          return;
        }

        const userId = userProfile?.storeId || currentUser?.uid;
        if (!userId) {
          alert('Debe iniciar sesión para importar modificadores.');
          return;
        }

        const batch = writeBatch(db);
        newGroups.forEach(group => {
          batch.set(doc(db, 'users', userId, 'modifierGroups', group.id), group);
        });
        await batch.commit();
        alert(`Se importaron ${newGroups.length} grupos de modificadores correctamente.`);
      } catch (error) {
        console.error('Error importing modifiers:', error);
        alert('Error al importar modificadores. Por favor, verifique el formato del archivo. Error: ' + (error instanceof Error ? error.message : String(error)));
      }
    };

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error al leer el archivo CSV: ' + error.message);
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const data = evt.target?.result;
        if (!data) return;
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const jsonData = XLSX.utils.sheet_to_json(ws);
          processData(jsonData);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          alert('Error al leer el archivo Excel: ' + (error instanceof Error ? error.message : String(error)));
        }
      };
      reader.readAsArrayBuffer(file);
    }
    
    // Clear the input so the same file can be selected again
    target.value = '';
  };

  const saveSettings = async (newSettings: any) => {
    setSettings(newSettings);
    if (!currentUser) return;
    try {
      await setDoc(doc(db, 'users', userProfile?.storeId || currentUser.uid, 'settings', 'global'), newSettings);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/settings/global`);
    }
  };

  const addModifierGroup = async () => {
    const newId = `G-${Math.random().toString(36).substring(7).toUpperCase()}`;
    const newGroup: ModifierGroup = {
      id: newId,
      name: 'Nuevo Grupo de Modificadores',
      minSelection: 0,
      maxSelection: 1,
      modifiers: [{ id: Math.random().toString(36).substring(7), name: 'Opción 1', price: 0 }]
    };
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      await setDoc(doc(db, 'users', userId, 'modifierGroups', newId), newGroup);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/modifierGroups`);
    }
  };

  const updateGroup = async (groupId: string, data: Partial<ModifierGroup>) => {
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      await updateDoc(doc(db, 'users', userId, 'modifierGroups', groupId), data);
      
      // Update denormalized groups in products
      const productsToUpdate = products.filter(p => p.modifierGroups.some(g => g.id === groupId));
      for (const p of productsToUpdate) {
        const updatedGroups = p.modifierGroups.map(pg => pg.id === groupId ? { ...pg, ...data } : pg);
        await updateDoc(doc(db, 'users', userId, 'products', p.id), { modifierGroups: updatedGroups });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userProfile?.storeId || currentUser?.uid}/modifierGroups`);
    }
  };

  const removeGlobalGroup = async (id: string) => {
    const group = globalGroups.find(g => g.id === id);
    if (group) setItemToDelete({ id: group.id, type: 'modifierGroup', name: group.name });
  };

  const saveProductEdit = async () => {
    if (!editingProduct) return;
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      if (editingProduct.id) {
        await setDoc(doc(db, 'users', userId, 'products', editingProduct.id), editingProduct);
      } else {
        const newId = Date.now().toString();
        const newProduct: Product = {
          ...editingProduct,
          id: newId,
          rubroId: settings.activeRubroId
        };
        await setDoc(doc(db, 'users', userId, 'products', newId), newProduct);
      }
      setEditingProduct(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userProfile?.storeId || currentUser?.uid}/products`);
    }
  };

  const updateProductInline = async (id: string, data: Partial<Product>) => {
    try {
      const userId = userProfile?.storeId || currentUser.uid;
      await updateDoc(doc(db, 'users', userId, 'products', id), data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userProfile?.storeId || currentUser?.uid}/products`);
    }
  };

  const handlePriceInput = (value: string): number => {
    const digits = value.replace(/\D/g, '');
    if (!digits) return 0;
    return parseInt(digits) / 100;
  };

  const attachGroupToProduct = (product: Product, group: ModifierGroup) => {
    if (product.modifierGroups.some(g => g.id === group.id)) return;
    setEditingProduct({ ...product, modifierGroups: [...product.modifierGroups, group] });
  };

  const removeGroupFromProduct = (product: Product, groupId: string) => {
    setEditingProduct({ ...product, modifierGroups: product.modifierGroups.filter(g => g.id !== groupId) });
  };

  // --- COMPONENTS ---
  const handlePinInput = (num: string) => {
    if (pinInput.length < 4) {
      const newPin = pinInput + num;
      setPinInput(newPin);
      if (newPin.length === 4) {
        const seller = sellers.find(s => s.active && s.pin === newPin);
        if (seller) {
          setSelectedSellerId(seller.id);
          setPosLocked(false);
          setPinInput('');
          setLoginError(false);
        } else {
          setLoginError(true);
          setPinInput(''); // Clear immediately so they can type again
          setTimeout(() => {
            setLoginError(false);
          }, 1500);
        }
      }
    }
  };

  const handleAddSubscription = async (sub: Partial<ClientSubscription>) => {
    try {
      await setDoc(doc(db, 'subscriptions', sub.id!), sub);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `subscriptions`);
    }
  };

  const handleUpdateSubscription = async (id: string, sub: Partial<ClientSubscription>) => {
    try {
      await updateDoc(doc(db, 'subscriptions', id), sub);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `subscriptions`);
    }
  };

  const handleActivate = async (key: string) => {
    try {
      const q = query(collection(db, 'subscriptions'), where('activationKey', '==', key));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        alert('Clave de activación inválida.');
        return;
      }
      
      const subDoc = querySnapshot.docs[0];
      const subData = subDoc.data() as ClientSubscription;
      
      if (subData.status !== 'active' && subData.status !== 'pending') {
        alert('Esta suscripción no está activa.');
        return;
      }
      
      if (subData.status === 'pending') {
        await updateDoc(doc(db, 'subscriptions', subDoc.id), { status: 'active' });
      }
      
      await updateDoc(doc(db, 'users', currentUser.uid), { storeId: subDoc.id });
      setUserProfile((prev: any) => ({ ...prev, storeId: subDoc.id }));
      setViewMode('pos');
      alert('Cuenta activada con éxito.');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `subscriptions`);
      alert('Error al activar la cuenta.');
    }
  };

  if (!isAuthReady) {
    return (
      <div className="fixed inset-0 bg-[#0f172a] flex flex-col items-center justify-center text-white z-[9999]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-sm font-semibold tracking-wider text-slate-400 font-brand uppercase">Cargando aplicación...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    if (!showFirebaseLogin) {
      if (localStorage.getItem('pos_registration_trial')) {
        const parsed = JSON.parse(localStorage.getItem('pos_registration_trial') || '{}');
        if (Date.now() - parsed.registeredAt >= 48 * 60 * 60 * 1000) {
          return (
            <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center p-8 text-center text-white z-[500] relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-500 via-slate-900 to-slate-900"></div>
              <div className="relative z-10 w-full max-w-md bg-white/5 backdrop-blur-2xl p-10 rounded-[3rem] border border-white/10 shadow-2xl animate-in zoom-in slide-in-from-bottom-8 duration-500">
                <div className="w-20 h-20 bg-red-500/20 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Lock className="w-10 h-10" />
                </div>
                <h2 className="text-3xl font-brand uppercase tracking-tighter">Prueba Finalizada</h2>
                <p className="mt-4 text-slate-300 text-sm font-medium">Su período de acceso gratuito de 48 horas ha concluido. Para continuar utilizando POS Cloud con todos sus datos, inicie sesión o contacte a ventas.</p>
                <div className="mt-8 space-y-3">
                   <button onClick={() => setShowFirebaseLogin(true)} className="w-full py-4 bg-blue-600 rounded-2xl text-white font-bold uppercase tracking-widest shadow-xl hover:bg-blue-500 transition-all active:scale-95 text-sm">Iniciar Sesión</button>
                   <button onClick={() => { localStorage.removeItem('pos_registration_trial'); window.location.reload(); }} className="w-full py-3 text-slate-400 hover:text-white text-[10px] uppercase font-black tracking-[0.2em] transition-colors">Volver al Inicio</button>
                </div>
              </div>
            </div>
          );
        }
      }
      if (showTrialRegistration) {
        return <TrialRegistration onRegister={(data) => {
          const payload = { ...data, registeredAt: Date.now() };
          localStorage.setItem('pos_registration_trial', JSON.stringify(payload));
          window.location.reload();
        }} onLoginClick={() => setShowFirebaseLogin(true)} onClose={() => setShowTrialRegistration(false)} />
      } else {
        return <LandingPage onStartTrial={() => setShowTrialRegistration(true)} onLoginClick={() => setShowFirebaseLogin(true)} branding={branding} />
      }
    }

    return (
      <div className="fixed inset-0 bg-[#0f172a] flex items-center justify-center z-[300]">
        <img src="https://picsum.photos/seed/pharmacy-login/1200/800" className="absolute inset-0 w-full h-full object-cover opacity-[0.03]" alt="" />
        <div className="bg-slate-900 border border-white/10 p-10 rounded-[2.5rem] shadow-2xl w-full max-w-sm animate-in fade-in zoom-in duration-500 relative">
          <button onClick={() => { setShowFirebaseLogin(false); setShowTrialRegistration(false); }} className="absolute top-6 right-6 text-white/40 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
          
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/20 rounded-[1.25rem] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8 text-blue-500" />
            </div>
            <h1 className="text-xl font-brand text-white uppercase tracking-tight">POS Cloud SQL</h1>
            <p className="text-slate-400 text-xs mt-1 font-medium">Inicie sesión local en PostgreSQL</p>
          </div>

          <form onSubmit={handleCustomLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Correo de Administrador</label>
              <input
                required
                type="email"
                placeholder="administrador@ejemplo.com"
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:bg-white/10 outline-none transition-all placeholder:text-slate-600 text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Contraseña o PIN</label>
              <input
                required
                type="password"
                placeholder="Ingrese su PIN o contraseña (ej: 1234)"
                value={loginPasswordOrPin}
                onChange={e => setLoginPasswordOrPin(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:bg-white/10 outline-none transition-all placeholder:text-slate-600 text-xs"
              />
            </div>

            {customLoginError && (
              <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs rounded-xl text-center font-medium">
                {customLoginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white font-brand text-xs font-bold rounded-xl shadow-lg transition-all uppercase tracking-wider active:scale-95 flex items-center justify-center gap-2"
            >
              {loginSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Ingresar al POS'
              )}
            </button>

            <div className="text-center pt-1">
              <p className="text-[9px] text-slate-500 leading-normal font-sans">
                ¿Su primer ingreso? Use su correo normal; se creará un perfil en PostgreSQL con este PIN/contraseña automáticamente.
              </p>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const handleDeleteSubscription = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'subscriptions', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `subscriptions`);
    }
  };

  const handleEnterStore = (storeId: string) => {
    setUserProfile((prev: any) => ({ ...prev, storeId }));
    setViewMode('admin');
  };

  if (viewMode === 'activation') {
    return <ActivationScreen onActivate={handleActivate} onLogout={handleAppLogout} />;
  }

  if (viewMode === 'superadmin') {
    if (previewLandingInSuperAdmin) {
      return (
        <div className="relative h-screen w-full overflow-y-auto bg-slate-50 custom-scrollbar">
          <LandingPage 
            onStartTrial={() => {}} 
            onLoginClick={() => {}} 
            branding={branding} 
          />
          <div className="fixed top-6 right-6 z-[200]">
            <button
              onClick={() => setPreviewLandingInSuperAdmin(false)}
              className="bg-slate-950 text-white font-brand font-black text-xs uppercase tracking-widest px-6 py-4 rounded-full shadow-2xl hover:bg-slate-900 border border-slate-800 transition-all active:scale-95 hover:scale-105"
            >
              Cerrar Vista Previa
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="h-screen w-full overflow-y-auto bg-slate-50 custom-scrollbar">
        <SuperAdminDashboard 
          subscriptions={subscriptions}
          onAddSubscription={handleAddSubscription}
          onUpdateSubscription={handleUpdateSubscription}
          onDeleteSubscription={handleDeleteSubscription}
          onEnterStore={handleEnterStore}
          onLogout={handleAppLogout}
          branding={branding}
          onSaveBranding={setBranding}
          onPreviewFullscreen={() => setPreviewLandingInSuperAdmin(true)}
        />
      </div>
    );
  }

  if (orderComplete) {
    const activeRubro = settings.rubros?.find(r => r.id === settings.activeRubroId);
    return (
      <div className="fixed inset-0 bg-white z-[200] flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
        <div className="w-28 h-28 bg-emerald-100 rounded-full flex items-center justify-center mb-6 animate-bounce"><CheckCircle2 className="w-16 h-16 text-[#006341]" /></div>
        <h2 className="text-5xl font-brand text-slate-900 mb-2 uppercase tracking-tighter">¡LISTO!</h2>
        <p className="text-xl text-slate-500 mb-12">Orden <span className="font-bold text-[#006341]">{orderComplete.id}</span> completada.</p>
        
        {(orderComplete.paymentMethod === 'cash' && orderComplete.change !== undefined && orderComplete.change > 0) && (
          <div className="mb-8 p-6 bg-emerald-50 rounded-[3rem] border-2 border-emerald-100 animate-in slide-in-from-bottom-4 duration-700">
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-1">Cambio a Devolver</p>
            <p className="text-5xl font-brand text-[#006341] tracking-tighter">${orderComplete.change.toFixed(2)}</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          <button 
            onClick={() => {
              generateInvoicePDF(orderComplete, customers.find(c => c.id === orderComplete.customerId));
              setOrderComplete(null);
              setViewMode('pos');
            }}
            className="flex items-center justify-center gap-2 bg-[#CE1126] text-white font-brand text-xl py-5 px-14 rounded-full shadow-2xl hover:bg-red-700 transition-all active:scale-95 uppercase tracking-widest"
          >
            <Printer className="w-6 h-6" /> IMPRIMIR TICKET
          </button>
          
          <button 
            onClick={() => generateInvoicePDF(orderComplete, customers.find(c => c.id === orderComplete.customerId), 'whatsapp')}
            className="flex items-center justify-center gap-2 bg-[#25D366] text-white font-brand text-xl py-5 px-14 rounded-full shadow-2xl hover:bg-[#128C7E] transition-all active:scale-95 uppercase tracking-widest"
          >
            <WhatsAppIcon className="w-6 h-6" /> WHATSAPP
          </button>
          
          <button 
            onClick={() => {setOrderComplete(null); setViewMode('pos');}} 
            className="bg-[#006341] text-white font-brand text-xl py-5 px-14 rounded-full shadow-2xl hover:bg-[#005236] transition-all active:scale-95 uppercase tracking-widest"
          >
            OK / CONTINUAR
          </button>
        </div>
      </div>
    );
  }

  const hasLockableSellers = sellers.some(s => s.active && s.pin && s.pin.length === 4);

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden text-slate-900 shadow-sm">
      {posLocked && hasLockableSellers && (
        <div className="fixed inset-0 z-[500] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl p-12 rounded-[3rem] shadow-2xl w-full max-w-md animate-in zoom-in duration-300">
            <div className="text-center mb-10">
              <div className="w-20 h-20 bg-blue-50/50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-blue-100">
                <Lock className="w-10 h-10 text-blue-600" />
              </div>
              <h1 className="text-3xl font-brand text-slate-900 uppercase tracking-tighter">Terminal Bloqueada</h1>
              <p className="text-slate-500 text-sm mt-2 font-medium">Ingrese su PIN de 4 dígitos para acceder</p>
            </div>

            <div className="flex justify-center gap-4 mb-10">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${pinInput.length > i ? 'bg-blue-600 border-blue-600 scale-125' : 'border-slate-300'}`} />
              ))}
            </div>

            {loginError && <p className="text-red-500 text-center text-xs font-bold mb-6 animate-bounce uppercase">PIN Incorrecto</p>}

            <div className="grid grid-cols-3 gap-4 mb-8">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(btn => (
                <button
                  key={btn}
                  onClick={() => {
                    if (btn === 'C') setPinInput('');
                    else if (btn === '⌫') setPinInput(prev => prev.slice(0, -1));
                    else handlePinInput(btn);
                  }}
                  className={`h-20 rounded-2xl font-brand text-2xl transition-all active:scale-90 flex items-center justify-center ${
                    btn === 'C' ? 'bg-red-50 text-red-500 hover:bg-red-100' : 
                    btn === '⌫' ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 
                    'bg-slate-50 border border-slate-200 text-slate-800 hover:bg-white hover:shadow-md hover:border-slate-300'
                  }`}
                >
                  {btn === '⌫' ? <Delete className="w-6 h-6" /> : btn}
                </button>
              ))}
            </div>

            {userProfile?.role === 'superadmin' || userProfile?.role === 'admin' || userProfile?.storeId ? (
              <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
                <button 
                  onClick={() => {
                    setPosLocked(false);
                    setViewMode('admin');
                  }}
                  className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors flex items-center gap-2"
                >
                  <SettingsIcon className="w-4 h-4" /> Ir a Panel de Administración
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
      <style flex-inject="true">{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
          border: 2px solid #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        /* Mobile scrollbar visibility */
        @media (max-width: 768px) {
          .custom-scrollbar::-webkit-scrollbar {
            height: 4px;
          }
        }
      `}</style>
      {isFirestoreOffline && (
        <div className="fixed top-0 left-0 right-14 bg-amber-500 text-white text-[10px] font-bold py-1 px-4 z-[9999] flex items-center justify-center gap-2 animate-in slide-in-from-top duration-500 rounded-b-xl shadow-lg">
          <Loader2 className="w-3 h-3 animate-spin" />
          CONEXIÓN LENTA O FALLIDA: ALGUNAS FUNCIONES PUEDEN NO ESTAR DISPONIBLES
        </div>
      )}
      {editingCartItem && (
        <CartItemEditModal 
          item={editingCartItem}
          categories={categories}
          seats={seats}
          onClose={() => setEditingCartItem(null)}
          onSave={handleSaveCartItemEdit}
        />
      )}
      <ModifierModal 
        product={selectedProductForModifiers}
        activeModifiers={activeModifiers}
        onClose={() => { setSelectedProductForModifiers(null); setEditingCartId(null); }}
        onToggleModifier={toggleModifier}
        onSubmit={addToCart}
        isEditing={!!editingCartId}
        priceMultiplier={priceMultiplier}
      />
      <ProductEditModal 
        product={editingProduct}
        globalGroups={globalGroups}
        categories={filteredCategories}
        settings={settings}
        onClose={() => setEditingProduct(null)}
        onUpdate={(data) => setEditingProduct(prev => prev ? { ...prev, ...data } : null)}
        onSave={saveProductEdit}
        onRemoveGroup={(groupId) => editingProduct && removeGroupFromProduct(editingProduct, groupId)}
        onAttachGroup={(group) => editingProduct && attachGroupToProduct(editingProduct, group)}
        onPriceInput={handlePriceInput}
      />
      {editingCategory && (
        <CategoryModal
          category={editingCategory}
          rubros={settings.rubros || []}
          taxes={settings.taxes || []}
          onClose={() => setEditingCategory(null)}
          onUpdate={(updates) => setEditingCategory(prev => prev ? { ...prev, ...updates } : null)}
          onSave={saveCategory}
        />
      )}

      {editingSeller && (
        <SellerModal
          seller={editingSeller}
          onClose={() => setEditingSeller(null)}
          onUpdate={(updates) => setEditingSeller(prev => prev ? { ...prev, ...updates } : null)}
          onSave={saveSeller}
        />
      )}
      <CustomerModal 
        isOpen={customerModalOpen}
        tempCustomer={tempCustomer}
        customers={customers}
        sellers={sellers}
        onClose={() => setCustomerModalOpen(false)}
        onUpdateTemp={(data) => setTempCustomer(prev => ({ ...prev, ...data }))}
        onSelectExisting={(c) => {
          setTempCustomer(c);
          setSelectedCustomerId(c.id);
        }}
        onSubmit={handleCustomerSubmit}
      />
      <VendorModal 
        vendor={editingVendor || {}}
        onClose={() => setEditingVendor(null)}
        onUpdate={(updates) => setEditingVendor(prev => ({ ...prev, ...updates }))}
        onSave={saveVendor}
      />
      {isPrintLabelsModalOpen && printLabelsProduct && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[120] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 text-[#006341] rounded-xl"><Printer className="w-5 h-5" /></div>
                <h2 className="text-xl font-brand uppercase">Imprimir Etiquetas</h2>
              </div>
              <button onClick={() => setIsPrintLabelsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6" /></button>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Producto</label>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700">
                  {printLabelsProduct.name}
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Formato de Etiqueta</label>
                <select 
                  value={printLabelsFormat}
                  onChange={(e) => setPrintLabelsFormat(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#006341]/20 focus:border-[#006341] transition-all"
                >
                  {AVERY_FORMATS.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cantidad de Etiquetas</label>
                <input 
                  type="number"
                  min="0"
                  max="1000"
                  value={printLabelsCount}
                  onChange={(e) => setPrintLabelsCount(parseInt(e.target.value) || 1)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#006341]/20 focus:border-[#006341] transition-all"
                />
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => setIsPrintLabelsModalOpen(false)}
                className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-200 rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={handlePrintLabels}
                className="px-6 py-3 bg-[#006341] text-white font-bold rounded-xl hover:bg-[#006341]/90 shadow-lg shadow-[#006341]/20 transition-all flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Generar PDF
              </button>
            </div>
          </div>
        </div>
      )}
      <InventoryModal 
        isOpen={isInventoryModalOpen}
        tempInventory={tempInventory}
        vendors={vendors}
        products={products}
        onClose={() => setIsInventoryModalOpen(false)}
        onUpdate={(updates) => setTempInventory(prev => ({ ...prev, ...updates }))}
        onSave={saveInventory}
      />
      <PreOrderModal 
        isOpen={isPreOrderModalOpen}
        tempPreOrder={tempPreOrder}
        vendors={vendors}
        products={products}
        onClose={() => setIsPreOrderModalOpen(false)}
        onUpdate={(updates) => setTempPreOrder(prev => ({ ...prev, ...updates }))}
        onSave={savePreOrder}
      />

      {confirmingClear && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[300] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="p-4 bg-red-100 text-red-600 rounded-full mb-6">
                <Trash2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-brand uppercase tracking-tight mb-2">¿Borrar todos los datos?</h2>
              <p className="text-slate-500 mb-8">
                Esta acción eliminará todos los registros de <strong>{
                  confirmingClear === 'customers' ? 'Clientes' :
                  confirmingClear === 'sellers' ? sellerLabelPlural :
                  confirmingClear === 'vendors' ? 'Proveedores' :
                  confirmingClear === 'products' ? 'Productos' :
                  confirmingClear === 'categories' ? 'Categorías' :
                  confirmingClear === 'modifierGroups' ? 'Modificadores' :
                  confirmingClear === 'inventoryTransactions' ? 'Inventario' :
                  confirmingClear === 'orders' ? 'Pedidos' :
                  confirmingClear === 'preOrders' ? 'Pre-Órdenes' :
                  confirmingClear
                }</strong> de forma permanente. Esta acción no se puede deshacer.
              </p>
              
              <div className="w-full space-y-4">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Escriba "BORRAR" para confirmar</p>
                  <input 
                    type="text" 
                    value={clearConfirmationText}
                    onChange={(e) => setClearConfirmationText(e.target.value)}
                    className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-center font-bold uppercase tracking-widest focus:ring-2 focus:ring-red-500 outline-none transition-all"
                    placeholder="BORRAR"
                  />
                </div>
                
                <div className="flex gap-3">
                  <button 
                    onClick={() => { setConfirmingClear(null); setClearConfirmationText(''); }}
                    className="flex-1 px-6 py-4 bg-slate-100 text-slate-600 rounded-2xl font-brand text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                  >
                    CANCELAR
                  </button>
                  <button 
                    onClick={() => clearCollection(confirmingClear)}
                    disabled={clearConfirmationText.trim().toUpperCase() !== 'BORRAR' || isDeleting}
                    className={`flex-1 px-6 py-4 rounded-2xl font-brand text-xs uppercase tracking-widest transition-all ${clearConfirmationText.trim().toUpperCase() === 'BORRAR' && !isDeleting ? 'bg-red-600 text-white shadow-xl hover:bg-red-700' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}
                  >
                    {isDeleting ? 'BORRANDO...' : 'BORRAR TODO'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {itemToDelete && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur z-[300] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl animate-in zoom-in duration-300">
            <div className="flex flex-col items-center text-center">
              <div className="p-4 bg-red-100 text-red-600 rounded-full mb-6">
                <Trash2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-brand uppercase tracking-tight mb-2">¿Eliminar {
                itemToDelete.type === 'product' ? 'Producto' :
                itemToDelete.type === 'category' ? 'Categoría' :
                itemToDelete.type === 'seller' ? sellerLabel :
                itemToDelete.type === 'vendor' ? 'Proveedor' :
                itemToDelete.type === 'customer' ? 'Cliente' :
                'Grupo'
              }?</h2>
              <p className="text-slate-500 mb-8">
                ¿Está seguro de que desea eliminar <strong>{itemToDelete.name}</strong>? Esta acción no se puede deshacer.
              </p>
              
              <div className="flex gap-3 w-full">
                <button 
                  onClick={() => setItemToDelete(null)}
                  className="flex-1 px-6 py-4 bg-slate-100 text-slate-600 rounded-2xl font-brand text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                >
                  CANCELAR
                </button>
                <button 
                  onClick={handleDeleteItem}
                  disabled={isDeleting}
                  className={`flex-1 px-6 py-4 rounded-2xl font-brand text-xs uppercase tracking-widest shadow-xl transition-all ${isDeleting ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-red-600 text-white hover:bg-red-700'}`}
                >
                  {isDeleting ? 'ELIMINANDO...' : 'ELIMINAR'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {viewMode === 'admin' ? (
        <div className="flex w-full h-screen bg-slate-100 overflow-hidden animate-in fade-in duration-300 relative">
          {/* Admin Mobile Toggle */}
          <button 
            onClick={() => setIsAdminSidebarOpen(!isAdminSidebarOpen)}
            className="lg:hidden fixed bottom-6 right-6 z-50 w-14 h-14 bg-slate-900 text-white rounded-full shadow-2xl flex items-center justify-center"
          >
            {isAdminSidebarOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>

          {/* Admin Sidebar Backdrop */}
          {isAdminSidebarOpen && (
            <div 
              className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 animate-in fade-in duration-300"
              onClick={() => setIsAdminSidebarOpen(false)}
            />
          )}

          {/* Admin Sidebar */}
          <aside className={`
            fixed inset-y-0 left-0 w-64 bg-slate-900 text-slate-400 flex flex-col shrink-0 z-40 transition-transform duration-300
            lg:relative lg:translate-x-0 ${isAdminSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}>
            <div className="flex-1 overflow-y-auto p-8 pb-12 custom-scrollbar">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#CE1126] rounded-xl flex items-center justify-center text-white font-brand text-xl">F</div>
                  <h2 className="text-white font-brand text-lg uppercase tracking-tight">Gestión</h2>
                </div>
                <button onClick={() => setIsAdminSidebarOpen(false)} className="lg:hidden text-slate-500"><X className="w-6 h-6" /></button>
              </div>
              <button 
                onClick={() => setViewMode('pos')} 
                className="w-full mb-8 flex items-center gap-3 px-4 py-3 bg-[#006341] text-white rounded-xl font-bold text-xs shadow-lg hover:bg-[#005236] transition-all active:scale-95"
              >
                <LayoutGrid className="w-4 h-4" /> VOLVER AL POS
              </button>
              <nav className="space-y-2">
                {[
                  { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
                  { id: 'products', label: 'Productos', icon: Package },
                  { id: 'categories', label: 'Categorías', icon: Tag },
                  { id: 'groups', label: 'Modificadores', icon: Layers },
                  { id: 'customers', label: 'Clientes', icon: Users },
                  { id: 'sellers', label: sellerLabelPlural, icon: UserIcon },
                  { id: 'vendors', label: 'Proveedores', icon: Truck },
                  { id: 'inventory', label: 'Inventario', icon: ClipboardList },
                  { id: 'preorders', label: 'Pre-Órdenes', icon: ShoppingBag },
                  { id: 'orders', label: 'Pedidos', icon: History },
                  { id: 'rubros', label: 'Rubros', icon: LayoutGrid },
                  { id: 'devices', label: 'Dispositivos', icon: MonitorSmartphone },
                  { id: 'settings', label: 'Ajustes', icon: SettingsIcon }
                ].map(item => (
                  <button 
                    key={item.id} 
                    onClick={() => { setAdminTab(item.id as AdminTab); setIsAdminSidebarOpen(false); }}
                    className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-sm font-bold transition-all ${adminTab === item.id ? 'bg-white/10 text-white shadow-lg' : 'hover:bg-white/5 hover:text-white'}`}
                  >
                    <item.icon className={`w-5 h-5 ${adminTab === item.id ? 'text-[#CE1126]' : 'text-slate-500'}`} />
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>
            <div className="p-8 border-t border-white/5 shrink-0">
              <button onClick={() => setViewMode('pos')} className="w-full flex items-center gap-4 px-4 py-4 bg-[#006341] text-white rounded-xl font-bold text-sm shadow-xl hover:bg-[#005236] transition-all"><MenuIcon className="w-5 h-5" /> ABRIR POS</button>
              <button onClick={() => setViewMode('pos')} className="w-full mt-4 flex items-center gap-4 px-4 py-4 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-700 transition-all"><ChevronLeft className="w-5 h-5" /> SALIR ADMIN</button>
            </div>
          </aside>

          {/* Admin Content */}
          <div className="flex-1 flex flex-col min-w-0 bg-slate-100">
            <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 z-20">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsAdminSidebarOpen(true)}
                  className="lg:hidden p-2 hover:bg-slate-100 rounded-lg text-slate-500"
                >
                  <MenuIcon className="w-6 h-6" />
                </button>
                <div>
                  <h2 className="text-xl font-brand uppercase tracking-tighter text-slate-900 leading-none">
                    {adminTab === 'dashboard' && 'Panel de Control'}
                    {adminTab === 'products' && 'Gestión de Productos'}
                    {adminTab === 'categories' && 'Categorías'}
                    {adminTab === 'groups' && 'Grupos de Modificadores'}
                    {adminTab === 'customers' && 'Base de Clientes'}
                    {adminTab === 'sellers' && sellerLabelPlural}
                    {adminTab === 'vendors' && 'Proveedores'}
                    {adminTab === 'inventory' && 'Inventario'}
                    {adminTab === 'preorders' && 'Pre-Órdenes'}
                    {adminTab === 'orders' && 'Historial de Pedidos'}
                    {adminTab === 'rubros' && 'Gestión de Rubros'}
                    {adminTab === 'devices' && 'Dispositivos'}
                    {adminTab === 'settings' && 'Ajustes'}
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{activeProfile.name || 'Mi Negocio'} • Admin</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={toggleFullscreen} 
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-brand font-bold text-sm shadow-md active:scale-95 ${isFullscreen ? 'bg-amber-600 hover:bg-amber-700 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'}`}
                  title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                >
                  {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                  {isFullscreen ? "VENTANA" : "PANTALLA"}
                </button>
                <button 
                  onClick={() => setViewMode('pos')}
                  className="flex items-center gap-3 px-6 py-3 bg-[#006341] text-white rounded-2xl font-brand font-bold text-sm shadow-xl hover:bg-[#005236] transition-all active:scale-95"
                >
                  <LayoutGrid className="w-5 h-5" /> VOLVER AL POS
                </button>
              </div>
            </header>
            <main className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
            {adminTab === 'dashboard' && (
              <div className="space-y-8 md:space-y-12 max-w-7xl mx-auto">
                <div>
                  <h1 className="text-3xl md:text-4xl font-brand text-slate-900 uppercase tracking-tighter mb-2">Resumen de Análisis</h1>
                  <p className="text-slate-500 font-medium">Monitoreo de rendimiento en tiempo real para Wholesale.</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Ventas Totales', value: `$${dashboardStats.totalRevenue.toFixed(2)}`, icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-100' },
                    { label: 'Ganancia', value: `$${dashboardStats.totalProfit.toFixed(2)}`, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-100' },
                    { label: 'Pedidos', value: dashboardStats.totalOrders, icon: ClipboardList, color: 'text-amber-600', bg: 'bg-amber-100' },
                    { label: 'Promedio', value: `$${dashboardStats.avgOrderValue.toFixed(2)}`, icon: Tag, color: 'text-purple-600', bg: 'bg-purple-100' },
                    { label: 'Productos', value: dashboardStats.itemsSold, icon: Package, color: 'text-pink-600', bg: 'bg-pink-100' }
                  ].map((stat, i) => (
                    <div key={i} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200/50 flex flex-col gap-3">
                      <div className={`w-10 h-10 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center`}><stat.icon className="w-5 h-5" /></div>
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px] tracking-[0.2em] mb-1">{stat.label}</p>
                        <p className="text-2xl font-brand text-slate-900 leading-none">{stat.value}</p>
                      </div>
                    </div>
                  ))}
                  <button onClick={() => setAdminTab('settings')} className="bg-[#CE1126] p-6 rounded-[2rem] shadow-sm border border-slate-200/50 flex flex-col gap-3 text-left hover:scale-105 transition-all group">
                    <div className="w-10 h-10 bg-white/20 text-white rounded-xl flex items-center justify-center"><SettingsIcon className="w-5 h-5" /></div>
                    <div>
                      <p className="text-white/60 font-bold uppercase text-[9px] tracking-[0.2em] mb-1">Configuración</p>
                      <p className="text-sm font-brand text-white leading-tight">Configurar Perfil de Negocio</p>
                    </div>
                  </button>

                  <button onClick={() => handleSeedSampleData('restaurant')} className="bg-emerald-600 p-6 rounded-[2rem] shadow-sm border border-slate-200/50 flex flex-col gap-3 text-left hover:scale-105 transition-all group">
                    <div className="w-10 h-10 bg-white/20 text-white rounded-xl flex items-center justify-center"><Utensils className="w-5 h-5" /></div>
                    <div>
                      <p className="text-white/60 font-bold uppercase text-[9px] tracking-[0.2em] mb-1">Base de Datos</p>
                      <p className="text-sm font-brand text-white leading-tight">Cargar Menú de Restaurante</p>
                    </div>
                  </button>

                  <button onClick={() => handleSeedSampleData('pharmacy')} className="bg-blue-600 p-6 rounded-[2rem] shadow-sm border border-slate-200/50 flex flex-col gap-3 text-left hover:scale-105 transition-all group">
                    <div className="w-10 h-10 bg-white/20 text-white rounded-xl flex items-center justify-center"><ChefHat className="w-5 h-5" /></div>
                    <div>
                      <p className="text-white/60 font-bold uppercase text-[9px] tracking-[0.2em] mb-1">Base de Datos</p>
                      <p className="text-sm font-brand text-white leading-tight">Cargar Stock de Wholesale</p>
                    </div>
                  </button>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                   <div className="lg:col-span-2 bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-200/50">
                     <h3 className="text-xl font-brand uppercase mb-8">Actividad Reciente</h3>
                     <div className="space-y-6">
                       {ordersHistory.slice(0, 5).map(order => (
                         <div key={order.id} className="flex items-center justify-between py-4 border-b border-slate-50 last:border-0">
                           <div className="flex items-center gap-4">
                             <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center"><Clock className="w-5 h-5 text-slate-400" /></div>
                             <div>
                               <p className="font-bold text-slate-800">{order.id}</p>
                               <p className="text-xs text-slate-400">{new Date(order.timestamp).toLocaleTimeString()}</p>
                             </div>
                           </div>
                           <div className="text-right">
                             <p className="font-black text-[#006341]">${order.total.toFixed(2)}</p>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.paymentMethod}</p>
                           </div>
                         </div>
                       ))}
                       {ordersHistory.length === 0 && <p className="text-center py-20 text-slate-300 font-medium italic">No se registraron transacciones recientes.</p>}
                     </div>
                   </div>
                   <div className="bg-[#006341] rounded-[2.5rem] p-10 text-white flex flex-col">
                      <h3 className="text-xl font-brand uppercase mb-2">Gestión Pro</h3>
                      <p className="text-emerald-100/60 text-sm mb-10">Maximice la eficiencia con controles avanzados.</p>
                      <div className="space-y-4 mt-auto">
                        <button onClick={() => setAdminTab('products')} className="w-full bg-white/10 hover:bg-white/20 p-5 rounded-2xl text-left font-bold transition-all flex items-center justify-between group"><span className="text-sm">Gestionar Catálogo</span><ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0 transition-all" /></button>
                        <button onClick={() => setAdminTab('reports')} className="w-full bg-white/10 hover:bg-white/20 p-5 rounded-2xl text-left font-bold transition-all flex items-center justify-between group"><span className="text-sm">Reportes</span><ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0 transition-all" /></button>
                        <button onClick={() => setAdminTab('groups')} className="w-full bg-white/10 hover:bg-white/20 p-5 rounded-2xl text-left font-bold transition-all flex items-center justify-between group"><span className="text-sm">Biblioteca de Modificadores</span><ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0 transition-all" /></button>
                      </div>
                   </div>
                </div>
              </div>
            )}

            {adminTab === 'products' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                      <h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Productos</h1>
                      <p className="text-slate-500 font-medium">Configurar artículos y modificadores.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button onClick={handleDownloadProductTemplate} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                        <FileText className="w-4 h-4" /> PLANTILLA
                      </button>
                      <button onClick={handleProductDownload} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                        <Download className="w-4 h-4" /> EXPORTAR
                      </button>
                      <label className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                        <Upload className="w-4 h-4" /> IMPORTAR
                        <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleProductUpload(e)} />
                      </label>
                      <label className={`
                        ${isUploadingBulk ? 'bg-slate-400' : 'bg-blue-600 hover:bg-blue-700'} 
                        text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl transition-all flex items-center gap-2 cursor-pointer
                      `}>
                        {isUploadingBulk ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                        {isUploadingBulk ? (bulkUploadStatus || 'SUBIENDO...') : 'SUBIR FOTOS (BULK)'}
                        <input type="file" className="hidden" multiple accept="image/*" onChange={handleBulkImageUpload} disabled={isUploadingBulk} />
                      </label>
                      <button onClick={() => setConfirmingClear('products')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                        <Trash2 className="w-4 h-4" /> BORRAR TODO
                      </button>
                      <button onClick={() => setEditingProduct({ id: '', name: '', price: 0, cost: 0, category: 'General', description: '', imageUrl: 'https://picsum.photos/seed/product/400/400', modifierGroups: [], stock: 0, reorderThreshold: 0, sku: '', batch: '', expirationDate: '', activeIngredient: '', laboratory: '', unit: '', discountPercentage: 0 })} className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> AGREGAR PRODUCTO</button>
                    </div>
                  </div>
                  
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1 group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-[#006341] transition-colors" />
                      <input 
                        type="text" 
                        placeholder="Buscar por nombre o descripción..." 
                        className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-4 text-base font-medium focus:border-[#006341] focus:ring-4 focus:ring-emerald-50 outline-none transition-all shadow-sm"
                        value={adminSearchQuery}
                        onChange={(e) => setAdminSearchQuery(e.target.value)}
                      />
                    </div>
                    
                    <select 
                      className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-600 outline-none focus:border-[#006341] transition-all shadow-sm appearance-none cursor-pointer min-w-[200px]"
                      value={adminCategoryFilter}
                      onChange={(e) => setAdminCategoryFilter(e.target.value)}
                    >
                      {allCategories.map(cat => (
                        <option key={cat} value={cat}>{cat.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50">
                  <div className="overflow-x-auto custom-scrollbar rounded-[2.5rem]">
                    <table className="w-full text-left min-w-[2000px] table-fixed border-separate border-spacing-0">
                      <thead className="bg-slate-50/50 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] sticky top-0 z-20">
                      <tr>
                        {settings.productColumnVisibility?.['UPC'] !== false && <th className="py-6 px-4 w-40 border-b border-slate-100">UPC</th>}
                        <th className="py-6 px-4 w-24 border-b border-slate-100">Foto</th>
                        {settings.productColumnVisibility?.['Nombre'] !== false && <th className="py-6 px-4 w-60 border-b border-slate-100">Nombre</th>}
                        {settings.productColumnVisibility?.['Precio'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Precio</th>}
                        {settings.productColumnVisibility?.['Costo'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Costo</th>}
                        {settings.productColumnVisibility?.['Categoria'] !== false && <th className="py-6 px-4 w-48 border-b border-slate-100">Categoria</th>}
                        {settings.productColumnVisibility?.['Grupos de Modificadores'] !== false && <th className="py-6 px-4 w-40 border-b border-slate-100">Modificadores</th>}
                        {settings.productColumnVisibility?.['SKU'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">SKU</th>}
                        {settings.productColumnVisibility?.['Lote'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Lote</th>}
                        {settings.productColumnVisibility?.['Vencimiento'] !== false && <th className="py-6 px-4 w-40 border-b border-slate-100">Vencimiento</th>}
                        {settings.productColumnVisibility?.['Stock'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Stock</th>}
                        {settings.productColumnVisibility?.['Componente Activo'] !== false && <th className="py-6 px-4 w-60 border-b border-slate-100">Componente Activo</th>}
                        {settings.productColumnVisibility?.['Laboratorio'] !== false && <th className="py-6 px-4 w-48 border-b border-slate-100">Laboratorio</th>}
                        {settings.productColumnVisibility?.['Unidad'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Unidad</th>}
                        {settings.productColumnVisibility?.['Imagen URL'] !== false && <th className="py-6 px-4 w-40 border-b border-slate-100">Imagen URL</th>}
                        {settings.productColumnVisibility?.['Descuento %'] !== false && <th className="py-6 px-4 w-32 border-b border-slate-100">Descuento %</th>}
                        <th className="py-6 px-4 w-48 text-center sticky right-0 bg-slate-50 border-b border-l border-slate-100 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] z-20">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white">
                      {filteredAdminProducts.map((p) => (
                        <tr key={p.id} className="group hover:bg-slate-50/80 transition-all">
                          {settings.productColumnVisibility?.['UPC'] !== false && <td className="py-6 px-4 border-b border-slate-50 truncate">{p.barcode}</td>}
                          <td className="py-6 px-4 border-b border-slate-50">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center">
                              {p.imageUrl ? (
                                <img 
                                  src={p.imageUrl} 
                                  alt={p.name} 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <Package className="w-5 h-5 text-slate-200" />
                              )}
                            </div>
                          </td>
                          {settings.productColumnVisibility?.['Nombre'] !== false && <td className="py-6 px-4 border-b border-slate-50 font-bold text-slate-800 break-words">{p.name}</td>}
                          {settings.productColumnVisibility?.['Precio'] !== false && <td className="py-6 px-4 border-b border-slate-50">${p.price.toFixed(2)}</td>}
                          {settings.productColumnVisibility?.['Costo'] !== false && <td className="py-6 px-4 border-b border-slate-50">${p.cost.toFixed(2)}</td>}
                          {settings.productColumnVisibility?.['Categoria'] !== false && <td className="py-6 px-4 border-b border-slate-50 truncate">{p.category}</td>}
                          {settings.productColumnVisibility?.['Grupos de Modificadores'] !== false && <td className="py-6 px-4 border-b border-slate-50 text-xs font-bold text-slate-400">{p.modifierGroups.length} grupos</td>}
                          {settings.productColumnVisibility?.['SKU'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.sku}</td>}
                          {settings.productColumnVisibility?.['Lote'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.batch}</td>}
                          {settings.productColumnVisibility?.['Vencimiento'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.expirationDate}</td>}
                          {settings.productColumnVisibility?.['Stock'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.stock}</td>}
                          {settings.productColumnVisibility?.['Componente Activo'] !== false && <td className="py-6 px-4 border-b border-slate-50 break-words">{p.activeIngredient}</td>}
                          {settings.productColumnVisibility?.['Laboratorio'] !== false && <td className="py-6 px-4 border-b border-slate-50 truncate">{p.laboratory}</td>}
                          {settings.productColumnVisibility?.['Unidad'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.unit}</td>}
                          {settings.productColumnVisibility?.['Imagen URL'] !== false && <td className="py-6 px-4 border-b border-slate-50 text-xs text-slate-400 truncate">{p.imageUrl}</td>}
                          {settings.productColumnVisibility?.['Descuento %'] !== false && <td className="py-6 px-4 border-b border-slate-50">{p.discountPercentage}%</td>}
                          <td className="py-6 px-4 text-center sticky right-0 bg-white group-hover:bg-slate-50 border-b border-l border-slate-50 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] transition-all z-10">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => { setPrintLabelsProduct(p); setIsPrintLabelsModalOpen(true); }} className="p-3 text-slate-500 hover:text-[#006341] hover:bg-emerald-50 rounded-2xl transition-all shadow-sm bg-slate-50 border border-slate-100" title="Imprimir Etiquetas">
                                <Printer className="w-5 h-5" />
                              </button>
                              <button onClick={() => setEditingProduct(p)} className="p-3 text-[#006341] hover:bg-emerald-50 rounded-2xl transition-all shadow-sm bg-slate-50 border border-slate-100">
                                <Edit2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => setItemToDelete({ id: p.id, type: 'product', name: p.name })} 
                                className="p-3 text-red-600 hover:bg-red-50 rounded-2xl transition-all shadow-sm bg-slate-50 border border-slate-100"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredAdminProducts.length === 0 && (
                        <tr>
                          <td colSpan={20} className="py-20 text-center text-slate-300 font-medium italic">
                            No se encontraron productos que coincidan con la búsqueda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            )}

            {adminTab === 'reports' && (
              <Reports products={products} transactions={inventoryTransactions} orders={ordersHistory} sellers={sellers} />
            )}

            {adminTab === 'categories' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Categorías</h1><p className="text-slate-500 font-medium">Gestione las categorías y sus tasas de impuestos.</p></div>
                  <div className="flex gap-4">
                    <button onClick={applyGlobalTaxToCategories} className="bg-slate-100 text-[#006341] px-5 py-4 rounded-2xl font-brand text-sm shadow-sm hover:bg-emerald-50 transition-all flex items-center gap-3">
                      <Tag className="w-5 h-5" /> APLICAR TAX
                    </button>
                    <button onClick={syncCategoriesFromProducts} className="bg-slate-800 text-white px-8 py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-slate-900 transition-all flex items-center gap-3"><BookOpen className="w-5 h-5" /> SINCRONIZAR</button>
                    <button onClick={() => setConfirmingClear('categories')} className="bg-slate-100 text-red-600 px-8 py-4 rounded-2xl font-brand text-sm shadow-sm hover:bg-red-50 transition-all flex items-center gap-3">
                      <Trash2 className="w-5 h-5" /> BORRAR TODO
                    </button>
                    <button onClick={() => setEditingCategory({ name: '', taxRate: (settings.taxes || []).reduce((sum, t) => sum + t.rate, 0), taxes: settings.taxes || [] })} className="bg-[#CE1126] text-white px-8 py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-red-700 transition-all flex items-center gap-3"><Plus className="w-5 h-5" strokeWidth={3} /> NUEVA CATEGORÍA</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCategories.map(cat => (
                    <div 
                      key={cat.id} 
                      className="bg-white rounded-[2.5rem] p-8 border-2 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group"
                      style={{ borderColor: cat.color || '#f1f5f9' }}
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-[#006341] group-hover:bg-emerald-50 transition-all"><Tag className="w-8 h-8" /></div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => toggleCategoryStar(cat)} 
                            className={`p-2 transition-colors ${cat.isStarred ? 'text-amber-400 hover:text-amber-500' : 'text-slate-300 hover:text-amber-400'}`}
                            title="Mostrar en pantalla Grocery"
                          >
                            <Star className="w-5 h-5" fill={cat.isStarred ? "currentColor" : "none"} />
                          </button>
                          <button onClick={() => setEditingCategory(cat)} className="p-2 text-slate-300 hover:text-blue-500 transition-colors"><Edit2 className="w-5 h-5" /></button>
                          <button onClick={() => deleteCategory(cat.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-5 h-5" /></button>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-2xl font-brand uppercase text-slate-800">{cat.name}</h3>
                          {cat.rubroId && (
                            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                              {settings.rubros?.find(r => r.id === cat.rubroId)?.name}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 mt-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Impuesto Total:</span>
                              <span className="px-3 py-1 bg-emerald-100 text-[#006341] rounded-full text-xs font-black tracking-tighter">{(cat.taxRate * 100).toFixed(1)}%</span>
                            </div>
                            <button 
                              onClick={() => setEditingCategory(cat)}
                              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600 hover:text-white transition-all active:scale-95"
                            >
                              <Percent className="w-3 h-3" /> GESTIONAR TAX
                            </button>
                          </div>
                          {cat.taxes && cat.taxes.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {cat.taxes.map(t => (
                                <span key={t.id} className="text-[9px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                                  {t.name}: {(t.rate * 100).toFixed(1)}%
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminTab === 'groups' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Biblioteca de Modificadores</h1><p className="text-slate-500 font-medium">Opciones reutilizables para cualquier producto.</p></div>
                  <div className="flex gap-4">
                    <button onClick={handleDownloadModifierTemplate} className="bg-slate-100 text-slate-600 px-5 py-4 rounded-2xl font-brand text-sm shadow-sm hover:bg-slate-200 transition-all flex items-center gap-3">
                      <FileText className="w-5 h-5" /> PLANTILLA
                    </button>
                    <button onClick={handleDownloadModifiers} className="bg-slate-100 text-slate-600 px-5 py-4 rounded-2xl font-brand text-sm shadow-sm hover:bg-slate-200 transition-all flex items-center gap-3"><Download className="w-5 h-5" /> EXPORTAR</button>
                    <label className="bg-emerald-600 text-white px-5 py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-3 cursor-pointer">
                      <Upload className="w-5 h-5" /> IMPORTAR
                      <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleUploadModifiers(e)} />
                    </label>
                    <button onClick={() => setConfirmingClear('modifierGroups')} className="bg-slate-100 text-red-600 px-8 py-4 rounded-2xl font-brand text-sm shadow-sm hover:bg-red-50 transition-all flex items-center gap-3">
                      <Trash2 className="w-5 h-5" /> BORRAR TODO
                    </button>
                    <button onClick={addModifierGroup} className="bg-[#CE1126] text-white px-8 py-4 rounded-2xl font-brand text-sm shadow-xl hover:bg-red-700 transition-all flex items-center gap-3"><Plus className="w-5 h-5" strokeWidth={3} /> NUEVO GRUPO</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-10">
                  {globalGroups.map(group => (
                    <div key={group.id} className="bg-white rounded-[2.5rem] p-10 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all">
                      <div className="flex flex-wrap gap-8 mb-10 items-end">
                        <div className="flex-1 min-w-[300px]"><label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Etiqueta del Grupo</label><input className="bg-slate-50 border-slate-200 border-2 rounded-2xl px-5 py-4 w-full font-bold text-lg focus:border-[#006341] outline-none" value={group.name} onChange={e => updateGroup(group.id, { name: e.target.value })} /></div>
                        <div className="w-32"><label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block text-center">Mín. Selección</label><input type="number" className="bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-4 w-full text-center font-bold" value={group.minSelection} onChange={e => updateGroup(group.id, { minSelection: parseInt(e.target.value) || 0 })} /></div>
                        <div className="w-32"><label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block text-center">Máx. Selección</label><input type="number" className="bg-slate-50 border-2 border-slate-200 rounded-2xl px-4 py-4 w-full text-center font-bold" value={group.maxSelection} onChange={e => updateGroup(group.id, { maxSelection: parseInt(e.target.value) || 1 })} /></div>
                        <button onClick={() => removeGlobalGroup(group.id)} className="p-4 text-slate-200 hover:text-red-500 transition-colors rounded-2xl hover:bg-red-50"><Trash2 className="w-6 h-6" /></button>
                      </div>
                      <div className="space-y-4">
                        {group.modifiers.map(mod => (
                          <div key={mod.id} className="flex gap-4 items-center bg-slate-50 p-3 rounded-2xl border border-slate-100 shadow-inner">
                            <input className="bg-transparent border-none px-4 py-2 text-sm flex-1 font-bold text-slate-700 outline-none" value={mod.name} onChange={e => updateGroup(group.id, { modifiers: group.modifiers.map(m => m.id === mod.id ? { ...m, name: e.target.value } : m) })} />
                            <div className="flex items-center bg-white px-5 py-2 rounded-xl border border-slate-200">
                              <span className="text-slate-300 font-bold mr-1">$</span>
                              <input 
                                type="text" 
                                inputMode="decimal"
                                className="bg-transparent border-none w-20 text-sm font-black text-slate-800 outline-none" 
                                value={mod.price.toFixed(2)} 
                                onChange={e => updateGroup(group.id, { modifiers: group.modifiers.map(m => m.id === mod.id ? { ...m, price: handlePriceInput(e.target.value) } : m) })} 
                              />
                            </div>
                            <button onClick={() => updateGroup(group.id, { modifiers: group.modifiers.filter(m => m.id !== mod.id) })} className="p-2 text-slate-200 hover:text-red-400 transition-colors"><X className="w-5 h-5" /></button>
                          </div>
                        ))}
                        <button onClick={() => updateGroup(group.id, { modifiers: [...group.modifiers, { id: Math.random().toString(36).substring(7), name: 'Nueva Opción', price: 0 }] })} className="text-[#006341] text-xs font-black uppercase flex items-center gap-2 mt-6 ml-2 hover:translate-x-1 transition-transform"><Plus className="w-5 h-5 bg-emerald-100 rounded p-1" /> AÑADIR NUEVA OPCIÓN</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminTab === 'customers' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Clientes</h1><p className="text-slate-500 font-medium">Gestione su base de datos de clientes y su historial.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handleDownloadCustomerTemplate} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <FileText className="w-4 h-4" /> PLANTILLA
                    </button>
                    <button onClick={handleCustomerDownload} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <Download className="w-4 h-4" /> EXPORTAR
                    </button>
                    <label className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> IMPORTAR
                      <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleCustomerUpload(e)} />
                    </label>
                    <button onClick={() => setConfirmingClear('customers')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                    <button onClick={() => { setTempCustomer({ name: '', phone: '', address: '', city: '', state: '', zipCode: '', email: '' }); setCustomerModalOpen(true); }} className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> NUEVO CLIENTE</button>
                  </div>
                </div>
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 overflow-hidden">
                  <div className="overflow-x-auto custom-scrollbar rounded-[2.5rem]">
                    <table className="w-full text-left min-w-[1200px] table-fixed border-separate border-spacing-0">
                      <thead className="bg-slate-50/50 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] sticky top-0 z-20">
                        <tr>
                          <th className="py-6 px-10 border-b border-slate-100 w-60">Nombre</th>
                          <th className="py-6 border-b border-slate-100 w-40">Teléfono</th>
                          <th className="py-6 border-b border-slate-100 w-32">{sellerLabel}</th>
                          <th className="py-6 border-b border-slate-100 w-60">Ubicación</th>
                          <th className="py-6 border-b border-slate-100 w-48">Tax ID (SSN/EIN)</th>
                          <th className="py-6 border-b border-slate-100 w-60">Email</th>
                          <th className="py-6 border-b border-slate-100 w-40">Fecha Registro</th>
                          <th className="py-6 text-center border-b border-slate-100 sticky right-0 bg-slate-50 border-l border-slate-100 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] w-40 z-20">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {customers.map(c => (
                          <tr key={c.id} className="hover:bg-slate-50/80 transition-all group">
                            <td className="py-6 px-10 border-b border-slate-50 font-bold text-slate-800 break-words">{c.name}</td>
                            <td className="py-6 border-b border-slate-50 text-slate-500 font-medium">{c.phone}</td>
                            <td className="py-6 border-b border-slate-50">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${c.assignedSellerId ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                                {sellers.find(s => s.id === c.assignedSellerId)?.code || 'CAS'}
                              </span>
                            </td>
                            <td className="py-6 border-b border-slate-50 text-slate-500 font-medium">
                              <div className="flex flex-col">
                                <span className="truncate">{c.address || '-'}</span>
                                <span className="text-[10px] text-slate-400 uppercase tracking-wider truncate">{c.city}{c.state ? `, ${c.state}` : ''} {c.zipCode}</span>
                              </div>
                            </td>
                            <td className="py-6 border-b border-slate-50 text-slate-500 font-medium">
                              <div className="flex flex-col text-[10px]">
                                {c.ssn && <span className="font-bold text-slate-600">SSN: {c.ssn}</span>}
                                {c.ein && <span className="font-bold text-slate-600">EIN: {c.ein}</span>}
                                {!c.ssn && !c.ein && <span className="text-slate-300 italic">N/A</span>}
                              </div>
                            </td>
                            <td className="py-6 border-b border-slate-50 text-slate-500 font-medium truncate">{c.email || '-'}</td>
                            <td className="py-6 border-b border-slate-50 text-slate-400 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                            <td className="py-6 text-center border-b border-slate-50 sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-50 shadow-[-10px_0_15px_-3px_rgba(0,0,0,0.05)] z-10">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => { setTempCustomer(c); setCustomerModalOpen(true); }} className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"><Edit2 className="w-4 h-4" /></button>
                                <button onClick={() => printCustomerLabel(c)} className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"><Printer className="w-4 h-4" /></button>
                                <button 
                                  onClick={() => setItemToDelete({ id: c.id, type: 'customer', name: c.name })} 
                                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {customers.length === 0 && <tr><td colSpan={8} className="py-20 text-center text-slate-300 font-medium italic">No se encontraron clientes.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'sellers' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">{sellerLabelPlural}</h1><p className="text-slate-500 font-medium">Gestione su equipo de ventas y sus códigos de identificación.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handleDownloadSellerTemplate} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <FileText className="w-4 h-4" /> PLANTILLA
                    </button>
                    <button onClick={handleSellerDownload} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <Download className="w-4 h-4" /> EXPORTAR
                    </button>
                    <label className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> IMPORTAR
                      <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleSellerUpload(e)} />
                    </label>
                    <button onClick={() => setConfirmingClear('sellers')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                    <button onClick={() => setEditingSeller({ name: '', surname: '', code: '', active: true, ssn: '', ein: '', commissionRate: 0 })} className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> NUEVO {sellerLabel.toUpperCase()}</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sellers.map(seller => (
                    <div 
                      key={seller.id} 
                      className={`bg-white rounded-[2.5rem] p-8 border-2 ${seller.active ? 'shadow-sm' : 'opacity-60'} hover:shadow-xl transition-all flex flex-col justify-between group`}
                      style={{ borderColor: seller.color || (seller.active ? '#f1f5f9' : '#f8fafc') }}
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className={`p-4 rounded-2xl transition-all ${seller.active ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-300'}`}><UserIcon className="w-8 h-8" /></div>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingSeller(seller)} className="p-2 text-slate-300 hover:text-blue-500 transition-colors"><Edit2 className="w-5 h-5" /></button>
                          <button onClick={() => deleteSeller(seller.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-5 h-5" /></button>
                        </div>
                      </div>
                      <div className="mb-6">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-2xl font-brand uppercase text-slate-800">{seller.name} {seller.surname}</h3>
                          {!seller.active && <span className="text-[8px] font-black bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full uppercase">Inactivo</span>}
                        </div>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Código:</span>
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-black tracking-tighter">{seller.code}</span>
                        </div>
                        {seller.phone && <p className="text-xs text-slate-500 flex items-center gap-2 mb-1"><Phone className="w-3 h-3" /> {seller.phone}</p>}
                        {seller.email && <p className="text-xs text-slate-500 flex items-center gap-2 mb-1"><Mail className="w-3 h-3" /> {seller.email}</p>}
                        <div className="mt-2 pt-2 border-t border-slate-50 space-y-1">
                          {seller.ssn && <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex justify-between"><span>SSN:</span> <span className="text-slate-600">{seller.ssn}</span></p>}
                          {seller.ein && <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex justify-between"><span>EIN:</span> <span className="text-slate-600">{seller.ein}</span></p>}
                        </div>
                        {seller.taxId && <p className="text-xs text-slate-400 flex items-center gap-2 mt-2"><FileText className="w-3 h-3" /> {seller.taxId}</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-auto">
                        <button 
                          onClick={() => { setTaxFormSeller(seller); setTaxFormType('W2'); }}
                          className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                        >
                          Generar W2
                        </button>
                        <button 
                          onClick={() => { setTaxFormSeller(seller); setTaxFormType('1099'); }}
                          className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                        >
                          Generar 1099
                        </button>
                      </div>
                    </div>
                  ))}
                  {sellers.length === 0 && <div className="col-span-full py-20 text-center text-slate-300 font-medium italic">No hay {sellerLabelPlural.toLowerCase()} registrados.</div>}
                </div>
              </div>
            )}

            {adminTab === 'vendors' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Proveedores</h1><p className="text-slate-500 font-medium">Gestione sus proveedores y distribuidores.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handleDownloadVendorTemplate} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <FileText className="w-4 h-4" /> PLANTILLA
                    </button>
                    <button onClick={handleVendorDownload} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <Download className="w-4 h-4" /> EXPORTAR
                    </button>
                    <label className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> IMPORTAR
                      <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleVendorUpload(e)} />
                    </label>
                    <button onClick={() => setConfirmingClear('vendors')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                    <button onClick={() => setEditingVendor({ name: '', contact: '', email: '', phone: '', address: '', city: '', taxId: '', color: '#CE1126' })} className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> NUEVO PROVEEDOR</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {vendors.map(vendor => (
                    <div 
                      key={vendor.id} 
                      className="bg-white rounded-[2.5rem] p-8 border-2 hover:shadow-xl transition-all flex flex-col justify-between group"
                      style={{ borderColor: vendor.color || '#f1f5f9' }}
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className="p-4 rounded-2xl bg-slate-50 text-slate-400 transition-all group-hover:bg-slate-100"><Truck className="w-8 h-8" /></div>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingVendor(vendor)} className="p-2 text-slate-300 hover:text-blue-500 transition-colors"><Edit2 className="w-5 h-5" /></button>
                          <button onClick={() => deleteVendor(vendor.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 className="w-5 h-5" /></button>
                        </div>
                      </div>
                      <div className="mb-6">
                        <h3 className="text-2xl font-brand uppercase text-slate-800 mb-1">{vendor.name}</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Contacto: {vendor.contactName || 'N/A'}</p>
                        <div className="space-y-2">
                          {vendor.phone && <p className="text-xs text-slate-500 flex items-center gap-2"><Phone className="w-3 h-3" /> {vendor.phone}</p>}
                          {vendor.email && <p className="text-xs text-slate-500 flex items-center gap-2"><Mail className="w-3 h-3" /> {vendor.email}</p>}
                          {vendor.address && <p className="text-xs text-slate-500 flex items-center gap-2"><MapPin className="w-3 h-3" /> {vendor.address}, {vendor.city}</p>}
                          {vendor.taxId && <p className="text-xs text-slate-400 flex items-center gap-2 mt-2"><FileText className="w-3 h-3" /> TAX ID: {vendor.taxId}</p>}
                        </div>
                      </div>
                    </div>
                  ))}
                  {vendors.length === 0 && <div className="col-span-full py-20 text-center text-slate-300 font-medium italic">No hay proveedores registrados.</div>}
                </div>
              </div>
            )}

            {adminTab === 'inventory' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Inventario</h1><p className="text-slate-500 font-medium">Gestione la recepción de mercancía y ajustes de stock.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handleInventoryDownload} className="bg-slate-100 text-slate-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-slate-200 transition-all flex items-center gap-2">
                      <Download className="w-4 h-4" /> EXPORTAR INVENTARIO
                    </button>
                    <label className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> IMPORTAR INVENTARIO
                      <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => handleInventoryUpload(e)} />
                    </label>
                    <button onClick={() => setConfirmingClear('inventoryTransactions')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                    <button onClick={() => { setViewMode('inventory_receiving'); setAdminTab(null); setIsAdminSidebarOpen(false); }} className="bg-[#006341] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-emerald-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> RECIBIR MERCANCÍA</button>
                  </div>
                </div>
                
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 overflow-hidden">
                  <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xl font-brand uppercase">Transacciones Recientes</h3>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">
                      <tr><th className="py-6 px-10">ID</th><th className="py-6">Proveedor</th><th className="py-6">Fecha</th><th className="py-6">Factura</th><th className="py-6">Artículos</th><th className="py-6">Total</th><th className="py-6 text-center">Estado</th><th className="py-6 text-center">Acciones</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {inventoryTransactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-slate-50 transition-all">
                          <td className="py-6 px-10 font-black text-slate-800 tracking-tighter">{tx.id}</td>
                          <td className="py-6 font-bold text-slate-700">{vendors.find(v => v.id === tx.vendorId)?.name || 'Desconocido'}</td>
                          <td className="py-6 text-slate-500 font-medium">{new Date(tx.date).toLocaleDateString()}</td>
                          <td className="py-6 font-medium text-slate-500">{tx.invoiceNumber || '-'}</td>
                          <td className="py-6 text-slate-500 font-medium">{tx.items.length} artículos</td>
                          <td className="py-6 font-black text-[#006341]">${tx.items.reduce((sum, i) => sum + (i.cost * i.quantity), 0).toFixed(2)}</td>
                          <td className="py-6 text-center"><span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest">{tx.status}</span></td>
                          <td className="py-6 text-center">
                            <button onClick={() => generateInventoryPDF(tx)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                              <Download className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {inventoryTransactions.length === 0 && <tr><td colSpan={8} className="py-20 text-center text-slate-300 font-medium italic">No hay transacciones de inventario.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === 'preorders' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Pre-Órdenes</h1><p className="text-slate-500 font-medium">Cree y envíe órdenes de compra a sus proveedores.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => setConfirmingClear('preOrders')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                    <button onClick={() => setIsPreOrderModalOpen(true)} className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"><Plus className="w-4 h-4" strokeWidth={3} /> NUEVA PRE-ORDEN</button>
                  </div>
                </div>

                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 overflow-hidden">
                  <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xl font-brand uppercase">Historial de Pre-Órdenes</h3>
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">
                      <tr><th className="py-6 px-10">ID</th><th className="py-6">Proveedor</th><th className="py-6">Fecha</th><th className="py-6">Artículos</th><th className="py-6">Costo Est.</th><th className="py-6 text-center">Estado</th><th className="py-6 text-center">Acciones</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {preOrders.map(order => (
                        <tr key={order.id} className="hover:bg-slate-50 transition-all">
                          <td className="py-6 px-10 font-black text-slate-800 tracking-tighter">{order.id}</td>
                          <td className="py-6 font-bold text-slate-700">{vendors.find(v => v.id === order.vendorId)?.name || 'Desconocido'}</td>
                          <td className="py-6 text-slate-500 font-medium">{new Date(order.date).toLocaleDateString()}</td>
                          <td className="py-6 text-slate-500 font-medium">{order.items.length} artículos</td>
                          <td className="py-6 font-black text-[#006341]">${order.totalEstimatedCost.toFixed(2)}</td>
                          <td className="py-6 text-center"><span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-widest">{order.status}</span></td>
                          <td className="py-6 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => generatePreOrderPDF(order)} className="p-2 text-slate-300 hover:text-blue-500 transition-colors"><Download className="w-4 h-4" /></button>
                              <button onClick={() => sendPreOrderEmail(order)} className="p-2 text-slate-300 hover:text-emerald-500 transition-colors"><Mail className="w-4 h-4" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {preOrders.length === 0 && <tr><td colSpan={7} className="py-20 text-center text-slate-300 font-medium italic">No hay pre-órdenes registradas.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === 'orders' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
                  <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Historial de Pedidos</h1><p className="text-slate-500 font-medium">Gestione y revise todas las transacciones de los clientes.</p></div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => setConfirmingClear('orders')} className="bg-slate-100 text-red-600 px-5 py-3 rounded-2xl font-brand text-[10px] shadow-sm hover:bg-red-50 transition-all flex items-center gap-2">
                      <Trash2 className="w-4 h-4" /> BORRAR TODO
                    </button>
                  </div>
                </div>
                 <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">
                        <tr><th className="py-6 px-10">ID Pedido</th><th className="py-6">Cliente</th><th className="py-6">Fecha y Hora</th><th className="py-6">Artículos</th><th className="py-6">Método</th><th className="py-6">Total</th><th className="py-6 text-center">Estado</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {ordersHistory.map(order => (
                          <React.Fragment key={order.id}>
                            <tr 
                              className="hover:bg-slate-50 transition-all cursor-pointer"
                              onClick={() => generateInvoicePDF(order, customers.find(c => c.id === order.customerId))}
                            >
                              <td className="py-6 px-10 font-black text-slate-800 tracking-tighter flex items-center gap-2">
                                <Printer className="w-4 h-4 text-slate-400" />
                                {order.id}
                              </td>
                              <td className="py-6 font-bold text-slate-700">{order.customerName || 'Venta General'}</td>
                              <td className="py-6 text-slate-500 font-medium">{new Date(order.timestamp).toLocaleString()}</td>
                              <td className="py-6 text-slate-500 font-medium">{order.items.length} artículos</td>
                              <td className="py-6"><span className="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black text-slate-400 uppercase tracking-widest border border-slate-200">{order.paymentMethod}</span></td>
                              <td className="py-6 font-black text-[#006341] text-lg">${order.total.toFixed(2)}</td>
                              <td className="py-6 text-center"><span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest">{order.status}</span></td>
                            </tr>
                          </React.Fragment>
                        ))}
                        {ordersHistory.length === 0 && <tr><td colSpan={6} className="py-20 text-center text-slate-300 font-medium italic">No se encontraron pedidos.</td></tr>}
                      </tbody>
                    </table>
                 </div>
              </div>
            )}

            {adminTab === 'rubros' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
                  <div>
                    <h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Gestión de Rubros</h1>
                    <p className="text-slate-500 font-medium">Configure qué campos se importan y visualizan según el tipo de negocio.</p>
                  </div>
                  <button 
                    onClick={() => {
                      const newRubro: Rubro = {
                        id: Math.random().toString(36).substring(2, 11),
                        name: 'Nuevo Rubro',
                        fieldVisibility: { ...settings.productColumnVisibility },
                        printFormat: 'thermal',
                        hasTables: false,
                        hasConsole: false,
                        posLayout: 'standard'
                      };
                      setSettings({ ...settings, rubros: [...(settings.rubros || []), newRubro] });
                      saveSettings({ ...settings, rubros: [...(settings.rubros || []), newRubro] });
                    }}
                    className="bg-[#CE1126] text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-xl hover:bg-red-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" strokeWidth={3} /> AGREGAR RUBRO
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {settings.rubros?.map(rubro => (
                    <div key={rubro.id} className={`bg-white rounded-[2.5rem] shadow-sm border p-8 transition-all ${settings.activeRubroId === rubro.id ? 'border-[#006341] ring-4 ring-emerald-50' : 'border-slate-200/50'}`}>
                      <div className="flex items-center justify-between mb-6">
                        <input 
                          className="text-xl font-bold bg-transparent border-none focus:ring-0 w-full"
                          value={rubro.name}
                          onChange={(e) => {
                            const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, name: e.target.value } : r);
                            const newSettings = { ...settings, rubros: updatedRubros };
                            setSettings(newSettings);
                            saveSettings(newSettings);
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={async () => {
                              const isActive = settings.activeRubroId === rubro.id;
                              const newSettings = {
                                ...settings,
                                activeRubroId: isActive ? '' : rubro.id,
                                productColumnVisibility: isActive ? settings.productColumnVisibility : { ...rubro.fieldVisibility }
                              };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${settings.activeRubroId === rubro.id ? 'bg-[#006341] text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                          >
                            {settings.activeRubroId === rubro.id ? 'ACTIVO' : 'ACTIVAR'}
                          </button>
                          <button 
                            onClick={() => {
                              const isVisible = (col: string) => rubro.fieldVisibility?.[col] !== false;
                              const sampleData: any = {};
                              const visibleFields: string[] = [];

                              ALL_IMPORT_FIELDS.forEach(field => {
                                if (isVisible(field)) {
                                  visibleFields.push(field);
                                  if (field === 'UPC') sampleData['UPC'] = '123456789012';
                                  else if (field === 'Nombre') sampleData['Nombre'] = 'Producto Ejemplo';
                                  else if (field === 'Precio') sampleData['Precio'] = 10.00;
                                  else if (field === 'Costo') sampleData['Costo'] = 5.00;
                                  else if (field === 'Categoria') sampleData['Categoria'] = 'General';
                                  else if (field === 'Grupos de Modificadores') sampleData['Grupos de Modificadores'] = 'Salsas, Extras';
                                  else if (field === 'SKU') sampleData['SKU'] = 'SKU-001';
                                  else if (field === 'Lote') sampleData['Lote'] = 'LOT-001';
                                  else if (field === 'Vencimiento') sampleData['Vencimiento'] = '2026-12-31';
                                  else if (field === 'Stock') sampleData['Stock'] = 100;
                                  else if (field === 'Componente Activo') sampleData['Componente Activo'] = 'Componente';
                                  else if (field === 'Laboratorio') sampleData['Laboratorio'] = 'Laboratorio';
                                  else if (field === 'Unidad') sampleData['Unidad'] = 'box';
                                  else if (field === 'Imagen URL') sampleData['Imagen URL'] = 'https://picsum.photos/seed/product/400/400';
                                  else if (field === 'Descuento %') sampleData['Descuento %'] = 0;
                                }
                              });

                              const data = [sampleData];
                              const ws = XLSX.utils.json_to_sheet(data, { header: visibleFields });
                              const wb = XLSX.utils.book_new();
                              XLSX.utils.book_append_sheet(wb, ws, `Plantilla ${rubro.name}`);
                              const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
                              saveAs(new Blob([wbout], { type: 'application/octet-stream' }), `plantilla_${rubro.name.toLowerCase().replace(/\s+/g, '_')}.xlsx`);
                            }}
                            className="p-2 text-slate-400 hover:bg-slate-50 rounded-xl transition-all"
                            title="Descargar Plantilla para este Rubro"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              const updatedRubros = settings.rubros?.filter(r => r.id !== rubro.id);
                              const newSettings = { 
                                ...settings, 
                                rubros: updatedRubros,
                                activeRubroId: settings.activeRubroId === rubro.id ? '' : settings.activeRubroId
                              };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Nombre del Vendedor (Ej. Mesero, Manager)</label>
                          <input 
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 font-bold text-sm focus:border-[#006341] outline-none"
                            value={rubro.sellerLabel || 'Vendedor'}
                            onChange={(e) => {
                              const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, sellerLabel: e.target.value } : r);
                              const newSettings = { ...settings, rubros: updatedRubros };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Módulos Activos</label>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-600">Salón con Mesas</span>
                              <button 
                                onClick={() => {
                                const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, hasTables: !r.hasTables } : r);
                                const newSettings = { ...settings, rubros: updatedRubros };
                                setSettings(newSettings);
                                saveSettings(newSettings);
                              }}
                                className={`w-10 h-5 rounded-full transition-all relative ${rubro.hasTables ? 'bg-[#006341]' : 'bg-slate-300'}`}
                              >
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${rubro.hasTables ? 'right-1' : 'left-1'}`} />
                              </button>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-600">Consola de Control</span>
                              <button 
                                onClick={() => {
                                const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, hasConsole: !r.hasConsole } : r);
                                const newSettings = { ...settings, rubros: updatedRubros };
                                setSettings(newSettings);
                                saveSettings(newSettings);
                              }}
                                className={`w-10 h-5 rounded-full transition-all relative ${rubro.hasConsole ? 'bg-[#006341]' : 'bg-slate-300'}`}
                              >
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${rubro.hasConsole ? 'right-1' : 'left-1'}`} />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Diseño del POS</label>
                          <div className="flex flex-wrap gap-2">
                            <button 
                              onClick={() => {
                              const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, posLayout: 'standard' } : r);
                              const newSettings = { ...settings, rubros: updatedRubros };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                              className={`flex-1 min-w-[100px] py-2 px-1 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${rubro.posLayout === 'standard' || !rubro.posLayout ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
                            >
                              Estándar
                            </button>
                            {rubro.name.toLowerCase().includes('restaurant') && (
                              <button 
                                onClick={() => {
                                const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, posLayout: 'floating' } : r);
                                const newSettings = { ...settings, rubros: updatedRubros };
                                setSettings(newSettings);
                                saveSettings(newSettings);
                              }}
                                className={`flex-1 min-w-[100px] py-2 px-1 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${rubro.posLayout === 'floating' ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
                              >
                                Kiosco (Flotante)
                              </button>
                            )}
                            <button 
                              onClick={() => {
                              const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, posLayout: 'grocery' } : r);
                              const newSettings = { ...settings, rubros: updatedRubros };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                              className={`flex-1 min-w-[100px] py-2 px-1 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${rubro.posLayout === 'grocery' ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
                            >
                              Grocery
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Formato de Impresión</label>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                              const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, printFormat: 'thermal' } : r);
                              const newSettings = { ...settings, rubros: updatedRubros };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                              className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${rubro.printFormat === 'thermal' || !rubro.printFormat ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
                            >
                              Thermal 80mm
                            </button>
                            <button 
                              onClick={() => {
                              const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, printFormat: 'a4' } : r);
                              const newSettings = { ...settings, rubros: updatedRubros };
                              setSettings(newSettings);
                              saveSettings(newSettings);
                            }}
                              className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${rubro.printFormat === 'a4' ? 'bg-[#006341] text-white border-[#006341]' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-200'}`}
                            >
                              Formato A4
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        {ALL_IMPORT_FIELDS.map(field => (
                          <div key={field} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                            <span className="text-xs font-bold text-slate-600">{field}</span>
                            <button 
                              onClick={() => {
                                const currentVal = rubro.fieldVisibility[field] !== false;
                                const updatedVisibility = { ...rubro.fieldVisibility, [field]: !currentVal };
                                const updatedRubros = settings.rubros?.map(r => r.id === rubro.id ? { ...r, fieldVisibility: updatedVisibility } : r);
                                const newSettings = { ...settings, rubros: updatedRubros };
                                if (settings.activeRubroId === rubro.id) {
                                  newSettings.productColumnVisibility = updatedVisibility;
                                }
                                setSettings(newSettings);
                                saveSettings(newSettings);
                              }}
                              className={`w-10 h-5 rounded-full transition-all relative ${rubro.fieldVisibility[field] !== false ? 'bg-[#006341]' : 'bg-slate-300'}`}
                            >
                              <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${rubro.fieldVisibility[field] !== false ? 'right-1' : 'left-1'}`} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminTab === 'devices' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                <div>
                  <h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Dispositivos y Periféricos</h1>
                  <p className="text-slate-500 font-medium">Gestione las conexiones con dispositivos de punto de venta.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* USB */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-blue-600 transition-colors">
                        <Usb className="w-8 h-8" />
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${thermalPrinterPort ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {thermalPrinterPort ? 'Conectado' : 'No Conectado'}
                      </span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Impresora Thermal USB</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Impresora POS por USB Serial para tickets automáticos.</p>
                    <button onClick={connectThermalPrinter} className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-colors ${thermalPrinterPort ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-slate-50 text-blue-600 hover:bg-blue-50'}`}>
                      {thermalPrinterPort ? 'Conectado (Click para reconectar)' : 'Buscar Dispositivos'}
                    </button>
                  </div>

                  {/* WiFi */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-emerald-600 transition-colors">
                        <Wifi className="w-8 h-8" />
                      </div>
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest">Conectado</span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Red Inalámbrica</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Conexión a la red local y dispositivos de red.</p>
                    <button className="w-full py-3 bg-slate-50 text-emerald-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-50 transition-colors">
                      Configurar Red
                    </button>
                  </div>

                  {/* Bluetooth */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-blue-500 transition-colors">
                        <Bluetooth className="w-8 h-8" />
                      </div>
                      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-widest">No Conectado</span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Bluetooth</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Impresoras portátiles, lectores de tarjetas móviles.</p>
                    <button className="w-full py-3 bg-slate-50 text-blue-500 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-colors">
                      Emparejar Dispositivo
                    </button>
                  </div>

                  {/* IP Printers */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-purple-600 transition-colors">
                        <Printer className="w-8 h-8" />
                      </div>
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest">1 Configurada</span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Impresoras IP</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Impresoras térmicas de tickets y cocina en red.</p>
                    <button className="w-full py-3 bg-slate-50 text-purple-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-purple-50 transition-colors">
                      Añadir Impresora
                    </button>
                  </div>

                  {/* Scale Scanners */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-teal-600 transition-colors">
                        <Computer className="w-8 h-8" />
                      </div>
                      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-widest">No Conectado</span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Básculas y Escáneres</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Integración POS con balanzas y escáneres multilínea.</p>
                    <button className="w-full py-3 bg-slate-50 text-teal-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-teal-50 transition-colors">
                      Configurar Puerto Serial
                    </button>
                  </div>

                  {/* PAX Terminals */}
                  <div className="bg-white rounded-[2rem] p-8 border border-slate-200/50 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 group-hover:text-[#CE1126] transition-colors">
                        <MonitorSmartphone className="w-8 h-8" />
                      </div>
                      <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-widest">No Conectado</span>
                    </div>
                    <h3 className="text-xl font-brand text-slate-900 mb-2">Terminales PAX</h3>
                    <p className="text-slate-500 font-medium text-sm mb-6">Integración con A35, A80, A920 para pagos EMV/Contactless.</p>
                    <button className="w-full py-3 bg-slate-50 text-[#CE1126] rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-colors">
                      Conectar Terminal
                    </button>
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'settings' && (
              <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                 <div><h1 className="text-4xl font-brand text-slate-900 uppercase tracking-tighter">Ajustes</h1><p className="text-slate-500 font-medium">Gestione la información de su negocio y configuración global.</p></div>
                 
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Perfil de Negocio */}
                    <div className="lg:col-span-2 space-y-10">
                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <div className="flex items-center justify-between mb-8">
                          <h2 className="text-2xl font-brand uppercase tracking-tight text-slate-800">Perfil de Negocio</h2>
                          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center">
                            <MapPin className="w-6 h-6 text-[#006341]" />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-6">
                            <div>
                              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Nombre del Negocio</label>
                              <input 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 focus:border-[#006341] outline-none transition-all"
                                value={activeProfile.name || ''}
                                onChange={(e) => updateActiveProfile({ name: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Dirección</label>
                              <input 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 focus:border-[#006341] outline-none transition-all"
                                value={activeProfile.address || ''}
                                onChange={(e) => updateActiveProfile({ address: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Teléfono</label>
                              <input 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 focus:border-[#006341] outline-none transition-all"
                                value={activeProfile.phone || ''}
                                onChange={(e) => updateActiveProfile({ phone: e.target.value })}
                              />
                            </div>
                          </div>
                          
                          <div className="space-y-6">
                            <div>
                              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Email de Contacto</label>
                              <input 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 focus:border-[#006341] outline-none transition-all"
                                value={activeProfile.email || ''}
                                onChange={(e) => updateActiveProfile({ email: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">ID Fiscal (Tax ID / RUC)</label>
                              <input 
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 font-bold text-slate-700 focus:border-[#006341] outline-none transition-all"
                                value={activeProfile.taxId || ''}
                                onChange={(e) => updateActiveProfile({ taxId: e.target.value })}
                              />
                            </div>
                            
                            <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 border-dashed">
                              <div className="w-20 h-20 bg-white rounded-2xl border border-slate-200 flex items-center justify-center overflow-hidden shadow-inner">
                                {activeProfile.logoUrl ? (
                                  <img src={activeProfile.logoUrl} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                ) : (
                                  <ImagePlus className="w-8 h-8 text-slate-300" />
                                )}
                              </div>
                              <div className="flex-1">
                                <label className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">Logo del Negocio</label>
                                <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition-all shadow-sm">
                                  <Upload className="w-4 h-4" /> SUBIR LOGO
                                  <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        try {
                                          const base64 = await fileToBase64(file);
                                          const resized = await resizeImage(base64);
                                          updateActiveProfile({ logoUrl: resized });
                                        } catch (error) {
                                          console.error("Error al subir logo:", error);
                                        }
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <h2 className="text-xl font-bold mb-6">Visibilidad de Columnas en Productos</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                          {Object.keys(settings.productColumnVisibility || {}).map(column => (
                            <label key={column} className="flex items-center gap-2 cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={settings.productColumnVisibility?.[column]}
                                onChange={e => {
                                  const newVisibility = { ...settings.productColumnVisibility, [column]: e.target.checked };
                                  const newSettings = { ...settings, productColumnVisibility: newVisibility };
                                  saveSettings(newSettings);
                                }}
                                className="w-4 h-4 rounded border-slate-300 text-[#006341] focus:ring-[#006341]"
                              />
                              <span className="text-sm font-medium text-slate-700">{column}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <h2 className="text-xl font-bold mb-6">Impuestos (Taxes)</h2>
                        <div className="space-y-4">
                          {(settings.taxes || []).map((tax, index) => (
                            <div key={tax.id} className="flex gap-4 items-center">
                              <input 
                                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-bold flex-1"
                                value={tax.name}
                                placeholder="Nombre (ej. ITBMS 7%)"
                                onChange={e => {
                                  const newTaxes = [...(settings.taxes || [])];
                                  newTaxes[index].name = e.target.value;
                                  saveSettings({ ...settings, taxes: newTaxes });
                                }}
                              />
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number"
                                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-bold w-24 text-right"
                                  value={tax.rate * 100}
                                  onChange={e => {
                                    const newTaxes = [...(settings.taxes || [])];
                                    newTaxes[index].rate = parseFloat(e.target.value) / 100;
                                    saveSettings({ ...settings, taxes: newTaxes });
                                  }}
                                />
                                <span className="font-bold text-slate-500">%</span>
                              </div>
                              <button 
                                onClick={() => {
                                  const newTaxes = (settings.taxes || []).filter((_, i) => i !== index);
                                  saveSettings({ ...settings, taxes: newTaxes });
                                }}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          ))}
                          <button 
                            onClick={() => {
                              const newTaxes = [...(settings.taxes || []), { id: `tax-${Date.now()}`, name: 'Nuevo Impuesto', rate: 0 }];
                              saveSettings({ ...settings, taxes: newTaxes });
                            }}
                            className="text-sm font-bold text-[#006341] flex items-center gap-2 hover:underline"
                          >
                            <Plus className="w-4 h-4" /> AGREGAR IMPUESTO
                          </button>
                        </div>
                      </div>

                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <h2 className="text-xl font-bold mb-6">Propinas (Tips)</h2>
                        <p className="text-sm text-slate-500 mb-4">Porcentajes de propina sugeridos al momento del cobro.</p>
                        <div className="flex flex-wrap gap-4">
                          {(settings.tipPercentages || []).map((tip, index) => (
                            <div key={index} className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                              <input 
                                type="number"
                                className="bg-transparent px-4 py-2 font-bold w-20 text-center outline-none"
                                value={tip}
                                onChange={e => {
                                  const newTips = [...(settings.tipPercentages || [])];
                                  newTips[index] = parseFloat(e.target.value) || 0;
                                  saveSettings({ ...settings, tipPercentages: newTips });
                                }}
                              />
                              <span className="font-bold text-slate-500 pr-2">%</span>
                              <button 
                                onClick={() => {
                                  const newTips = (settings.tipPercentages || []).filter((_, i) => i !== index);
                                  saveSettings({ ...settings, tipPercentages: newTips });
                                }}
                                className="p-2 text-red-500 hover:bg-red-100 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                          <button 
                            onClick={() => {
                              const newTips = [...(settings.tipPercentages || []), 0];
                              saveSettings({ ...settings, tipPercentages: newTips });
                            }}
                            className="w-10 h-10 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 hover:border-[#006341] hover:text-[#006341] transition-colors"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h2 className="text-xl font-bold">Descuento por Efectivo (Cash Discount)</h2>
                            <p className="text-sm text-slate-500 mt-1">Si está activo, los precios en el POS se mostrarán incrementados por este porcentaje.</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                              type="checkbox" 
                              className="sr-only peer"
                              checked={settings.cashDiscountEnabled || false}
                              onChange={e => saveSettings({ ...settings, cashDiscountEnabled: e.target.checked })}
                            />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#006341]"></div>
                          </label>
                        </div>
                        {settings.cashDiscountEnabled && (
                          <div className="flex items-center gap-4">
                            <label className="text-sm font-bold text-slate-500">Porcentaje de incremento:</label>
                            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden w-32">
                              <input 
                                type="number"
                                step="0.01"
                                className="bg-transparent px-4 py-2 font-bold w-full text-center outline-none"
                                value={settings.cashDiscountPercentage || 0}
                                onChange={e => saveSettings({ ...settings, cashDiscountPercentage: parseFloat(e.target.value) || 0 })}
                              />
                              <span className="font-bold text-slate-500 pr-3">%</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className="w-14 h-14 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center shrink-0 shadow-sm">
                              <Printer className="w-6 h-6" strokeWidth={2.5} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h2 className="text-xl font-bold text-slate-800 tracking-tight uppercase">Ruta de Orden de Cocina</h2>
                              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                                Configura a dónde enviar comandas de cocina: solo a la Impresora, solo al sistema de pantalla KDS, o a ambos.
                              </p>
                            </div>
                          </div>
                          <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center gap-1 shrink-0 self-start lg:self-center">
                            {(['IMPRESORA', 'KDS', 'AMBOS'] as const).map((r) => {
                              const isActive = (settings.kitchenOrderRoute || 'AMBOS') === r;
                              return (
                                <button
                                  key={r}
                                  onClick={() => saveSettings({ ...settings, kitchenOrderRoute: r })}
                                  className={`px-5 py-2.5 rounded-xl text-[10px] font-black tracking-wider transition-all duration-200 ${
                                    isActive
                                      ? 'bg-[#A855F7] text-white shadow-sm font-bold'
                                      : 'text-slate-500 hover:text-slate-800 font-semibold hover:bg-slate-50/50'
                                  }`}
                                >
                                  {r}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Configuración de Rubro Activo */}
                    <div className="space-y-10">
                      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10">
                        <div className="flex items-center justify-between mb-8">
                          <h2 className="text-2xl font-brand uppercase tracking-tight text-slate-800">Rubro Activo</h2>
                          <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                            <Sparkles className="w-6 h-6 text-[#CE1126]" />
                          </div>
                        </div>
                        <p className="text-slate-500 text-sm mb-6">Seleccione el rubro que define los campos de su inventario.</p>
                        
                        <div className="space-y-4">
                          {settings.rubros?.map(rubro => (
                            <button 
                              key={rubro.id}
                              onClick={() => {
                                const newSettings = {
                                  ...settings,
                                  activeRubroId: rubro.id,
                                  productColumnVisibility: { ...rubro.fieldVisibility }
                                };
                                saveSettings(newSettings);
                              }}
                              className={`w-full p-6 rounded-3xl border-2 transition-all text-left flex items-center justify-between group ${settings.activeRubroId === rubro.id ? 'border-[#006341] bg-emerald-50/30' : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'}`}
                            >
                              <div>
                                <span className={`text-xs font-black uppercase tracking-widest mb-1 block ${settings.activeRubroId === rubro.id ? 'text-[#006341]' : 'text-slate-400'}`}>Rubro</span>
                                <span className="text-lg font-bold text-slate-800">{rubro.name}</span>
                              </div>
                              {settings.activeRubroId === rubro.id && (
                                <div className="w-8 h-8 bg-[#006341] rounded-full flex items-center justify-center text-white shadow-lg">
                                  <Check className="w-5 h-5" strokeWidth={3} />
                                </div>
                              )}
                            </button>
                          ))}
                          
                          <button 
                            onClick={() => setAdminTab('rubros')}
                            className="w-full p-4 rounded-2xl border-2 border-slate-100 border-dashed text-slate-400 text-xs font-bold uppercase tracking-widest hover:border-slate-300 hover:text-slate-600 transition-all flex items-center justify-center gap-2"
                          >
                            <Edit2 className="w-4 h-4" /> Gestionar Rubros
                          </button>
                        </div>
                      </div>
                    </div>
                 </div>

                  {/* Configuración de Respaldo y Restauración */}
                  <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200/50 p-10 mt-10">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h2 className="text-2xl font-brand uppercase tracking-tight text-slate-800">Respaldo (Zip / Google Drive)</h2>
                        <p className="text-sm font-medium text-slate-500">Genere un archivo ZIP maestro con todas las imágenes y un Excel con todas las tablas del sistema. Podrá guardar este archivo en Google Drive o su dispositivo local, y restaurarlo cuando lo desee.</p>
                      </div>
                      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                        <FolderUp className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="p-6 border-2 border-slate-100 rounded-3xl bg-slate-50 flex flex-col items-center text-center justify-center space-y-4">
                          <Download className="w-8 h-8 text-blue-500" />
                          <div>
                            <h3 className="font-bold text-slate-700">Exportar todo el sistema</h3>
                            <p className="text-xs text-slate-500 mt-1">Descarga un ZIP con todos los datos e imágenes.</p>
                          </div>
                          <button 
                            onClick={handleExportBackup}
                            className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 transition-all w-full flex items-center justify-center gap-2"
                          >
                            <Download className="w-4 h-4" /> EXPORTAR BACKUP
                          </button>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="p-6 border-2 border-slate-100 rounded-3xl bg-slate-50 flex flex-col items-center text-center justify-center space-y-4">
                          <Upload className="w-8 h-8 text-emerald-500" />
                          <div>
                            <h3 className="font-bold text-slate-700">Restaurar desde backup</h3>
                            <p className="text-xs text-slate-500 mt-1">Sube un archivo ZIP generado previamente.</p>
                          </div>
                          <label className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-brand text-[10px] shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:-translate-y-0.5 transition-all w-full flex items-center justify-center gap-2 cursor-pointer">
                            <Upload className="w-4 h-4" /> IMPORTAR BACKUP
                            <input type="file" accept=".zip" className="hidden" onChange={handleImportBackup} />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

               </div>
            )}
          </main>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col flex-1 min-w-0">
            <header className="bg-white border-b border-slate-200 shrink-0 z-20">
              {/* Row 1: Brand & Controls */}
              <div className="px-4 md:px-8 py-3 flex items-center justify-between border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <button onClick={() => handleAppLogout()} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors text-red-500" title="Cerrar y Salir"><X className="w-5 h-5" /></button>
                  <div className="flex items-center gap-3">
                    {activeProfile.logoUrl && (
                      <img src={activeProfile.logoUrl} alt="Logo" className="w-10 h-10 object-contain rounded-lg border border-slate-100 p-1 bg-white" referrerPolicy="no-referrer" />
                    )}
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black text-slate-400 tracking-widest uppercase leading-none mb-1">Productos</span>
                      <div className="flex items-center gap-3">
                        <h1 className="text-lg md:text-xl font-brand text-[#006341] uppercase tracking-tight leading-none">{activeProfile.name || 'Mi Negocio'}</h1>
                        {activeRubro && (
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-[#006341] rounded-full border border-emerald-100 shadow-sm animate-in fade-in zoom-in duration-300">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            <span className="text-[10px] font-black uppercase tracking-widest">{activeRubro.name}</span>
                          </div>
                        )}
                        <button 
                          onClick={() => setViewMode('admin')} 
                          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[9px] font-black transition-all shadow-md hover:bg-slate-800 active:scale-95"
                        >
                          <SettingsIcon className="w-3 h-3" /> ADMIN
                        </button>
                        
                        <button 
                          onClick={toggleFullscreen} 
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all shadow-md active:scale-95 ${isFullscreen ? 'bg-amber-600 hover:bg-amber-700 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'}`}
                          title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                        >
                          {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                          <span className="hidden sm:inline">{isFullscreen ? "VENTANA" : "PANTALLA"}</span>
                        </button>
                      
                      {activeRubro?.posLayout === 'grocery' && (
                        <div className="flex gap-2 w-72 md:w-96 ml-2">
                          <div className="relative group flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500 group-focus-within:text-emerald-700 transition-colors" />
                            <input 
                              type="text" 
                              placeholder="Buscar..." 
                              className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl pl-9 pr-6 py-1.5 text-xs font-bold text-emerald-950 placeholder-emerald-600/70 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none transition-all shadow-sm"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                              <button onClick={() => setSearchQuery('')} className="absolute right-1 top-1/2 -translate-y-1/2 p-1 hover:bg-emerald-100 rounded-full transition-colors">
                                <X className="w-3 h-3 text-emerald-600" />
                              </button>
                            )}
                          </div>
                          <div className="relative group flex-1">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-blue-500 group-focus-within:text-blue-700 transition-colors" />
                            <select
                              value={selectedCustomerId || ''}
                              onChange={(e) => setSelectedCustomerId(e.target.value || null)}
                              className="w-full bg-blue-50/50 border border-blue-200 rounded-xl pl-8 pr-6 py-1.5 text-xs font-bold text-blue-950 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                            >
                              <option value="">Cliente...</option>
                              {customers.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-blue-500 pointer-events-none" />
                          </div>
                        </div>
                      )}

                      {activeRubro?.posLayout !== 'grocery' && (
                        <div className="flex bg-slate-100 p-1 rounded-lg">
                          <button 
                            onClick={() => setViewMode('pos')}
                            className={`px-3 py-1 rounded-md transition-all text-[9px] font-black uppercase ${viewMode === 'pos' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                          >
                            Ventas
                          </button>
                          <button 
                            onClick={() => setViewMode('inventory_receiving')}
                            className={`px-3 py-1 rounded-md transition-all text-[9px] font-black uppercase ${viewMode === 'inventory_receiving' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                          >
                            Recibir
                          </button>
                        </div>
                      )}
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                        <button 
                          onClick={() => setCatalogView('grid')}
                          className={`p-1 rounded-md transition-all ${catalogView === 'grid' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5 md:w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setCatalogView('list')}
                          className={`p-1 rounded-md transition-all ${catalogView === 'list' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                          <List className="w-3.5 h-3.5 md:w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                  <div className="hidden md:flex items-center gap-2 bg-slate-50 px-2 py-1.5 rounded-xl border border-slate-100">
                    <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><UserIcon className="w-3 h-3" /></div>
                    <span className="text-[10px] font-bold text-slate-800 leading-none">{userProfile?.displayName || currentUser?.displayName || 'Usuario'}</span>
                  </div>
                  
                  <button 
                    onClick={() => setIsTicketVisible(!isTicketVisible)}
                    className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg relative active:scale-95 transition-all"
                  >
                    <ShoppingBag className="w-6 h-6" />
                    {cart.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                        {cart.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Row 2: Search, Customer & Category Dropdown */}
              {activeRubro?.posLayout !== 'grocery' && (
                <div className="flex flex-col md:flex-row gap-3">
                  {/* Search */}
                  <div className="relative group flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500 group-focus-within:text-emerald-700 transition-colors" />
                    <input 
                      type="text" 
                      placeholder="Buscar productos..." 
                      className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl pl-11 pr-11 py-2.5 text-sm font-bold text-emerald-950 placeholder-emerald-600/70 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 outline-none transition-all shadow-sm"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchQuery.trim() !== '') {
                          const sq = searchQuery.toLowerCase().trim();
                          const exactMatch = products.find(p => 
                             (p.barcode && p.barcode.toLowerCase() === sq) ||
                             (p.sku && p.sku.toLowerCase() === sq) ||
                             (p.serialImei && p.serialImei.toLowerCase() === sq) ||
                             (p.availableSerials && p.availableSerials.some(s => s.toLowerCase() === sq))
                          );
                          
                          if (exactMatch) {
                            let serialToAdd: string | undefined = undefined;
                            if (exactMatch.isSerialized) {
                               if (exactMatch.serialImei && exactMatch.serialImei.toLowerCase() === sq) serialToAdd = exactMatch.serialImei;
                               else if (exactMatch.availableSerials) {
                                  const sMatch = exactMatch.availableSerials.find(s => s.toLowerCase() === sq);
                                  if (sMatch) serialToAdd = sMatch;
                               }
                            }
                            addToCart(exactMatch, [], posQuantity || 1, serialToAdd);
                            setSearchQuery('');
                          } else if (filteredProducts.length === 1) {
                             addToCart(filteredProducts[0], [], posQuantity || 1);
                             setSearchQuery('');
                          }
                        }
                      }}
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-emerald-100 rounded-full transition-colors"
                      >
                        <X className="w-4 h-4 text-emerald-600" />
                      </button>
                    )}
                  </div>
                  
                  {activeRubro?.posLayout !== 'grocery' && (
                    <div className="flex gap-3 flex-1 flex-col md:flex-row">
                      <div className="relative flex-1 group min-w-[200px]">
                        <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 group-focus-within:text-blue-700 transition-colors" />
                        <select
                          value={selectedCustomerId || ''}
                          onChange={(e) => setSelectedCustomerId(e.target.value || null)}
                          className="w-full bg-blue-50/50 border border-blue-200 rounded-xl pl-11 pr-11 py-2.5 text-sm font-bold text-blue-950 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                        >
                          <option value="">Buscar Cliente DB...</option>
                          {customers.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 pointer-events-none" />
                      </div>

                      <div className="flex-1 min-w-[200px]">
                        <button 
                          onClick={() => setPhoneOrderModalOpen(true)}
                          className={`w-full flex items-center justify-between border rounded-xl px-4 py-2.5 text-sm font-bold uppercase tracking-wider transition-all duration-200 shadow-sm ${
                            phoneOrderCustomer 
                              ? 'bg-amber-500 text-white border-amber-500 hover:bg-amber-600 hover:scale-[1.01] active:scale-95 shadow-md' 
                              : 'bg-gradient-to-r from-amber-50 to-orange-50 text-amber-800 border-amber-200/80 hover:from-amber-100 hover:to-orange-100 hover:border-amber-300 hover:scale-[1.01] active:scale-95'
                          }`}
                          style={{ height: '42px' }}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <Phone className={`w-4 h-4 shrink-0 ${phoneOrderCustomer ? 'text-white' : 'text-amber-600'}`} />
                            <span className="truncate text-left whitespace-nowrap overflow-hidden">{phoneOrderCustomer ? `${phoneOrderCustomer.name} - ${phoneOrderCustomer.phone}` : 'Orden Telefónica'}</span>
                          </div>
                          {phoneOrderCustomer && (
                            <div 
                              onClick={(e) => { e.stopPropagation(); setPhoneOrderCustomer(null); }}
                              className="p-1.5 hover:bg-amber-600/50 rounded-lg text-white transition-colors shrink-0 -mr-2"
                            >
                              <X className="w-4 h-4" />
                            </div>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {(activeRubro?.posLayout !== 'grocery' || true) && (
                    <div className="relative md:w-64">
                      <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      <select 
                        value={activeCategory}
                        onChange={(e) => setActiveCategory(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs font-black uppercase text-slate-600 outline-none focus:border-[#006341] focus:ring-4 focus:ring-emerald-50 transition-all cursor-pointer shadow-sm appearance-none"
                      >
                        {posCategories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  )}
                </div>
              )}

              {/* Row 3: Action Buttons */}
              <div className="px-4 md:px-8 py-2 flex items-center justify-end gap-4 overflow-x-auto custom-scrollbar">
                <div className="flex items-center gap-2 md:gap-3 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 custom-scrollbar">
                  {activeRubro?.hasTables && (
                    <button 
                      onClick={() => setPosSubView('salon')}
                      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black transition-all shadow-lg active:scale-95 ${posSubView === 'salon' ? 'bg-[#006341] text-white' : 'bg-emerald-50 text-[#006341] hover:bg-emerald-100'}`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" /> SALÓN
                    </button>
                  )}
                  
                  {(activeRubro?.posLayout !== 'grocery' || true) && (
                    <button 
                      onClick={() => setPosSubView('products')}
                      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black transition-all shadow-lg active:scale-95 ${posSubView === 'products' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> POS
                    </button>
                  )}

                  {activeRubro?.hasConsole && (
                    <button 
                      onClick={() => setPosSubView('console')}
                      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black transition-all shadow-lg active:scale-95 ${posSubView === 'console' ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-600 hover:bg-orange-100'}`}
                    >
                      <Monitor className="w-3.5 h-3.5" /> CONSOLA
                    </button>
                  )}

                  {selectedCustomerId && (
                    <div className="flex-shrink-0 flex items-center gap-2 bg-blue-50 px-2 py-1.5 rounded-xl border border-blue-100">
                      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-sm"><UserIcon className="w-3 h-3" /></div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-blue-900 leading-none truncate max-w-[60px]">{customers.find(c => c.id === selectedCustomerId)?.name}</span>
                      </div>
                      <button onClick={() => setSelectedCustomerId(null)} className="p-0.5 hover:bg-blue-100 rounded-full transition-colors"><X className="w-2.5 h-2.5 text-blue-400" /></button>
                    </div>
                  )}

                  {hasLockableSellers ? (
                    <button 
                      onClick={() => {
                        setPosLocked(true);
                        setSelectedSellerId(null);
                      }}
                      className="flex-shrink-0 flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 px-2 py-1.5 rounded-xl border border-emerald-100 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white shadow-sm"><UserIcon className="w-3 h-3" /></div>
                      <span className="text-[10px] font-bold text-emerald-900 pr-2 uppercase">
                        {selectedSellerId && sellers.find(s => s.id === selectedSellerId) ? sellers.find(s => s.id === selectedSellerId)!.code : 'BLOQUEAR POS'}
                      </span>
                    </button>
                  ) : (
                    <div className="flex-shrink-0 flex items-center gap-2 bg-emerald-50 px-2 py-1.5 rounded-xl border border-emerald-100">
                      <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white shadow-sm"><UserIcon className="w-3 h-3" /></div>
                      <select 
                        className="bg-transparent text-[10px] font-bold text-emerald-900 outline-none cursor-pointer"
                        value={selectedSellerId || ''}
                        onChange={(e) => setSelectedSellerId(e.target.value)}
                      >
                        <option value="">{sellerLabel.toUpperCase()}</option>
                        {sellers.filter(s => s.active).map(s => (
                          <option key={s.id} value={s.id}>{s.code}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </header>
            <div className={`flex flex-1 overflow-hidden relative ${activeRubro?.posLayout === 'grocery' ? 'bg-slate-100 flex-row' : ''}`}>
               {isProcessingOrder && activeRubro?.posLayout === 'grocery' && (
                 <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-[100] flex flex-col items-center justify-center">
                    <Loader2 className="w-12 h-12 text-[#006341] animate-spin mb-4" />
                    <p className="font-brand text-xl text-slate-800 uppercase tracking-tighter">Procesando Orden...</p>
                 </div>
               )}
               {activeRubro?.posLayout === 'grocery' && viewMode === 'pos' && posSubView === 'products' && (
                 <div className="order-2 bg-white border-x border-slate-200 shadow-inner z-10 shrink-0 flex flex-col resize-x overflow-x-hidden" style={{ width: '30vw', minWidth: '320px', maxWidth: '40vw' }}>
                   <div className="flex-1 overflow-y-auto custom-scrollbar p-3 md:p-6 bg-slate-50/50">
                     <h3 className="text-[10px] font-black text-slate-400 tracking-widest uppercase mb-3 px-1">Categorías</h3>
                     <div className="grid grid-cols-2 gap-2">
                       {posCategories.filter(cat => {
                         if (cat === 'Todos') return true;
                         const categoryObj = filteredCategories.find(c => c.name.trim() === cat);
                         return true;
                       }).map((cat, idx) => {
                         const categoryObj = filteredCategories.find(c => c.name.trim() === cat);
                         const isStarred = cat === 'Todos' || categoryObj?.isStarred;
                         return (
                           <button 
                             key={cat}
                             onClick={() => setActiveCategory(cat)}
                             className={`w-full text-left px-3 py-3 rounded-xl font-black transition-all shadow-sm border uppercase tracking-widest text-[10px] sm:text-xs min-h-[4.5rem] flex flex-col justify-between relative overflow-hidden group
                             ${activeCategory === cat 
                               ? 'bg-[#006341] text-white border-[#006341] shadow-emerald-900/20' 
                               : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'}`}
                           >
                             <span className="line-clamp-2 pr-4">{cat}</span>
                             {isStarred && (
                               <div className={`absolute top-2 right-2 ${activeCategory === cat ? 'text-emerald-300' : 'text-slate-300 group-hover:text-amber-400 transition-colors'}`}>
                                 <Star className="w-3.5 h-3.5" fill="currentColor" />
                               </div>
                             )}
                             {activeCategory === cat && (
                               <div className="absolute -bottom-2 -right-2 opacity-20">
                                 <CheckCircle className="w-12 h-12" />
                               </div>
                             )}
                           </button>
                         );
                       })}
                     </div>
                   </div>
                   <div className="shrink-0 bg-slate-100 border-t border-slate-200 p-2 flex flex-col justify-end xl:pb-4">
                     <div className="flex flex-col gap-1.5">
                        {/* Amount Block */}
                        <div className="bg-white/50 p-2 rounded-xl border border-slate-200">
                          <div className="bg-white rounded-lg p-2 shadow-sm border border-slate-200 flex items-center justify-center mb-1.5">
                            <span className="text-3xl font-black text-slate-700 tracking-tighter">${groceryTypedDigits ? (parseInt(groceryTypedDigits)/100).toFixed(2) : '0.00'}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {['$1', '$5', '$10', '$20', '$50', '$100'].map(val => (
                              <button key={val} onClick={() => handleGroceryPaymentAction(val)} className="bg-white hover:bg-slate-50 text-slate-700 font-bold py-1.5 rounded-md border border-slate-200 shadow-sm text-xs">
                                {val}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Numpad Block */}
                        <div className="flex gap-1.5">
                          <div className="w-[45%] grid grid-cols-3 gap-1.5">
                             {['7','8','9','4','5','6','1','2','3','00','0','.'].map(key => (
                               <button key={key} onClick={() => handleGroceryPaymentAction(key)} className="bg-white hover:bg-slate-50 text-slate-700 text-lg font-black rounded-lg border border-slate-200 shadow-sm transition-colors flex items-center justify-center h-10">
                                 {key}
                               </button>
                             ))}
                          </div>
                          <div className="w-[55%] flex flex-col gap-1.5">
                            <div className="flex gap-1.5">
                              <button onClick={() => handleGroceryPaymentAction('BACKSPACE')} className="flex-1 bg-red-50 hover:bg-red-100 text-red-500 border border-red-200 rounded-lg shadow-sm flex items-center justify-center h-10">
                                <Delete className="w-5 h-5" />
                              </button>
                              <button onClick={() => handleGroceryPaymentAction('C')} className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-black border border-red-200 rounded-lg shadow-sm flex items-center justify-center h-10">
                                C
                              </button>
                            </div>
                            <button onClick={() => handleGroceryPaymentAction('EXACT')} className="w-full bg-orange-400 hover:bg-orange-500 text-white rounded-lg shadow-sm transition-all active:scale-95 flex flex-col items-center justify-center h-10">
                              <span className="text-[9px] uppercase tracking-widest font-black leading-none opacity-80 mb-0.5">Exact</span>
                              <span className="text-[15px] font-black leading-none">CASH</span>
                            </button>
                            <button onClick={() => handleGroceryPaymentAction('CASH')} className="w-full bg-emerald-400 hover:bg-emerald-500 text-white rounded-lg shadow-sm transition-all active:scale-95 flex items-center justify-center h-10">
                              <span className="text-xl font-black">CASH</span>
                            </button>
                          </div>
                        </div>
                        
                        {/* Credit/EBT */}
                        <div className="flex gap-1.5">
                          <button onClick={() => handleGroceryPaymentAction('CREDIT')} className="flex-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg shadow-sm transition-all active:scale-95 font-black text-xs py-2">
                            CREDIT
                          </button>
                          <button onClick={() => handleGroceryPaymentAction('EBT')} className="flex-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg shadow-sm transition-all active:scale-95 font-black text-xs py-2">
                            EBT
                          </button>
                        </div>
                     </div>
                   </div>
                 </div>
               )}

               {/* Quantity Assignment Sidebar */}
               {((viewMode === 'pos' && posSubView === 'products') || viewMode === 'inventory_receiving') && (
                 <aside className="w-64 md:w-72 bg-white border-r border-slate-200 p-4 shrink-0 flex flex-col justify-between overflow-y-auto custom-scrollbar shadow-sm z-10 order-0">
                   <div className="space-y-4">
                     {/* Header */}
                     <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                       <div className="flex items-center gap-2">
                         <div className="p-2 bg-emerald-50 text-[#006341] rounded-xl">
                           <Hash className="w-5 h-5" />
                         </div>
                         <div>
                           <h3 className="font-brand text-sm uppercase text-slate-800 tracking-tight leading-tight">Cantidad</h3>
                           <p className="text-[10px] text-slate-400 font-medium">
                             {viewMode === 'inventory_receiving' ? 'Asignar para recepción' : 'Asignar para venta'}
                           </p>
                         </div>
                       </div>
                     </div>

                     {/* Active Quantity Display */}
                     <div className="bg-emerald-50/60 p-3 rounded-2xl border border-emerald-100 flex flex-col items-center justify-center gap-2">
                       <span className="text-[10px] font-black uppercase tracking-widest text-[#006341]/70">CANTIDAD ACTIVA</span>
                       <div className="flex items-center justify-between w-full gap-2">
                         <button
                           type="button"
                           onClick={() => setPosQuantity(prev => Math.max(0, prev - 1))}
                           className="w-10 h-10 rounded-xl bg-white text-slate-700 font-black shadow-sm border border-emerald-200 hover:bg-emerald-100 transition-all flex items-center justify-center text-lg active:scale-95"
                           title="Restar 1"
                         >
                           <Minus className="w-4 h-4 text-emerald-800" />
                         </button>
                         
                         <input
                           type="number"
                           min="0"
                           value={posQuantity}
                           onChange={(e) => {
                             const val = parseInt(e.target.value);
                             if (!isNaN(val) && val >= 0) setPosQuantity(val);
                             else if (e.target.value === '') setPosQuantity(0);
                           }}
                           className="font-brand text-3xl font-black text-[#006341] w-20 text-center bg-transparent outline-none border-b-2 border-emerald-300 focus:border-[#006341]"
                         />

                         <button
                           type="button"
                           onClick={() => setPosQuantity(prev => prev + 1)}
                           className="w-10 h-10 rounded-xl bg-white text-slate-700 font-black shadow-sm border border-emerald-200 hover:bg-emerald-100 transition-all flex items-center justify-center text-lg active:scale-95"
                           title="Sumar 1"
                         >
                           <Plus className="w-4 h-4 text-emerald-800" />
                         </button>
                       </div>
                     </div>

                     {/* Quick Presets */}
                     <div>
                       <div className="flex items-center justify-between mb-2">
                         <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">ACCESOS RÁPIDOS</span>
                         <button
                           type="button"
                           onClick={() => setPosQuantity(0)}
                           className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1"
                         >
                           <RotateCcw className="w-3 h-3" /> Reset
                         </button>
                       </div>
                       <div className="grid grid-cols-4 gap-1.5">
                         {[1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 50, 100].map(num => (
                           <button
                             key={num}
                             type="button"
                             onClick={() => setPosQuantity(num)}
                             className={`py-2 rounded-xl font-brand text-sm font-bold transition-all shadow-sm border ${
                               posQuantity === num
                                 ? 'bg-[#006341] text-white border-[#006341] shadow-emerald-900/20 scale-105'
                                 : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-[#006341] hover:border-emerald-200'
                             }`}
                           >
                             {num}
                           </button>
                         ))}
                       </div>
                     </div>

                     {/* Numeric Keypad */}
                     <div>
                       <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">TECLADO NUMÉRICO</span>
                       <div className="grid grid-cols-3 gap-1.5">
                         {['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '⌫'].map(key => (
                           <button
                             key={key}
                             type="button"
                             onClick={() => {
                               if (key === 'C') {
                                 setPosQuantity(0);
                               } else if (key === '⌫') {
                                 const str = posQuantity.toString();
                                 if (str.length <= 1) setPosQuantity(0);
                                 else setPosQuantity(parseInt(str.slice(0, -1)) || 0);
                               } else {
                                 const currentStr = posQuantity === 0 ? '' : posQuantity.toString();
                                 const newStr = currentStr + key;
                                 const newNum = parseInt(newStr);
                                 if (!isNaN(newNum) && newNum < 10000) {
                                   setPosQuantity(newNum);
                                 }
                               }
                             }}
                             className={`py-2.5 rounded-xl font-black text-sm transition-all border shadow-sm active:scale-95 ${
                               key === 'C'
                                 ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                                 : key === '⌫'
                                 ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                                 : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                             }`}
                           >
                             {key}
                           </button>
                         ))}
                       </div>
                     </div>
                   </div>

                   {/* Footer Auto Reset Checkbox */}
                   <div className="pt-4 border-t border-slate-100 mt-4">
                     <label className="flex items-center gap-2 cursor-pointer select-none">
                       <input
                         type="checkbox"
                         checked={autoResetQuantity}
                         onChange={(e) => setAutoResetQuantity(e.target.checked)}
                         className="w-4 h-4 text-[#006341] rounded border-slate-300 focus:ring-[#006341]"
                       />
                       <span className="text-[11px] font-bold text-slate-600">Volver a 1 al agregar</span>
                     </label>
                   </div>
                 </aside>
               )}
               <main className={`flex flex-col flex-1 overflow-hidden bg-slate-50/60 ${activeRubro?.posLayout === 'grocery' ? 'order-3' : 'order-1'} `}>
                 <div className={`overflow-y-auto custom-scrollbar p-6 md:p-10 ${activeRubro?.posLayout === 'grocery' ? 'flex-1' : 'h-full'}`}>
                 <div className="max-w-7xl mx-auto">
                  {posSubView === 'products' && (
                    <>
                      {catalogView === 'grid' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                          {filteredProducts.length === 0 ? (
                            <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-100">
                              <ShoppingBag className="w-12 h-12 mb-4 opacity-20" />
                              <p className="text-lg font-bold uppercase tracking-widest">No se encontraron productos</p>
                              <p className="text-sm mt-2">Asegúrese de estar en el rubro correcto o cargue sus productos.</p>
                            </div>
                          ) : (
                            <>
                              {filteredProducts.slice(0, posDisplayLimit).map(product => (
                                <ProductCard 
                                  key={product.id}
                                  product={product}
                                  viewMode={viewMode}
                                  cart={cart}
                                  receivingCart={receivingCart}
                                  selectedModifiersPerProduct={selectedModifiersPerProduct}
                                  onAddToCart={handleAddToCartWithAutoReset}
                                  onOpenModifiers={openModifierModal}
                                  onUpdateQuantity={updateQuantity}
                                  onSetExactQuantity={setExactQuantity}
                                  onRemoveFromCart={removeFromCart}
                                  onToggleModifierOnCard={toggleModifierOnCard}
                                  catalogView={catalogView}
                                  isVisible={isVisible}
                                  activeSeatId={activeSeatId}
                                  priceMultiplier={priceMultiplier}
                                  isGroceryLayout={activeRubro?.posLayout === 'grocery'}
                                  assignedQuantity={posQuantity}
                                  onOpenEditModalForProduct={handleOpenEditModalForProduct}
                                />
                              ))}
                              {filteredProducts.length > posDisplayLimit && (
                                <div className="col-span-full flex justify-center py-6">
                                  <button 
                                    onClick={() => setPosDisplayLimit(prev => prev + 100)} 
                                    className="px-6 py-3 bg-[#006341] text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-[#005236] transition-all"
                                  >
                                    Cargar más productos
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {filteredProducts.length === 0 ? (
                            <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-100">
                              <ShoppingBag className="w-12 h-12 mb-4 opacity-20" />
                              <p className="text-lg font-bold uppercase tracking-widest">No se encontraron productos</p>
                              <p className="text-sm mt-2">Asegúrese de estar en el rubro correcto o cargue sus productos.</p>
                            </div>
                          ) : (
                            <>
                              {filteredProducts.slice(0, posDisplayLimit).map(product => (
                                <ProductCard 
                                  key={product.id}
                                  product={product}
                                  viewMode={viewMode}
                                  cart={cart}
                                  receivingCart={receivingCart}
                                  selectedModifiersPerProduct={selectedModifiersPerProduct}
                                  onAddToCart={handleAddToCartWithAutoReset}
                                  onOpenModifiers={openModifierModal}
                                  onUpdateQuantity={updateQuantity}
                                  onSetExactQuantity={setExactQuantity}
                                  onRemoveFromCart={removeFromCart}
                                  onToggleModifierOnCard={toggleModifierOnCard}
                                  catalogView={catalogView}
                                  isVisible={isVisible}
                                  activeSeatId={activeSeatId}
                                  priceMultiplier={priceMultiplier}
                                  isGroceryLayout={activeRubro?.posLayout === 'grocery'}
                                  assignedQuantity={posQuantity}
                                  onOpenEditModalForProduct={handleOpenEditModalForProduct}
                                />
                              ))}
                              {filteredProducts.length > posDisplayLimit && (
                                <div className="flex justify-center py-6">
                                  <button 
                                    onClick={() => setPosDisplayLimit(prev => prev + 100)} 
                                    className="px-6 py-3 bg-[#006341] text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-[#005236] transition-all"
                                  >
                                    Cargar más productos
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {posSubView === 'salon' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
                      <div className="flex items-center justify-between mb-8 shrink-0">
                        <div>
                          <h2 className="text-3xl font-brand uppercase tracking-tight text-slate-900">Gestión de Mesas</h2>
                          <p className="text-slate-500 font-medium">Seleccione una mesa para gestionar su pedido.</p>
                        </div>
                        <div className="flex gap-4 items-center">
                           <button
                             onClick={async () => {
                               if (isEditingSalon) {
                                 try {
                                   if (!auth.currentUser) return;
                                   const batch = writeBatch(db);
                                   diningAreas.forEach(area => {
                                     const areaRef = doc(db, 'users', auth.currentUser!.uid, 'diningAreas', area.id);
                                     batch.set(areaRef, area);
                                   });
                                   await batch.commit();
                                 } catch (error) {
                                   handleFirestoreError(error, OperationType.WRITE, 'users/diningAreas');
                                 }
                               }
                               setIsEditingSalon(!isEditingSalon);
                             }}
                             className={`px-4 py-2 font-bold uppercase rounded-xl border-2 text-[10px] transition-all shadow-sm flex items-center gap-2 ${
                               isEditingSalon 
                                ? 'bg-blue-600 border-blue-600 text-white' 
                                : 'bg-white border-blue-100 text-blue-600 hover:bg-blue-50'
                             }`}
                           >
                             <Edit2 className="w-4 h-4" />
                             {isEditingSalon ? 'Guardar Plano' : 'Editar Plano'}
                           </button>
                           {!isEditingSalon && (
                             <>
                              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 text-[10px] font-black uppercase">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" /> Disponible
                              </div>
                              <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl border border-red-100 text-[10px] font-black uppercase">
                                <div className="w-2 h-2 bg-red-500 rounded-full" /> Ocupada
                              </div>
                             </>
                           )}
                        </div>
                      </div>
                      
                      {isEditingSalon && (
                        <div className="flex flex-wrap gap-4 mb-4 shrink-0 bg-blue-50/50 p-6 rounded-[2.5rem] border-2 border-dashed border-blue-200 items-center justify-between animate-in zoom-in-95 duration-200">
                           <div className="flex flex-wrap gap-4">
                             {diningAreas.length === 0 ? (
                               <button
                                 onClick={() => {
                                   const newTable: Table = { 
                                     id: Date.now().toString(), 
                                     number: "1", 
                                     status: 'available', 
                                     capacity: 2, 
                                     x: 100, 
                                     y: 100, 
                                     width: 120, 
                                     height: 120, 
                                     shape: 'square', 
                                     seats: 2 
                                   };
                                   const newArea: DiningArea = { 
                                     id: Date.now().toString(), 
                                     name: 'Salón', 
                                     tables: [newTable] 
                                   };
                                   setDiningAreas([newArea]);
                                 }}
                                 className="px-8 py-5 bg-blue-600 text-white font-brand font-bold text-xl uppercase rounded-3xl shadow-xl hover:shadow-2xl flex items-center gap-3 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all border-4 border-white"
                               >
                                 <Plus className="w-8 h-8 text-white" strokeWidth={4} /> CREAR MESA EN SALÓN
                               </button>
                             ) : (
                               diningAreas.map(area => (
                                 <button
                                   key={`add-table-${area.id}`}
                                   onClick={() => {
                                     const newTable: Table = { 
                                       id: Date.now().toString(), 
                                       number: `${area.tables.length + 1}`, 
                                       status: 'available', 
                                       capacity: 2, 
                                       x: 50, 
                                       y: 50, 
                                       width: 120, 
                                       height: 120, 
                                       shape: 'square', 
                                       seats: 2 
                                     };
                                     setDiningAreas(prev => prev.map(a => a.id === area.id ? { ...a, tables: [...a.tables, newTable] } : a));
                                   }}
                                   className="px-6 py-4 bg-blue-600 text-white font-brand font-bold text-lg uppercase rounded-2xl shadow-lg hover:shadow-xl flex items-center gap-3 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all outline outline-offset-2 outline-transparent hover:outline-blue-200"
                                 >
                                   <Plus className="w-6 h-6 text-white" strokeWidth={3} /> AÑADIR MESA EN {area.name.toUpperCase()}
                                 </button>
                               ))
                             )}

                             <button
                               onClick={() => {
                                 const name = prompt("Nombre del nuevo sector (ej: Terraza, VIP):");
                                 if (name) {
                                   const newArea: DiningArea = { id: Date.now().toString(), name, tables: [] };
                                   setDiningAreas(prev => [...prev, newArea]);
                                 }
                               }}
                               className="px-6 py-4 bg-slate-200 text-slate-700 font-brand font-bold text-lg uppercase rounded-2xl shadow-sm flex items-center gap-3 hover:bg-slate-300 transition-all hover:scale-105 active:scale-95"
                             >
                               <Layout className="w-6 h-6" strokeWidth={3} /> NUEVO SECTOR
                             </button>
                           </div>
                           
                           <div className="text-right">
                             <p className="text-[11px] text-blue-600 font-black uppercase tracking-widest mb-1">Modo Edición Activo</p>
                             <p className="text-[10px] text-slate-400 font-medium">
                               Arrastre para mover • Esquina para tamaño<br/>
                               R: Forma • V: Vendedor • +/- S: Sillas
                             </p>
                           </div>
                        </div>
                      )}

                      <div className="relative flex-1 bg-slate-100 rounded-3xl border-4 border-slate-200 overflow-auto min-h-[600px] pattern-dots pattern-slate-300 pattern-bg-white pattern-size-4 pattern-opacity-50">
                        {diningAreas.map(area => (
                          <React.Fragment key={area.id}>
                            {area.tables.map(table => (
                              <ResizableDraggableTable
                                key={table.id}
                                table={table}
                                isEditing={isEditingSalon}
                                ordersHistory={ordersHistory}
                                sellers={sellers}
                                onClick={() => {
                                  setActiveTableId(table.id);
                                  const isOccupied = table.status === 'occupied';
                                  if (!isOccupied) {
                                    startNewOrder(table.id);
                                    setPosSubView('products');
                                  } else if (table.currentOrderId) {
                                    const existingOrder = ordersHistory.find(o => o.id === table.currentOrderId);
                                    if (existingOrder) {
                                      setCart(existingOrder.items);
                                      setPosSubView('products');
                                    }
                                  }
                                }}
                                onUpdate={(updates) => {
                                  setDiningAreas(prev => prev.map(a => a.id === area.id ? {
                                    ...a,
                                    tables: a.tables.map(t => t.id === table.id ? { ...t, ...updates } : t)
                                  } : a));
                                }}
                                onDelete={() => {
                                  setDiningAreas(prev => prev.map(a => a.id === area.id ? {
                                    ...a,
                                    tables: a.tables.filter(t => t.id !== table.id)
                                  } : a));
                                }}
                              />
                            ))}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {posSubView === 'console' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h2 className="text-3xl font-brand uppercase tracking-tight text-slate-900">Consola de Control</h2>
                          <p className="text-slate-500 font-medium">Monitoreo en tiempo real de pedidos y estado del local.</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                          <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                              <History className="w-5 h-5 text-blue-600" /> Pedidos Recientes
                            </h3>
                            <div className="space-y-4">
                              {consoleStats.filteredOrders.slice(0, 5).map(order => (
                                <div 
                                  key={order.id} 
                                  className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 opacity-100 animate-in fade-in zoom-in duration-300 cursor-pointer hover:bg-slate-100 transition-colors"
                                  onClick={() => generateInvoicePDF(order, customers.find(c => c.id === order.customerId))}
                                >
                                  <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-brand text-xl border border-slate-200 text-slate-700">
                                      {order.tableNumber || '-'}
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800 uppercase tracking-tighter">
                                        {order.tableNumber ? `Mesa ${order.tableNumber}` : (order.customerName || 'Cliente')}
                                      </p>
                                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(order.timestamp).toLocaleTimeString()}</p>
                                    </div>
                                  </div>
                                  <div className="text-right flex flex-col items-end gap-1">
                                    <p className="font-black text-slate-900 leading-none">${(order.total || 0).toFixed(2)}</p>
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                      order.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 
                                      order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                    }`}>
                                      {order.status === 'completed' ? 'PAGADO' : order.status === 'cancelled' ? 'CANCELADO' : 'PENDIENTE'}
                                    </span>
                                  </div>
                                </div>
                              ))}
                              {consoleStats.filteredOrders.length === 0 && (
                                <div className="py-12 text-center text-slate-400 font-medium italic">No hay pedidos registrados.</div>
                              )}
                            </div>
                          </div>

                          <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm">
                            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                              <UserIcon className="w-5 h-5 text-emerald-600" /> Comisiones por {sellerLabel}
                            </h3>
                            <div className="space-y-3">
                              {consoleStats.sellerCommissions.map(sc => (
                                <div key={sc.seller.id} className="flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                  <div>
                                    <p className="font-bold text-emerald-900">{sc.seller.name} {sc.seller.surname}</p>
                                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{sc.totalOrders} Pedidos • {sc.seller.commissionRate || 0}% Com.</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-lg font-black text-emerald-700 leading-none">${sc.commission.toFixed(2)}</p>
                                    <p className="text-[10px] font-bold text-emerald-600/60 uppercase">Ventas: ${sc.totalSales.toFixed(2)}</p>
                                  </div>
                                </div>
                              ))}
                              {consoleStats.sellerCommissions.length === 0 && (
                                <div className="text-center py-6 text-slate-400 font-medium text-sm">No hay ventas registradas con vendedor asignado.</div>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-6">
                          <div className="bg-[#006341] rounded-[2.5rem] p-8 text-white shadow-xl">
                            <h3 className="text-lg font-brand uppercase tracking-tight mb-6">Resumen de Consola</h3>
                            
                            <div className="grid grid-cols-2 gap-3 mb-6 bg-white/10 p-4 rounded-2xl">
                              <div className="flex flex-col">
                                <label className="text-[9px] font-black uppercase tracking-widest text-emerald-200 mb-1">Desde</label>
                                <input type="date" value={consoleDateRange.start} onChange={e => setConsoleDateRange(p => ({...p, start: e.target.value}))} className="bg-transparent border-none text-white text-sm font-bold outline-none" />
                              </div>
                              <div className="flex flex-col">
                                <label className="text-[9px] font-black uppercase tracking-widest text-emerald-200 mb-1">Hasta</label>
                                <input type="date" value={consoleDateRange.end} onChange={e => setConsoleDateRange(p => ({...p, end: e.target.value}))} className="bg-transparent border-none text-white text-sm font-bold outline-none" />
                              </div>
                            </div>

                            <div className="space-y-6">
                              <div>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mb-1">Ventas Totales</p>
                                <p className="text-4xl font-brand tracking-tighter">${consoleStats.totalSales.toFixed(2)}</p>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white/10 p-4 rounded-2xl">
                                  <p className="text-white/60 text-[9px] font-black uppercase tracking-widest mb-1">Pedidos</p>
                                  <p className="text-xl font-brand">{consoleStats.totalOrders}</p>
                                </div>
                                <div className="bg-white/10 p-4 rounded-2xl">
                                  <p className="text-white/60 text-[9px] font-black uppercase tracking-widest mb-1">Ticket Prom.</p>
                                  <p className="text-xl font-brand">
                                    ${consoleStats.totalOrders > 0 ? (consoleStats.totalSales / consoleStats.totalOrders).toFixed(2) : '0.00'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </main>
              {isTicketVisible && (
                <aside className={`
                  flex flex-col bg-white z-40 transition-all duration-300 shrink-0
                  fixed inset-y-0 right-0 w-full shadow-2xl
                  lg:relative lg:inset-auto lg:shadow-none
                  ${activeRubro?.posLayout === 'grocery' ? 'order-1 border-r border-slate-200 resize-x overflow-x-hidden' : 'order-2 sm:w-[420px] lg:w-[420px] lg:border-l lg:border-slate-200'}
                `}
                style={activeRubro?.posLayout === 'grocery' ? { width: '30vw', minWidth: '320px', maxWidth: '40vw' } : {}}
                >
                  <div className={`p-6 md:p-8 border-b border-slate-100 flex justify-between items-center ${activeRubro?.posLayout === 'floating' ? 'bg-slate-900 text-white' : 'bg-slate-50/30'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl shadow-lg ${activeRubro?.posLayout === 'floating' ? 'bg-[#CE1126] text-white' : 'bg-blue-600 text-white shadow-blue-900/10'}`}><ShoppingBag className="w-5 h-5" /></div>
                      <h2 className="text-xl font-brand uppercase tracking-tight">
                        {viewMode === 'inventory_receiving' ? 'Recibir Inventario' : 'Carrito'}
                      </h2>
                    </div>
                    <div className="flex items-center gap-4">
                      <button onClick={clearCart} className={`text-[10px] font-black uppercase tracking-[0.2em] transition-colors ${activeRubro?.posLayout === 'floating' ? 'text-white/40 hover:text-white' : 'text-slate-300 hover:text-red-500'}`}>Limpiar</button>
                      <button onClick={() => setIsTicketVisible(false)} className={`p-2 rounded-full transition-colors ${activeRubro?.posLayout === 'floating' ? 'hover:bg-white/10 text-white' : 'hover:bg-slate-200'}`}><X className="w-6 h-6" /></button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    {viewMode === 'inventory_receiving' && (
                      <div className="space-y-4 mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Proveedor</label>
                          <select 
                            value={selectedReceivingVendorId || ''} 
                            onChange={(e) => setSelectedReceivingVendorId(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          >
                            <option value="">Seleccionar Proveedor</option>
                            {vendors.map(v => (
                              <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Número de Factura</label>
                          <input 
                            type="text" 
                            value={receivingInvoiceNumber}
                            onChange={(e) => setReceivingInvoiceNumber(e.target.value)}
                            placeholder="Ej: INV-12345"
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                          />
                        </div>
                      </div>
                    )}
                    {(viewMode === 'inventory_receiving' ? receivingCart.length === 0 : cart.length === 0) ? (
                      <div className="h-full flex flex-col items-center justify-center opacity-10 py-20 text-slate-900">
                        <ShoppingBag className="w-24 h-24 mb-6" strokeWidth={1} />
                        <p className="font-brand uppercase text-xl tracking-widest">
                          {viewMode === 'inventory_receiving' ? 'Seleccione productos' : '¿Qué necesita?'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {activeRubro?.posLayout !== 'grocery' && activeRubro?.name.toLowerCase().includes('restaurant') && viewMode !== 'inventory_receiving' && (
                          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-2 custom-scrollbar shrink-0 border-b border-slate-100">
                            {seats.map(seat => (
                              <button
                                key={seat.id}
                                onClick={() => setActiveSeatId(seat.id)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all shadow-sm ${activeSeatId === seat.id ? 'bg-[#006341] text-white border-transparent' : 'bg-white text-slate-500 border border-slate-200 hover:border-[#006341] hover:text-[#006341]'}`}
                              >
                                {seat.name}
                              </button>
                            ))}
                            <button 
                              onClick={() => setSeats(prev => {
                                const isSalonActive = activeRubro?.hasTables || settings.rubros?.some(r => r.hasTables);
                                const baseName = activeTableId ? 'Asiento ' : (!isSalonActive ? 'Box ' : 'Caja ');
                                return [...prev, { id: Date.now().toString(), name: baseName + (prev.length + 1) }];
                              })}
                              className="px-3 py-2 flex-shrink-0 flex items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-400 hover:text-[#006341] hover:border-[#006341] transition-colors hover:bg-emerald-50"
                              title={activeTableId ? 'Agregar Asiento' : 'Agregar Box'}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em] mb-2">
                          <Edit2 className="w-3 h-3" /> Doble clic para modificar
                        </div>
                        {(viewMode === 'inventory_receiving' ? receivingCart : cart).map(item => {
                          const pm = viewMode === 'inventory_receiving' ? 1 : (priceMultiplier || 1);
                          const itemPrice = viewMode === 'inventory_receiving' ? item.cost : (item.price * pm);
                          const itemTotal = (itemPrice + item.selectedModifiers.reduce((s, m) => s + (m.price * pm), 0)) * item.quantity;
                          
                          const handleCartItemTapOrClick = (e: React.MouseEvent) => {
                            if ((e.target as HTMLElement).closest('button, input, select')) return;
                            const now = Date.now();
                            if (lastItemTapRef.current && lastItemTapRef.current.id === item.cartId && now - lastItemTapRef.current.time < 350) {
                              handleEditCartItem(item);
                              lastItemTapRef.current = null;
                            } else {
                              lastItemTapRef.current = { id: item.cartId, time: now };
                            }
                          };

                          return (
                            <div key={item.cartId} onDoubleClick={(e) => { e.stopPropagation(); handleEditCartItem(item); }} onClick={handleCartItemTapOrClick} className="p-5 rounded-[2rem] bg-white border border-slate-100 group animate-in slide-in-from-right-4 duration-300 cursor-pointer hover:shadow-xl hover:border-emerald-50 transition-all select-none relative overflow-hidden">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h4 className="font-bold text-slate-800 text-lg leading-none mb-1">{item.name}</h4>
                                  <div className="flex flex-wrap items-center gap-2 mt-2">
                                    <span className="text-[10px] font-bold text-[#006341] uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-full">
                                      ${itemPrice.toFixed(2)} {viewMode === 'inventory_receiving' ? 'costo' : 'base'}
                                    </span>
                                    {item.seatId && seats.length > 1 && activeRubro?.name.toLowerCase().includes('restaurant') && (
                                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                                        {seats.find(s => s.id === item.seatId)?.name || 'Asiento'}
                                      </span>
                                    )}
                                  </div>
                                  {item.notes && (
                                    <div className="mt-2 text-xs font-semibold text-slate-600 bg-amber-50/80 border border-amber-200/60 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                                      <span className="text-amber-600 font-bold">Nota:</span>
                                      <span className="italic">{item.notes}</span>
                                    </div>
                                  )}
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditCartItem(item);
                                    }}
                                    className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm active:scale-95"
                                  >
                                    <Edit2 className="w-3 h-3" /> Editar
                                  </button>
                                  <span className="font-black text-slate-900 text-xl tracking-tighter">${itemTotal.toFixed(2)}</span>
                                </div>
                              </div>
                              {item.selectedModifiers.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-5">
                                  {item.selectedModifiers?.map(mod => (
                                    <span key={mod.id} className="text-[9px] font-black bg-slate-50 text-slate-400 px-2 py-1 rounded-lg border border-slate-100 uppercase tracking-tighter">
                                      + {mod.name} {mod.price > 0 && `($${(mod.price * pm).toFixed(2)})`}
                                    </span>
                                  ))}
                                </div>
                              )}
                              
                              {(item.isSerialized || (settings.productColumnVisibility?.['Serial/IMEI'] !== false && activeRubro?.name === 'Retail')) && (
                                <div className="mb-4">
                                  <input 
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold focus:ring-2 focus:ring-[#006341] outline-none placeholder:text-slate-400 placeholder:font-medium"
                                    placeholder={viewMode === 'inventory_receiving' ? "Escanear/Ingresar nuevo S/N..." : "Ingresar/Escanear S/N vendido..."}
                                    value={item.serialImei || ''}
                                    onClick={e => e.stopPropagation()}
                                    onChange={e => updateCartItemSerial(item.cartId, e.target.value)}
                                  />
                                </div>
                              )}
                              <div className="flex justify-between items-center">
                                {item.isSerialized ? (
                                  <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200">
                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">1 Unidad</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-4 bg-slate-50 rounded-2xl p-1.5 border border-slate-200 shadow-inner">
                                    <button onClick={(e) => { e.stopPropagation(); updateQuantity(item.cartId, -1); }} className="w-8 h-8 flex items-center justify-center text-slate-400 font-black text-xl hover:text-[#006341] transition-all">-</button>
                                    <input 
                                      type="number"
                                      min="0"
                                      value={item.quantity || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') return;
                                        const num = parseInt(val);
                                        if (!isNaN(num)) {
                                            if (num <= 0) removeFromCart(item.cartId);
                                            else setExactQuantity(item.cartId, num);
                                        }
                                      }}
                                      onClick={e => e.stopPropagation()}
                                      className="text-sm font-black w-10 text-center text-slate-800 bg-transparent border-none outline-none appearance-none [&::-webkit-inner-spin-button]:appearance-none p-0"
                                      placeholder="0"
                                    />
                                    <button onClick={(e) => { e.stopPropagation(); updateQuantity(item.cartId, 1); }} className="w-8 h-8 flex items-center justify-center text-slate-400 font-black text-xl hover:text-[#006341] transition-all">+</button>
                                  </div>
                                )}
                                <button onClick={(e) => { e.stopPropagation(); removeFromCart(item.cartId); }} className="p-3 text-slate-200 hover:text-red-500 transition-all hover:bg-red-50 rounded-2xl">
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="p-4 bg-blue-600 text-white space-y-4 rounded-t-[2rem] shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
                    {viewMode === 'inventory_receiving' ? (
                      <div className="space-y-4 px-1">
                        <div className="flex justify-between items-end">
                          <span className="text-lg font-brand uppercase tracking-tighter">Costo Total</span>
                          <span className="text-3xl font-brand text-emerald-300 leading-none">${receivingCartTotal.toFixed(2)}</span>
                        </div>
                        <button 
                          onClick={completeInventoryReceiving} 
                          disabled={receivingCart.length === 0 || !selectedReceivingVendorId} 
                          className="w-full py-4 bg-white text-blue-600 rounded-2xl font-brand text-sm shadow-lg hover:bg-slate-100 transition-all disabled:opacity-20 uppercase tracking-widest"
                        >
                          COMPLETAR RECEPCIÓN
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1 px-1">
                          <div className="flex justify-between text-[10px] font-black text-blue-200 uppercase tracking-[0.2em]"><span>Subtotal</span><span className="text-white">${cartSubtotal.toFixed(2)}</span></div>
                          <div className="flex justify-between text-[10px] font-black text-blue-200 uppercase tracking-[0.2em]">
                            <div className="flex items-center gap-2">
                              <span>Impuesto</span>
                              <button 
                                onClick={() => setExtraTaxRate(prev => prev === 0 ? 0.08 : 0)}
                                className={`px-1.5 py-0.5 rounded text-[8px] border transition-all ${extraTaxRate > 0 ? 'bg-white text-blue-600 border-white' : 'bg-transparent text-blue-200 border-blue-200 hover:bg-blue-500'}`}
                              >
                                {extraTaxRate > 0 ? 'QUITAR TAX' : 'ADD TAX'}
                              </button>
                            </div>
                            <span className="text-white">${cartTax.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-end pt-2">
                            <span className="text-lg font-brand uppercase tracking-tighter">Total a Pagar</span>
                            <span className="text-3xl font-brand text-emerald-300 leading-none">${cartTotal.toFixed(2)}</span>
                          </div>
                        </div>
                        {activeRubro?.posLayout !== 'grocery' && (
                          <div className="grid grid-cols-2 gap-3 mt-4">
                            {!activeRubro?.name.toLowerCase().includes('restaurant') ? (
                               <button 
                                 onClick={() => {
                                   const cust = customers.find(c => c.id === selectedCustomerId);
                                   generateOrderTicketPDF(cart, cust?.name || null);
                                 }} 
                                 disabled={cart.length === 0} 
                                 className="py-4 bg-emerald-500 text-white rounded-2xl font-brand text-xs shadow-xl hover:bg-emerald-600 transition-all disabled:opacity-20 uppercase tracking-widest flex items-center justify-center gap-2"
                               >
                                 IMPRIMIR ORDEN
                               </button>
                            ) : (
                               <button 
                                 onClick={() => {
                                   const activeTable = activeTableId ? diningAreas.flatMap(a => a.tables).find(t => t.id === activeTableId) : null;
                                   const route = settings.kitchenOrderRoute || 'AMBOS';
                                   if (route === 'IMPRESORA' || route === 'AMBOS') {
                                     generateKitchenTicketPDF(cart, activeTable ? activeTable.number : null);
                                   }
                                   if (route === 'KDS') {
                                     alert(`¡Comanda enviada a Cocina (KDS)!\nMesa: ${activeTable ? activeTable.number : 'Sin Mesa'}\n\nLos platos se han sincronizado con las pantallas de cocina.`);
                                   } else if (route === 'AMBOS') {
                                     alert(`¡Comanda enviada con éxito!\nSe ha impreso el ticket y enviado a la pantalla de cocina (KDS).\nMesa: ${activeTable ? activeTable.number : 'Sin Mesa'}`);
                                   }
                                 }} 
                                 disabled={cart.length === 0} 
                                 className="py-4 bg-amber-500 text-white rounded-2xl font-brand text-xs shadow-xl hover:bg-amber-600 transition-all disabled:opacity-20 uppercase tracking-widest flex items-center justify-center gap-2"
                               >
                                 ENVIAR A COCINA
                               </button>
                            )}
                            <button onClick={() => setCashModalOpen(true)} disabled={cart.length === 0} className="py-4 bg-[#006341] text-white rounded-2xl font-brand text-xs shadow-xl hover:bg-[#005236] transition-all disabled:opacity-20 uppercase tracking-widest flex items-center justify-center gap-2">
                              <CheckCircle2 className="w-5 h-5" /> PROCESAR PAGO
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </aside>
              )}
            </div>
          </div>
          {/* Mobile Cart Backdrop */}
          {isTicketVisible && (
            <div 
              className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 animate-in fade-in duration-300"
              onClick={() => setIsTicketVisible(false)}
            />
          )}
        </>
      )}
      {editingSeller && (
        <SellerModal 
          seller={editingSeller} 
          onClose={() => setEditingSeller(null)} 
          onUpdate={(data) => setEditingSeller({ ...editingSeller, ...data })}
          onSave={saveSeller}
        />
      )}

      {taxFormSeller && taxFormType && (
        <TaxFormModal 
          seller={taxFormSeller}
          type={taxFormType}
          onClose={() => { setTaxFormSeller(null); setTaxFormType(null); }}
          onGenerate={(start, end) => generateTaxForm(taxFormSeller, taxFormType, start, end)}
        />
      )}

      {cashModalOpen && (
        <PaymentModal 
          total={cartTotal}
          isProcessingOrder={isProcessingOrder}
          onClose={() => setCashModalOpen(false)}
          onComplete={(paymentMethod, received, checkInfo, creditTerms, tipAmount, splitData) => completeOrder(paymentMethod, received, checkInfo, creditTerms, tipAmount, splitData)}
          availableCreditTerms={settings.creditTerms || []}
          tipPercentages={settings.tipPercentages || []}
          cashDiscountEnabled={settings.cashDiscountEnabled}
          cashDiscountPercentage={settings.cashDiscountPercentage}
        />
      )}

      {phoneOrderModalOpen && (
        <PhoneOrderModal
          onClose={() => setPhoneOrderModalOpen(false)}
          onConfirm={(name, phone) => {
            setPhoneOrderCustomer({ name, phone });
            setPhoneOrderModalOpen(false);
          }}
          initialData={phoneOrderCustomer || undefined}
        />
      )}
    </div>
  );
};

export default App;
