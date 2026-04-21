
import React from 'react';

interface ErrorDisplayProps {
  message?: string;
  onBack?: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message = "Erreur d'affichage : Cette page est en cours de maintenance ou n'existe pas encore.", onBack }) => {
  return (
    <div className="flex flex-col items-center justify-center py-32 px-4 text-center">
      <div className="w-24 h-24 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-8 animate-bounce">
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Oups ! Quelque chose manque.</h2>
      <p className="text-slate-500 max-w-md mx-auto mb-10 leading-relaxed font-medium">
        {message}
      </p>
      {onBack && (
        <button 
          onClick={onBack}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all transform hover:scale-105"
        >
          Retourner à l'accueil
        </button>
      )}
    </div>
  );
};

export default ErrorDisplay;
