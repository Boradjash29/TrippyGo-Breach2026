import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { removeToast } from '../store/uiSlice';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

const ToastContainer = () => {
  const { toasts } = useSelector(state => state.ui);
  const dispatch = useDispatch();

  useEffect(() => {
    if (toasts.length > 0) {
      const timer = setTimeout(() => {
        dispatch(removeToast(toasts[0].id));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toasts, dispatch]);

  return (
    <div className="fixed bottom-12 left-12 z-[200] flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div 
          key={toast.id}
          className="pointer-events-auto min-w-[280px] max-w-sm bg-white border border-divider rounded-input shadow-subtle p-3 flex items-center gap-4 animate-in slide-in-from-left-8 fade-in duration-150"
        >
          <div className={`p-2 rounded-xl shrink-0 ${
            toast.type === 'success' ? 'bg-green-50 text-green-600' :
            toast.type === 'error' ? 'bg-red-50 text-red-600' :
            toast.type === 'warning' ? 'bg-yellow-50 text-yellow-600' :
            'bg-blue-50 text-blue-600'
          }`}>
            {toast.type === 'success' && <CheckCircle size={20} />}
            {toast.type === 'error' && <AlertCircle size={20} />}
            {toast.type === 'warning' && <AlertTriangle size={20} />}
            {toast.type === 'info' && <Info size={20} />}
          </div>
          
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-medium text-neutral-900">{toast.message}</p>
          </div>

          <button 
            onClick={() => dispatch(removeToast(toast.id))}
            className="p-1 text-neutral-400 hover:text-neutral-900 transition-all"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
