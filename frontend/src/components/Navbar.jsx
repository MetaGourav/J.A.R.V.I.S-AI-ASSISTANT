import React from 'react';
import { Settings, Shield, Power, Activity, Cpu } from 'lucide-react';
import { motion } from 'framer-motion';

const Navbar = ({ onOpenSettings, onInitialize, isInitialized }) => {
  return (
    <nav className="navbar" style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '70px',
      background: 'rgba(5, 10, 20, 0.4)', backdropFilter: 'blur(10px)',
      borderBottom: '1px solid rgba(0, 255, 225, 0.1)', zIndex: 1000,
      display: 'flex', alignItems: 'center', padding: '0 30px'
    }}>
      <div className="navbar-container" style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="navbar-logo sci-fi-text" style={{ fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Shield size={20} color="#00ffe1" />
          J.A.R.V.I.S
        </div>
        
        <div style={{ display: 'flex', gap: '60px' }}>
          {['DIAGNOSTICS', 'PROTOCOLS', 'UPLINK'].map((item) => (
            <div key={item} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: 0.8 }}
                 onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                 onMouseLeave={(e) => e.currentTarget.style.opacity = 0.8}>
              <span className="sci-fi-text" style={{ fontSize: '0.75rem', color: '#00ffe1', letterSpacing: '4px', textShadow: '0 0 10px rgba(0,255,225,0.4)' }}>{item}</span>
              <div style={{ width: '80%', height: 2, background: 'rgba(0,255,225,0.5)', marginTop: '4px', transition: 'all 0.3s ease' }} />
            </div>
          ))}
        </div>

        <div className="navbar-actions" style={{ display: 'flex', gap: '15px' }}>
          <motion.div 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onOpenSettings}
            style={{ cursor: 'pointer', padding: '8px', borderRadius: '50%', background: 'rgba(0, 255, 225, 0.1)', border: '1px solid rgba(0, 255, 225, 0.2)' }}
          >
            <Settings size={18} color="#00ffe1" />
          </motion.div>
          
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => !isInitialized && onInitialize()}
            className="sci-fi-text"
            style={{
              padding: '8px 20px', fontSize: '0.7rem', color: '#fff',
              background: isInitialized ? 'rgba(34, 197, 94, 0.1)' : 'rgba(0, 255, 225, 0.1)',
              border: `1px solid ${isInitialized ? '#22c55e' : '#00ffe1'}`,
              borderRadius: '4px', cursor: isInitialized ? 'default' : 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}
          >
            <Power size={14} color={isInitialized ? '#22c55e' : '#00ffe1'} />
            {isInitialized ? 'ACTIVE' : 'INITIALIZE'}
          </motion.button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
