
export interface Modifier {
  id: string;
  name: string;
  price: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  minSelection: number;
  maxSelection: number; // 1 for radio (single select), >1 for checkbox
  modifiers: Modifier[];
}

export interface TaxDetail {
  id: string;
  name: string;
  rate: number;
}

export interface Category {
  id: string;
  name: string;
  rubroId?: string;
  taxRate: number; // e.g., 0.07 for 7% (legacy/total)
  taxes?: TaxDetail[];
  color?: string;
  isStarred?: boolean;
}

export interface Product {
  id: string;
  name: string;
  barcode?: string;
  price: number;
  cost: number;
  category: string;
  rubroId?: string;
  description: string;
  imageUrl: string;
  color?: string;
  modifierGroups: ModifierGroup[];
  stock: number;
  reorderThreshold: number;
  sku: string;
  batch: string;
  expirationDate: string;
  activeIngredient: string;
  laboratory: string;
  unit: string;
  discountPercentage: number;
  serialImei?: string; // specific serial if tracking uniquely in catalog
  isSerialized?: boolean; // whether this product should prompt for serials in cart and not be grouped
  availableSerials?: string[]; // list of serial numbers in stock
  updatedAt?: string;
}

export interface CartItem extends Product {
  cartId: string;
  selectedModifiers: Modifier[];
  quantity: number;
  seatId?: string;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  businessName?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  federalTaxNumber?: string;
  stateTaxNumber?: string;
  managerName?: string;
  managerPhone?: string;
  managerMobile?: string;
  assignedSellerId?: string;
  createdAt: number;
}

export interface Seller {
  id: string;
  name: string;
  surname?: string;
  code: string; // e.g., "CAS", "V01"
  email?: string;
  pin?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  ssn?: string;
  ein?: string;
  taxId?: string; // SSN or EIN (legacy/generic)
  color?: string;
  active: boolean;
  commissionRate?: number;
}

export interface Vendor {
  id: string;
  name: string;
  contactName?: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  taxId?: string; // SSN or EIN
  color?: string;
}

export interface InventoryItem {
  productId: string;
  quantity: number;
  cost: number;
  price: number;
  serialImei?: string;
}

export interface InventoryTransaction {
  id: string;
  vendorId?: string;
  date: string;
  timestamp?: number;
  items: InventoryItem[];
  totalCost: number;
  invoiceNumber: string;
  paymentMethod?: 'cash' | 'check';
  checkNumber?: string;
  type: 'receiving' | 'adjustment' | 'sale';
  status: 'completed' | 'pending';
}

export interface PreOrder {
  id: string;
  vendorId: string;
  date: string;
  items: InventoryItem[];
  totalEstimatedCost: number;
  status: 'draft' | 'sent' | 'received';
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'completed' | 'cancelled';
  timestamp: number;
  paymentMethod: 'cash' | 'card' | 'check' | 'split';
  customerId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  sellerId?: string | null;
  amountReceived?: number | null;
  change?: number | null;
  checkInfo?: {
    number: string;
    date: string;
    photoUrl?: string;
  } | null;
  creditTerms?: string | null;
  tipAmount?: number;
  splitData?: {
    cash: number;
    card: number;
  } | null;
  tableNumber?: string | null;
  seatNames?: Record<string, string>;
}

export interface BusinessProfile {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  logoUrl?: string;
}

export interface TaxDefinition {
  id: string;
  name: string;
  rate: number;
}

export interface Rubro {
  id: string;
  name: string;
  fieldVisibility: { [key: string]: boolean };
  printFormat?: 'thermal' | 'a4';
  hasTables?: boolean;
  hasConsole?: boolean;
  posLayout?: 'standard' | 'floating' | 'grocery';
  sellerLabel?: string;
}

export interface Table {
  id: string;
  number: string;
  status: 'available' | 'occupied' | 'reserved' | 'dirty';
  capacity: number;
  currentOrderId?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  shape?: 'square' | 'rectangle' | 'circle' | 'oval';
  linkedTableIds?: string[];
  seats?: number;
  sellerId?: string;
}

export interface DiningArea {
  id: string;
  name: string;
  tables: Table[];
}

export interface Settings {
  id: 'global';
  creditTerms: string[];
  businessProfiles: BusinessProfile[];
  productColumnVisibility?: { [key: string]: boolean };
  rubros?: Rubro[];
  activeRubroId?: string;
  taxes?: TaxDefinition[];
  tipPercentages?: number[];
  cashDiscountEnabled?: boolean;
  cashDiscountPercentage?: number;
  kitchenOrderRoute?: 'IMPRESORA' | 'KDS' | 'AMBOS';
}

export interface ClientSubscription {
  id: string; // The store ID
  activationKey: string;
  name: string;
  email: string;
  features: {
    inventory: boolean;
    tables: boolean;
    reports: boolean;
    pos: boolean;
    admin: boolean;
  };
  permissions: {
    maxUsers: number;
    maxProducts: number;
  };
  status: 'active' | 'suspended' | 'pending';
  createdAt: number;
}

export type ViewMode = 'kiosk' | 'pos' | 'admin' | 'inventory_receiving' | 'superadmin' | 'activation';
export type CatalogViewMode = 'grid' | 'list';
export type AdminTab = 'dashboard' | 'products' | 'categories' | 'groups' | 'orders' | 'customers' | 'sellers' | 'vendors' | 'inventory' | 'preorders' | 'reports' | 'settings' | 'rubros' | 'subscriptions' | 'devices';

export interface FeatureCardConfig {
  id: string;
  icon: string;
  title: string;
  desc: string;
  color?: string;
}

export interface BrandingConfig {
  companyName: string;
  supportWhatsapp: string;
  supportEmail: string;
  termsLink: string;
  privacyLink: string;
  accentColor: string;
  heroBadge: string;
  heroTitle1: string;
  heroTitleHighlighted: string;
  heroSubtitle: string;
  multimediaType: 'image' | 'carousel' | 'video';
  multimediaWidth: number;
  hideInfoLegend: boolean;
  multimediaUrl: string;
  captionTitle: string;
  captionDesc: string;
  galleryImages: string[];
  features: FeatureCardConfig[];
}
