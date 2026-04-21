
import React from 'react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  title: string;
  completionPercentage: number;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, totalSteps, title, completionPercentage }) => {
  return (
    <div className="space-y-4 px-6 pt-12">
      <div className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">
            Étape 0{currentStep} / 0{totalSteps}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Complété à {completionPercentage}%
        </span>
      </div>
      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary rounded-full shadow-[0_0_10px_rgba(37,99,235,0.5)] transition-all duration-500"
          style={{ width: `${completionPercentage}%` }}
        />
      </div>
    </div>
  );
};

export default StepIndicator;
