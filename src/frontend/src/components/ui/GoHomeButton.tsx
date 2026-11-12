// frontend/src/components/ui/GoHomeButton.tsx
'use client';

export default function GoHomeButton() {
  const handleBack = () => {
    // Check if there is a previous page in the browser's history stack
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back(); 
    } else {
      window.location.href = '/'; 
    }
  };

  return (
    <button
      onClick={handleBack}
      className="inline-block px-6 py-3 bg-primary hover:bg-primary-hover text-txt-inverse font-semibold rounded-full shadow-sm transition-all duration-200 active:scale-[0.98] cursor-pointer"
    >
      Go back
    </button>
  );
}