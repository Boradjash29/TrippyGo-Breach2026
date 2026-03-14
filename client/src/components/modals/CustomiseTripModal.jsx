// client/src/components/modals/CustomiseTripModal.jsx  — COMPLETE REPLACEMENT
// What changed: now calls /api/model/refine instead of /api/ai/refine

import React, { useState } from 'react';
import { Sparkles, Loader2, Send, Check, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { replaceTrip } from '../../store/tripSlice';
import { addToast } from '../../store/uiSlice';
import API from '../../services/api';

const QUICK_PROMPTS = [
  'Make it more relaxing',
  'Add adventure activities',
  'Reduce the budget',
  'Add local food spots',
  'More cultural activities',
  'Add a beach day',
];

const CustomiseTripModal = ({ onClose }) => {
  const dispatch = useDispatch();
  const { currentTrip } = useSelector(s => s.trip);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [refined, setRefined] = useState(null);
  const [modelDown, setModelDown] = useState(false);

  const handleRefine = async (e) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    if (!currentTrip?.id) {
      dispatch(addToast({ type: 'error', message: 'No active trip to refine' }));
      return;
    }

    setIsLoading(true);
    setModelDown(false);
    setRefined(null);

    try {
      // Now calls /api/model/refine (FastAPI) instead of /api/ai/refine
      const res = await API.post('/model/refine', {
        tripId: currentTrip.id,
        instruction: input.trim(),
      });
      setRefined(res.data);
    } catch (err) {
      if (err?.response?.status === 502) {
        setModelDown(true);
        dispatch(addToast({ type: 'error', message: 'FastAPI model not running on port 8000' }));
      } else {
        dispatch(addToast({ type: 'error', message: 'Failed to refine trip. Try again.' }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!refined) return;
    dispatch(replaceTrip(refined));
    dispatch(addToast({ type: 'success', message: '✅ Trip updated!' }));
    onClose();
  };

  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-50 p-2.5 rounded-2xl">
          <Sparkles className="text-blue-600" size={24} />
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Customise your trip</h2>
      </div>

      {/* Model down warning */}
      {modelDown && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700 mb-4">
          ⚠️ FastAPI not reachable. Run: <code className="bg-amber-100 px-1 rounded">uvicorn main:app --port 8000 --reload</code>
        </div>
      )}

      {/* Refined preview */}
      {refined && !isLoading && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Check size={16} className="text-green-600" />
            <p className="text-sm font-bold text-green-800">AI refined your trip — preview below</p>
          </div>
          <div className="space-y-1 mb-4">
            {(refined.days || []).slice(0, 3).map(day => (
              <div key={day.id || day.dayNumber} className="text-xs text-green-800 bg-green-100 rounded-lg px-3 py-1.5">
                <span className="font-bold">Day {day.dayNumber}:</span> {day.theme} ({day.items?.length || 0} items)
              </div>
            ))}
            {(refined.days || []).length > 3 && (
              <p className="text-xs text-green-600 pl-3">+ {refined.days.length - 3} more days</p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setRefined(null); setInput(''); }}
              className="flex-1 flex items-center justify-center gap-1.5 bg-white border border-green-200 text-green-700 py-2 rounded-xl text-xs font-bold hover:bg-green-50 transition-all"
            >
              <X size={13} /> Try Again
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl text-xs font-bold transition-all"
            >
              <Check size={13} /> Apply Changes
            </button>
          </div>
        </div>
      )}

      {/* Input area — only shown before preview */}
      {!refined && (
        <>
          <p className="text-slate-500 text-sm mb-4 leading-relaxed">
            Tell me what you'd like to change. You can say things like "Make it more budget friendly", "Add more museums", or "I want a more relaxed pace".
          </p>

          {/* Quick prompt chips */}
          <div className="flex flex-wrap gap-2 mb-4">
            {QUICK_PROMPTS.map(p => (
              <button
                key={p}
                onClick={() => setInput(p)}
                className="text-xs bg-slate-50 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-full hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 transition-all"
              >
                {p}
              </button>
            ))}
          </div>

          <form onSubmit={handleRefine} className="space-y-4">
            <textarea 
              autoFocus
              placeholder="e.g. Add more vegan food spots in Day 2"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full min-h-[120px] bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all resize-none"
            />

            <div className="flex gap-3">
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 rounded-2xl text-sm font-bold transition-all"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={!input.trim() || isLoading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-70 text-white py-3 rounded-2xl text-sm font-bold transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={18} /> : (
                  <>
                    <Send size={18} />
                    Refine with AI
                  </>
                )}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};

export default CustomiseTripModal;
