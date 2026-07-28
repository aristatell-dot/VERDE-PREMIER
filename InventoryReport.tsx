import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Product } from './types';

interface InventoryReportProps {
  products: Product[];
}

export const InventoryReport: React.FC<InventoryReportProps> = ({ products }) => {
  const [dateRange, setDateRange] = useState('all');

  const inventoryValue = useMemo(() => {
    return products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
  }, [products]);

  const chartData = useMemo(() => {
    // This is a placeholder for growth/decline data.
    // In a real app, you would fetch historical inventory data.
    return [
      { name: 'Ene', value: inventoryValue * 0.8 },
      { name: 'Feb', value: inventoryValue * 0.9 },
      { name: 'Mar', value: inventoryValue },
    ];
  }, [inventoryValue]);

  return (
    <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200/50 space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-brand text-slate-900 uppercase tracking-tighter">Reporte de Inventario</h2>
        <select className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 font-bold" value={dateRange} onChange={e => setDateRange(e.target.value)}>
          <option value="all">Todo el tiempo</option>
          <option value="30d">Últimos 30 días</option>
        </select>
      </div>
      <div className="text-4xl font-black text-[#006341]">${inventoryValue.toFixed(2)} <span className="text-sm font-bold text-slate-400">Valor Total</span></div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" fill="#006341" name="Valor Inventario" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
