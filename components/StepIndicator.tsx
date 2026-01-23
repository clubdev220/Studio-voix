import React from 'react';
import { Check } from 'lucide-react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  labels: string[];
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, totalSteps, labels }) => {
  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-slate-200 -z-10 rounded-full"></div>
        <div 
          className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1 bg-amber-500 -z-10 transition-all duration-500 rounded-full"
          style={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}
        ></div>
        
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNum = index + 1;
          const isCompleted = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;

          return (
            <div key={index} className="flex flex-col items-center">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-300 bg-white
                  ${isCompleted ? 'border-amber-500 bg-amber-500 text-white' : 
                    isCurrent ? 'border-amber-500 text-amber-600' : 'border-slate-200 text-slate-300'}
                `}
              >
                {isCompleted ? <Check size={20} /> : <span className="font-bold text-sm">{stepNum}</span>}
              </div>
              <span className={`mt-2 text-xs font-medium hidden md:block ${isCurrent ? 'text-amber-600' : 'text-slate-400'}`}>
                {labels[index]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StepIndicator;