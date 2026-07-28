
import * as React from 'react';
import { X } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  render() {
    if ((this as any).state.hasError) {
      let errorMessage = 'Ha ocurrido un error inesperado.';
      let errorDetails = '';
      
      try {
        if ((this as any).state.error) {
          const parsed = JSON.parse((this as any).state.error.message);
          if (parsed.error && parsed.operationType) {
            errorMessage = `Error de Firestore (${parsed.operationType}): ${parsed.error}`;
            errorDetails = JSON.stringify(parsed, null, 2);
          }
        }
      } catch (e) {
        errorMessage = (this as any).state.error?.message || errorMessage;
      }

      return (
        <div className="fixed inset-0 bg-slate-100 flex items-center justify-center p-4 z-[9999]">
          <div className="bg-white rounded-[2rem] shadow-2xl p-8 max-w-2xl w-full border border-red-100">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-6">
              <span className="text-3xl">⚠️</span>
            </div>
            <h2 className="text-2xl font-brand text-slate-900 mb-4 uppercase tracking-tighter">Algo salió mal</h2>
            <p className="text-slate-600 mb-6 font-medium">{errorMessage}</p>
            
            {errorDetails && (
              <div className="mb-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Detalles Técnicos</p>
                <pre className="bg-slate-50 p-4 rounded-xl text-[10px] font-mono text-slate-500 overflow-auto max-h-40 border border-slate-100">
                  {errorDetails}
                </pre>
              </div>
            )}
            
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-brand text-sm shadow-xl hover:bg-blue-700 transition-all uppercase tracking-widest"
            >
              REINTENTAR / RECARGAR
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
