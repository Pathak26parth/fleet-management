import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Truck, Users, Route, Wrench,
  DollarSign, BarChart3, LogOut, Shield, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useState } from 'react';
import useAuthStore from '@/store/authStore';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: null },
  { path: '/vehicles', icon: Truck, label: 'Vehicles', roles: null },
  { path: '/drivers', icon: Users, label: 'Drivers', roles: null },
  { path: '/trips', icon: Route, label: 'Trips', roles: null },
  { path: '/maintenance', icon: Wrench, label: 'Maintenance', roles: ['admin', 'fleet_manager'] },
  { path: '/expenses', icon: DollarSign, label: 'Expenses', roles: ['admin', 'fleet_manager', 'financial_analyst'] },
  { path: '/analytics', icon: BarChart3, label: 'Analytics', roles: null },
];

function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout, hasRole } = useAuthStore();

  const filteredNav = navItems.filter(item => !item.roles || hasRole(item.roles));

  return (
    <motion.aside
      className="fixed left-0 top-0 h-screen z-40 border-r border-white/10 bg-slate-900/80 backdrop-blur-xl flex flex-col"
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-4 border-b border-white/10 h-16">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0">
          <Truck size={20} className="text-white" />
        </div>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="overflow-hidden"
          >
            <h1 className="text-base font-bold text-white whitespace-nowrap">FleetOps</h1>
            <p className="text-xs text-slate-400 whitespace-nowrap">Management System</p>
          </motion.div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon size={20} className="flex-shrink-0" />
            {!collapsed && (
              <span className="whitespace-nowrap">{item.label}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="border-t border-white/10 p-3">
        {!collapsed && user && (
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-white truncate">{user.first_name} {user.last_name}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <Shield size={12} className="text-slate-500" />
              <p className="text-xs text-slate-500 capitalize">{user.role?.replace('_', ' ')}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
        >
          <LogOut size={20} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </motion.aside>
  );
}

export default Sidebar;
