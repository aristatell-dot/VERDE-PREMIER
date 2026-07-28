
import { Product, Category, Seller, Vendor, ModifierGroup } from './types';

export const INITIAL_SELLERS: Seller[] = [
  { id: 's1', name: 'Vendedor General', code: 'CAS', active: true, color: '#64748b' },
  { id: 's2', name: 'Juan Pérez', code: 'V01', active: true, color: '#3b82f6' },
  { id: 's3', name: 'María García', code: 'V02', active: true, color: '#ec4899' }
];

export const INITIAL_VENDORS: Vendor[] = [
  { id: 'v1', name: 'Distribuidora Farmacéutica S.A.', contactName: 'Carlos Ruiz', email: 'ventas@distrifarma.com', phone: '555-0101', address: 'Av. Industrial 123', city: 'Ciudad de México', state: 'CDMX', zipCode: '01000', taxId: 'DFSA800101ABC', color: '#3b82f6' },
  { id: 'v2', name: 'Suministros Médicos Globales', contactName: 'Ana López', email: 'alopez@sumimed.com', phone: '555-0202', address: 'Calle Comercio 456', city: 'Guadalajara', state: 'Jalisco', zipCode: '44100', taxId: 'SMG900505XYZ', color: '#10b981' },
  { id: 'v3', name: 'Laboratorios Salud Vital', contactName: 'Pedro Gómez', email: 'pedro.gomez@saludvital.mx', phone: '555-0303', address: 'Paseo de la Reforma 789', city: 'Monterrey', state: 'Nuevo León', zipCode: '64000', taxId: 'LSV850202HJK', color: '#f59e0b' }
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Medicamentos', taxRate: 0.07, color: '#ef4444', rubroId: '1' },
  { id: 'c2', name: 'Primeros Auxilios', taxRate: 0.105, color: '#f97316', rubroId: '1' },
  { id: 'c3', name: 'Cuidado Personal', taxRate: 0.07, color: '#ec4899', rubroId: '1' },
  { id: 'c4', name: 'Suplementos', taxRate: 0.105, color: '#84cc16', rubroId: '1' },
  { id: 'c5', name: 'General', taxRate: 0.07, color: '#64748b', rubroId: '1' },
  { id: 'c6', name: 'Bebidas', taxRate: 0.07, color: '#0ea5e9', rubroId: '2' },
  { id: 'c7', name: 'Entradas', taxRate: 0.07, color: '#f59e0b', rubroId: '2' },
  { id: 'c8', name: 'Platos Fuertes', taxRate: 0.07, color: '#ef4444', rubroId: '2' },
  { id: 'c9', name: 'Postres', taxRate: 0.07, color: '#ec4899', rubroId: '2' }
];

export const INITIAL_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'g1',
    name: 'Presentación',
    minSelection: 1,
    maxSelection: 1,
    modifiers: [
      { id: 'm1', name: 'Caja 10 tabletas', price: 0.00 },
      { id: 'm2', name: 'Caja 20 tabletas', price: 4.00 }
    ]
  },
  {
    id: 'g2',
    name: 'Sabor',
    minSelection: 0,
    maxSelection: 1,
    modifiers: [
      { id: 'm3', name: 'Cereza', price: 0.00 },
      { id: 'm4', name: 'Miel', price: 0.50 }
    ]
  },
  {
    id: 'g3',
    name: 'Tipo de Piel',
    minSelection: 1,
    maxSelection: 1,
    modifiers: [
      { id: 'm5', name: 'Piel Seca', price: 0.00 },
      { id: 'm6', name: 'Piel Grasa', price: 0.00 },
      { id: 'm7', name: 'Piel Sensible', price: 2.00 }
    ]
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Paracetamol 500mg',
    price: 5.75,
    cost: 0,
    category: 'Analgésicos',
    description: 'Analgésico y antipirético para el alivio del dolor y la fiebre.',
    imageUrl: 'https://images.unsplash.com/photo-1550572017-ed2001587ff9?auto=format&fit=crop&w=300&q=80',
    color: '#ef4444',
    modifierGroups: [],
    stock: 500,
    reorderThreshold: 50,
    sku: 'PRC-500-02',
    batch: 'LOT2024-B2',
    expirationDate: '2026-06-30',
    activeIngredient: 'Paracetamol',
    laboratory: 'Genéricos S.A.',
    unit: 'box',
    discountPercentage: 0
  },
  {
    id: '6',
    name: 'Amoxicilina 500mg',
    price: 12.5,
    cost: 0,
    category: 'Antibióticos',
    description: 'Antibiótico de amplio espectro.',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=300&q=80',
    color: '#ef4444',
    modifierGroups: [],
    stock: 150,
    reorderThreshold: 15,
    sku: 'AMX-500-01',
    batch: 'LOT2024-A1',
    expirationDate: '2025-12-31',
    activeIngredient: 'Amoxicilina',
    laboratory: 'FarmaCorp',
    unit: 'box',
    discountPercentage: 0
  },
  {
    id: '2',
    name: 'Jarabe para la Tos',
    price: 12.00,
    cost: 5.50,
    category: 'Medicamentos',
    description: 'Expectorante para el alivio de la tos seca y con flemas.',
    imageUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbbb88?auto=format&fit=crop&w=400&q=80',
    color: '#ef4444',
    modifierGroups: [
      {
        id: 'g2',
        name: 'Sabor',
        minSelection: 0,
        maxSelection: 1,
        modifiers: [
          { id: 'm3', name: 'Cereza', price: 0.00 },
          { id: 'm4', name: 'Miel', price: 0.50 }
        ]
      }
    ],
    stock: 50,
    reorderThreshold: 10,
    sku: 'JRT-001',
    batch: 'LOT2024-C3',
    expirationDate: '2026-12-31',
    activeIngredient: 'Desconocido',
    laboratory: 'Genéricos S.A.',
    unit: 'bottle',
    discountPercentage: 0
  },
  {
    id: '3',
    name: 'Alcohol Etílico 70%',
    price: 3.25,
    cost: 1.20,
    category: 'Primeros Auxilios',
    description: 'Antiséptico de uso externo para desinfección de la piel.',
    imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80',
    color: '#f97316',
    modifierGroups: [],
    stock: 200,
    reorderThreshold: 50,
    sku: 'ALC-70-001',
    batch: 'LOT2024-D4',
    expirationDate: '2027-01-01',
    activeIngredient: 'Alcohol Etílico',
    laboratory: 'FarmaCorp',
    unit: 'bottle',
    discountPercentage: 0
  },
  {
    id: '4',
    name: 'Protector Solar FPS 50+',
    price: 25.99,
    cost: 14.00,
    category: 'Cuidado Personal',
    description: 'Protección alta contra rayos UVA y UVB, resistente al agua.',
    imageUrl: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=400&q=80',
    color: '#ec4899',
    modifierGroups: [
      {
        id: 'g3',
        name: 'Tipo de Piel',
        minSelection: 1,
        maxSelection: 1,
        modifiers: [
          { id: 'm5', name: 'Piel Seca', price: 0.00 },
          { id: 'm6', name: 'Piel Grasa', price: 0.00 },
          { id: 'm7', name: 'Piel Sensible', price: 2.00 }
        ]
      }
    ],
    stock: 30,
    reorderThreshold: 5,
    sku: 'SUN-50-001',
    batch: 'LOT2024-E5',
    expirationDate: '2026-08-30',
    activeIngredient: 'Desconocido',
    laboratory: 'Genéricos S.A.',
    unit: 'tube',
    discountPercentage: 0
  },
  {
    id: '5',
    name: 'Multivitamínico A-Z',
    price: 18.50,
    cost: 9.00,
    category: 'Suplementos',
    description: 'Suplemento alimenticio con vitaminas y minerales esenciales.',
    imageUrl: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=400&q=80',
    color: '#84cc16',
    modifierGroups: [],
    stock: 40,
    reorderThreshold: 8,
    sku: 'MUL-AZ-001',
    batch: 'LOT2024-F6',
    expirationDate: '2026-10-15',
    activeIngredient: 'Multivitamínico',
    laboratory: 'Salud Vital',
    unit: 'bottle',
    discountPercentage: 0
  },
  {
    id: '6',
    name: 'Kit de Primeros Auxilios',
    price: 35.00,
    cost: 18.00,
    category: 'Primeros Auxilios',
    description: 'Kit completo con vendajes, antisépticos y herramientas básicas.',
    imageUrl: 'https://images.unsplash.com/photo-1603398938378-e54eab446ddd?auto=format&fit=crop&w=400&q=80',
    color: '#ef4444',
    modifierGroups: [],
    stock: 15,
    reorderThreshold: 5,
    sku: 'AID-002',
    batch: 'K-101',
    expirationDate: '2028-01-01',
    activeIngredient: 'Varios',
    laboratory: 'RedCross',
    unit: 'Estuche',
    discountPercentage: 0
  },
  {
    id: '7',
    name: 'Vitaminas para Niños',
    price: 15.50,
    cost: 7.00,
    category: 'Suplementos',
    description: 'Gomitas masticables con sabor a frutas para el crecimiento infantil.',
    imageUrl: 'https://images.unsplash.com/photo-1550572017-ed2001587ff9?auto=format&fit=crop&w=400&q=80',
    color: '#f59e0b',
    modifierGroups: [],
    stock: 50,
    reorderThreshold: 15,
    sku: 'SUPP-002',
    batch: 'G-202',
    expirationDate: '2025-10-15',
    activeIngredient: 'Multivitamínico',
    laboratory: 'KidsHealth',
    unit: 'Frasco 90 gomitas',
    discountPercentage: 5
  },
  {
    id: 'r1',
    name: 'Hamburguesa Clásica',
    price: 12.50,
    cost: 4.50,
    category: 'Platos Fuertes',
    description: 'Hamburguesa de res con queso, lechuga y tomate.',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80',
    color: '#ef4444',
    modifierGroups: [
      { id: 'g2', name: 'Término de Carne', minSelection: 1, maxSelection: 1, modifiers: [{ id: 'm4', name: 'Bien Cocido', price: 0 }, { id: 'm5', name: 'Término Medio', price: 0 }, { id: 'm6', name: 'A Punto', price: 0 }] }
    ],
    stock: 100,
    reorderThreshold: 10,
    sku: 'REST-HMB-01',
    batch: '',
    expirationDate: '',
    activeIngredient: '',
    laboratory: '',
    unit: 'Plato',
    discountPercentage: 0
  },
  {
    id: 'r2',
    name: 'Coca Cola 500ml',
    price: 2.50,
    cost: 1.00,
    category: 'Bebidas',
    description: 'Refresco de cola.',
    imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    color: '#0ea5e9',
    modifierGroups: [],
    stock: 200,
    reorderThreshold: 20,
    sku: 'REST-BEB-01',
    batch: '',
    expirationDate: '',
    activeIngredient: '',
    laboratory: '',
    unit: 'Botella',
    discountPercentage: 0
  }
];

export const CATEGORIES = ['Todos', 'Medicamentos', 'Primeros Auxilios', 'Cuidado Personal', 'Suplementos', 'General'];
