import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { closeModal } from '../store/uiSlice';
import { X } from 'lucide-react';
import CustomiseTripModal from './modals/CustomiseTripModal';
import AddActivityModal from './modals/AddActivityModal';
import AddExpenseModal from './modals/AddExpenseModal';
// import InviteTripmatesModal from './modals/InviteTripmatesModal';
// ... etc

const ModalContainer = () => {
  const { modals } = useSelector(state => state.ui);
  const dispatch = useDispatch();

  const activeModal = Object.entries(modals).find(([_, isOpen]) => !!isOpen);
  if (!activeModal) return null;

  const [modalName, modalData] = activeModal;

  const handleClose = () => {
    dispatch(closeModal(modalName));
  };

  const renderModalContent = () => {
    switch (modalName) {
      case 'customiseTrip':
        return <CustomiseTripModal data={modalData} onClose={handleClose} />;
      case 'addActivity':
        return <AddActivityModal data={modalData} onClose={handleClose} />;
      case 'addExpense':
        return <AddExpenseModal data={modalData} onClose={handleClose} />;
      // case 'inviteTripmates':
      //   return <InviteTripmatesModal data={modalData} onClose={handleClose} />;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-12 lg:pt-32">
      {/* BACKDROP */}
      <div 
        className="absolute inset-0 bg-neutral-900/5 backdrop-blur-[2px] animate-in fade-in duration-200"
        onClick={handleClose}
      />
      
      {/* MODAL WRAPPER */}
      <div className="relative z-10 w-full max-w-md bg-white border border-divider rounded-card shadow-subtle overflow-hidden animate-in slide-in-from-top-4 fade-in duration-200">
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-neutral-900 transition-all"
        >
          <X size={18} strokeWidth={1.5} />
        </button>
        {renderModalContent()}
      </div>
    </div>
  );
};

export default ModalContainer;
