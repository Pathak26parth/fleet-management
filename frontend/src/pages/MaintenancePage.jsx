import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Wrench, CheckCircle, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { Modal } from '@/components/ui/modal';
import { LoadingSpinner } from '@/components/ui/loading';
import { maintenanceAPI, vehiclesAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

function MaintenancePage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ maintenanceType: '', status: '' });
  const [showModal, setShowModal] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [formData, setFormData] = useState({
    vehicleId: '', maintenanceType: 'preventive', description: '',
    cost: '', technician: '', partsReplaced: '', scheduledDate: '',
  });
  const [formError, setFormError] = useState('');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'fleet_manager']);

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const { data } = await maintenanceAPI.getAll(params);
      setLogs(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch maintenance logs:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await maintenanceAPI.create(formData);
      setShowModal(false);
      fetchLogs(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleComplete = async (id) => {
    try {
      await maintenanceAPI.complete(id);
      fetchLogs(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Complete failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this maintenance log?')) return;
    try {
      await maintenanceAPI.delete(id);
      fetchLogs(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const openCreateModal = async () => {
    try {
      const { data } = await vehiclesAPI.getAll({ limit: 100 });
      setVehicles(data.data.filter(v => v.status !== 'ON_TRIP' && v.status !== 'RETIRED'));
    } catch (err) {
      console.error(err);
    }
    setFormData({ vehicleId: '', maintenanceType: 'preventive', description: '', cost: '', technician: '', partsReplaced: '', scheduledDate: '' });
    setFormError('');
    setShowModal(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Maintenance Logs</h1>
          <p className="text-slate-400 mt-1">Track preventive and reactive maintenance</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fetchLogs(pagination.page)}>
            <RefreshCw size={16} className="mr-2" /> Refresh
          </Button>
          {canManage && (
            <Button onClick={openCreateModal}><Plus size={16} className="mr-2" /> Add Maintenance</Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <Select value={filters.maintenanceType} onChange={(e) => setFilters({ ...filters, maintenanceType: e.target.value })} className="w-48">
              <option value="">All Types</option>
              <option value="preventive">Preventive</option>
              <option value="reactive">Reactive</option>
            </Select>
            <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="w-48">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? <LoadingSpinner /> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Technician</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 7 : 6} className="text-center py-8 text-slate-500">No maintenance logs found</TableCell>
                  </TableRow>
                ) : logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center">
                          <Wrench size={16} className="text-amber-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{log.vehicle_model}</p>
                          <p className="text-xs text-slate-500">{log.license_plate}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={log.maintenance_type === 'preventive' ? 'info' : 'warning'}>
                        {log.maintenance_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-48 truncate">{log.description}</TableCell>
                    <TableCell>${parseFloat(log.cost || 0).toLocaleString()}</TableCell>
                    <TableCell>{log.technician || '-'}</TableCell>
                    <TableCell><StatusBadge status={log.status} /></TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {log.status !== 'completed' && (
                            <Button variant="ghost" size="sm" onClick={() => handleComplete(log.id)} className="text-emerald-400 text-xs">
                              <CheckCircle size={14} className="mr-1" /> Complete
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(log.id)} className="h-8 w-8 text-red-400">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <div className="px-4 pb-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchLogs(p)} />
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Maintenance" size="lg">
        {formError && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{formError}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Vehicle</label>
              <Select name="vehicleId" value={formData.vehicleId} onChange={handleChange} required>
                <option value="">Select vehicle...</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.model} ({v.license_plate})</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Type</label>
              <Select name="maintenanceType" value={formData.maintenanceType} onChange={handleChange}>
                <option value="preventive">Preventive</option>
                <option value="reactive">Reactive</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
            <Input name="description" value={formData.description} onChange={handleChange} placeholder="Describe the maintenance work" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Cost ($)</label>
              <Input name="cost" type="number" value={formData.cost} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Scheduled Date</label>
              <Input name="scheduledDate" type="date" value={formData.scheduledDate} onChange={handleChange} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Technician</label>
              <Input name="technician" value={formData.technician} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Parts Replaced</label>
              <Input name="partsReplaced" value={formData.partsReplaced} onChange={handleChange} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Create Maintenance Log</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default MaintenancePage;
