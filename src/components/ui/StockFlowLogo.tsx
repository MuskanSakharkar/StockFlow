import React from 'react';

interface StockFlowLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const StockFlowLogo: React.FC<StockFlowLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-7 h-7 sm:w-8 sm:h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  };

  const textSizes = {
    sm: 'text-base sm:text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-3xl',
  };

  return (
    <div className={`flex items-center gap-2 sm:gap-2.5 select-none shrink-0 ${className}`}>
      {/* Official StockFlow App Icon */}
      <div
        className={`${iconSizes[size]} aspect-square relative shrink-0 flex items-center justify-center rounded-xl overflow-hidden shadow-xs transition-transform hover:scale-105`}
      >
        <img
          src="/icon.png"
          alt="StockFlow"
          className="w-full h-full object-contain rounded-xl"
          referrerPolicy="no-referrer"
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-none min-w-0">
          <div className={`font-extrabold tracking-tight text-slate-900 dark:text-white ${textSizes[size]}`}>
            <span>STOCK</span>
            <span className="text-blue-600 dark:text-blue-400">FLOW</span>
          </div>
          <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
            Business OS &bull; POS
          </span>
        </div>
      )}
    </div>
  );
};

