import { motion } from 'framer-motion';

function GlassCard({ children, className = '', hover = true, delay = 0, ...props }) {
  return (
    <motion.div
      className={`rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl shadow-xl ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: 'easeOut' }}
      whileHover={hover ? {
        scale: 1.02,
        borderColor: 'rgba(255,255,255,0.2)',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
      } : undefined}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export default GlassCard;
