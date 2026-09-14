import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

const AdvancedHUDFrame = ({ children, title, subTitle, status = 'ONLINE', className = "" }) => {
  // Generate random hex telemetry for the HUD edges
  const telemetry = useMemo(() => {
    return Array.from({ length: 4 }).map(() => 
      '0x' + Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0')
    );
  }, []);

  return (
    <motion.div
      drag
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`glass-v2 relative p-5 ${className}`}
      style={{
        clipPath: 'polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 15px 100%, 0 calc(100% - 15px))',
        cursor: 'grab'
      }}
      whileDrag={{ cursor: 'grabbing', zIndex: 50, scale: 1.02 }}
    >
      {/* Corner Brackets */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#00ffe1] opacity-70 pointer-events-none" />
      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00ffe1] opacity-70 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00ffe1] opacity-70 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#00ffe1] opacity-70 pointer-events-none" />

      {/* Decorative Scanline */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-cyan-400 opacity-20 animate-[scanline_4s_linear_infinite]" />

      {/* Header */}
      {(title || subTitle) && (
        <div className="flex justify-between items-start mb-4 border-b border-cyan-900/50 pb-2">
          <div>
            {title && <h3 className="sci-fi-text text-[0.7rem] font-bold text-white tracking-widest">{title}</h3>}
            {subTitle && <p className="mono-text text-[0.55rem] text-cyan-400/60 uppercase">{subTitle}</p>}
          </div>
          <div className="text-right">
            <span className="mono-text text-[0.5rem] px-2 py-0.5 border border-cyan-500/30 rounded text-cyan-400">
              {status}
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10">
        {children}
      </div>

      {/* Side Telemetry (Decorative) */}
      <div className="absolute -left-1 top-1/2 -translate-y-1/2 flex flex-col gap-4">
        {telemetry.slice(0, 2).map((hex, i) => (
          <div key={i} className="mono-text text-[0.4rem] rotate-90 text-cyan-500/30 whitespace-nowrap">
            {hex}
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default AdvancedHUDFrame;
