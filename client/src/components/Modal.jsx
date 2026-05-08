import { useEffect } from 'react';

const Modal = ({ open, onClose, title = 'Modal', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-lg border border-gray-100 w-full max-w-5xl overflow-hidden">
        <div className="p-5 flex justify-between items-center bg-primary text-white">
          <div className="font-black">{title}</div>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="cursor-pointer p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="p-10 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;

