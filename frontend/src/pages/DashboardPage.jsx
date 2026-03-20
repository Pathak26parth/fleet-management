import { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Truck, Users, Route, Wrench, DollarSign, Package,
  TrendingUp, AlertTriangle, CheckCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import useDashboardStore from '@/store/dashboardStore';
import { PageLoader } from '@/components/ui/loading';
import { getSocket } from '@/services/socket';

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function KPICard({ icon: Icon, label, value, trend, color, delay }) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="relative overflow-hidden group hover:border-white/20 transition-all duration-300">
        <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${color}`} />
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400 mb-1">{label}</p>
              <p className="text-3xl font-bold text-white">{value}</p>
              {trend && (
                <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                  <TrendingUp size={12} /> {trend}
                </p>
              )}
            </div>
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300`}>
              <Icon size={22} className="text-white" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function DashboardPage() {
  const { kpis, fleetSummary, isLoading, fetchKPIs, fetchFleetSummary } = useDashboardStore();

  useEffect(() => {
    fetchKPIs();
    fetchFleetSummary();

    const socket = getSocket();
    if (socket) {
      socket.on('dashboard:update', () => {
        fetchKPIs();
        fetchFleetSummary();
      });
      return () => {
        socket.off('dashboard:update');
      };
    }
  }, [fetchKPIs, fetchFleetSummary]);

  if (isLoading && !kpis) return <PageLoader />;

  const vehicleStatusData = fleetSummary?.vehiclesByStatus?.map((item) => ({
    name: item.status,
    value: parseInt(item.count),
  })) || [];

  const vehicleTypeData = fleetSummary?.vehiclesByType?.map((item) => ({
    name: item.vehicle_type,
    count: parseInt(item.count),
  })) || [];

  return (
    <div>
      <div className="mb-8">
        <motion.h1
          className="text-3xl font-bold text-white"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          Command Center
        </motion.h1>
        <motion.p
          className="text-slate-400 mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          Real-time fleet operations overview
        </motion.p>
      </div>

      {/* KPI Cards */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        <KPICard icon={Truck} label="Active Fleet" value={kpis?.activeFleet || 0} color="from-blue-500 to-blue-600" />
        <KPICard icon={AlertTriangle} label="Maintenance Alerts" value={kpis?.maintenanceAlerts || 0} color="from-amber-500 to-amber-600" />
        <KPICard icon={TrendingUp} label="Utilization Rate" value={`${kpis?.utilizationRate || 0}%`} color="from-emerald-500 to-emerald-600" />
        <KPICard icon={Package} label="Pending Cargo" value={kpis?.pendingCargo || 0} color="from-purple-500 to-purple-600" />
      </motion.div>

      {/* Secondary KPIs */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        <KPICard icon={CheckCircle} label="Available Vehicles" value={kpis?.availableVehicles || 0} color="from-cyan-500 to-cyan-600" />
        <KPICard icon={Users} label="Drivers On Duty" value={kpis?.onDutyDrivers || 0} color="from-indigo-500 to-indigo-600" />
        <KPICard icon={Route} label="Trips This Month" value={kpis?.completedTripsThisMonth || 0} color="from-teal-500 to-teal-600" />
        <KPICard icon={DollarSign} label="Monthly Expenses" value={`$${(kpis?.totalExpensesThisMonth || 0).toLocaleString()}`} color="from-rose-500 to-rose-600" />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle Status Pie Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <CardHeader>
              <CardTitle>Fleet Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {vehicleStatusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={vehicleStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {vehicleStatusData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-12">No data available</p>
              )}
              <div className="flex flex-wrap gap-3 justify-center mt-2">
                {vehicleStatusData.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-slate-400">{item.name}: {item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Vehicle Types Bar Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card>
            <CardHeader>
              <CardTitle>Vehicles by Type</CardTitle>
            </CardHeader>
            <CardContent>
              {vehicleTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={vehicleTypeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-12">No data available</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

export default DashboardPage;
