import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Download, TrendingUp, Fuel, DollarSign, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { PageLoader } from '@/components/ui/loading';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { analyticsAPI } from '@/services/api';

function AnalyticsPage() {
  const [fuelEfficiency, setFuelEfficiency] = useState([]);
  const [vehicleROI, setVehicleROI] = useState([]);
  const [costTrends, setCostTrends] = useState([]);
  const [driverPerformance, setDriverPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exportType, setExportType] = useState('expenses');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [feRes, roiRes, ctRes, dpRes] = await Promise.all([
          analyticsAPI.getFuelEfficiency(),
          analyticsAPI.getVehicleROI(),
          analyticsAPI.getCostTrends(6),
          analyticsAPI.getDriverPerformance(),
        ]);
        setFuelEfficiency(feRes.data.data);
        setVehicleROI(roiRes.data.data);
        setCostTrends(ctRes.data.data);
        setDriverPerformance(dpRes.data.data);
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleExportCSV = async () => {
    try {
      const response = await analyticsAPI.exportCSV(exportType);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${exportType}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleExportPDF = async () => {
    try {
      const response = await analyticsAPI.exportPDF(exportType);
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${exportType}-report.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Export failed: ' + (err.response?.data?.error || err.message));
    }
  };

  // Process cost trends for chart
  const trendsByMonth = {};
  costTrends.forEach(item => {
    const month = new Date(item.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    if (!trendsByMonth[month]) trendsByMonth[month] = { month };
    trendsByMonth[month][item.expense_type] = parseFloat(item.total);
  });
  const trendChartData = Object.values(trendsByMonth);

  if (loading) return <PageLoader />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Analytics & Reports</h1>
          <p className="text-slate-400 mt-1">Actionable insights for your fleet</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Select value={exportType} onChange={(e) => setExportType(e.target.value)} className="w-40">
            <option value="expenses">Expenses</option>
            <option value="trips">Trips</option>
            <option value="maintenance">Maintenance</option>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download size={16} className="mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download size={16} className="mr-2" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Cost Trends Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp size={18} className="text-blue-400" /> Cost Trends (6 Months)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trendChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={trendChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} />
                    <Legend />
                    <Bar dataKey="fuel" fill="#3b82f6" name="Fuel" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maintenance" fill="#f59e0b" name="Maintenance" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="toll" fill="#10b981" name="Toll" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-12">No cost data available yet</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Fuel Efficiency Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Fuel size={18} className="text-emerald-400" /> Fuel Efficiency (km/L)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {fuelEfficiency.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={fuelEfficiency.slice(0, 10)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                    <YAxis dataKey="license_plate" type="category" stroke="#94a3b8" fontSize={11} width={80} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} />
                    <Bar dataKey="km_per_liter" fill="#10b981" name="km/L" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-12">No fuel data available yet</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Vehicle ROI Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign size={18} className="text-amber-400" /> Vehicle ROI Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Acquisition Cost</TableHead>
                  <TableHead>Total Expenses</TableHead>
                  <TableHead>Total Trips</TableHead>
                  <TableHead>Total Distance</TableHead>
                  <TableHead>ROI %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicleROI.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-slate-500">No ROI data available</TableCell>
                  </TableRow>
                ) : vehicleROI.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <p className="font-medium text-white">{v.model}</p>
                      <p className="text-xs text-slate-500">{v.license_plate}</p>
                    </TableCell>
                    <TableCell>${parseFloat(v.acquisition_cost || 0).toLocaleString()}</TableCell>
                    <TableCell>${parseFloat(v.total_expenses || 0).toLocaleString()}</TableCell>
                    <TableCell>{v.total_trips}</TableCell>
                    <TableCell>{parseFloat(v.total_distance || 0).toLocaleString()} km</TableCell>
                    <TableCell>
                      <span className={`font-semibold ${parseFloat(v.roi_percentage) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {parseFloat(v.roi_percentage).toFixed(1)}%
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>

      {/* Driver Performance Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users size={18} className="text-indigo-400" /> Driver Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Driver</TableHead>
                  <TableHead>Safety Score</TableHead>
                  <TableHead>Total Trips</TableHead>
                  <TableHead>Total Distance</TableHead>
                  <TableHead>Avg Distance/Trip</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {driverPerformance.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-slate-500">No driver data available</TableCell>
                  </TableRow>
                ) : driverPerformance.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium text-white">{d.name}</TableCell>
                    <TableCell>
                      <span className={`font-semibold ${parseFloat(d.safety_score) >= 90 ? 'text-emerald-400' : parseFloat(d.safety_score) >= 70 ? 'text-amber-400' : 'text-red-400'}`}>
                        {parseFloat(d.safety_score).toFixed(1)}
                      </span>
                    </TableCell>
                    <TableCell>{d.total_trips}</TableCell>
                    <TableCell>{parseFloat(d.total_distance || 0).toLocaleString()} km</TableCell>
                    <TableCell>{parseFloat(d.avg_distance_per_trip || 0).toLocaleString()} km</TableCell>
                    <TableCell className="capitalize">{d.status?.replace('_', ' ')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default AnalyticsPage;
