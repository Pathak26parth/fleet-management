import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Users, Edit, Trash2, AlertTriangle, RefreshCw } from 'lucide-react';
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
import { driversAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

function DriversPage() {
  const [drivers, setDrivers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', licenseNumber: '', licenseExpiry: '', safetyScore: '100',
  });
  const [formError, setFormError] = useState('');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'fleet_manager', 'safety_officer']);

  const fetchDrivers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const { data } = await driversAPI.getAll(params);
      setDrivers(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch drivers:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchDrivers(); }, [fetchDrivers]);

  const isLicenseExpired = (expiry) => new Date(expiry) < new Date();
  const isLicenseExpiringSoon = (expiry) => {
    const d = new Date(expiry);
    const now = new Date();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    return d > now && d - now < thirtyDays;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (editingDriver) {
        await driversAPI.update(editingDriver.id, formData);
      } else {
        await driversAPI.create(formData);
      }
      setShowModal(false);
      setEditingDriver(null);
      fetchDrivers(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleEdit = (driver) => {
    setEditingDriver(driver);
    setFormData({
      name: driver.name, email: driver.email || '', phone: driver.phone || '',
      licenseNumber: driver.license_number, licenseExpiry: driver.license_expiry?.split('T')[0] || '',
      safetyScore: driver.safety_score,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this driver?')) return;
    try {
      await driversAPI.delete(id);
      fetchDrivers(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await driversAPI.updateStatus(id, status);
      fetchDrivers(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Status update failed');
    }
  };

  const openCreateModal = () => {
    setEditingDriver(null);
    setFormData({ name: '', email: '', phone: '', licenseNumber: '', licenseExpiry: '', safetyScore: '100' });
    setFormError('');
    setShowModal(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const getSafetyColor = (score) => {
    if (score >= 90) return 'text-emerald-400';
    if (score >= 70) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Driver Management</h1>
          <p className="text-slate-400 mt-1">Manage drivers and compliance</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fetchDrivers(pagination.page)}>
            <RefreshCw size={16} className="mr-2" /> Refresh
          </Button>
          {canManage && (
            <Button onClick={openCreateModal}><Plus size={16} className="mr-2" /> Add Driver</Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-48">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <Input placeholder="Search by name or license..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className="pl-9" />
              </div>
            </div>
            <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="w-40">
              <option value="">All Status</option>
              <option value="ON_DUTY">On Duty</option>
              <option value="OFF_DUTY">Off Duty</option>
              <option value="SUSPENDED">Suspended</option>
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
                  <TableHead>Driver</TableHead>
                  <TableHead>License</TableHead>
                  <TableHead>License Expiry</TableHead>
                  <TableHead>Safety Score</TableHead>
                  <TableHead>Trips</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 7 : 6} className="text-center py-8 text-slate-500">No drivers found</TableCell>
                  </TableRow>
                ) : drivers.map((driver) => (
                  <TableRow key={driver.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                          <Users size={16} className="text-indigo-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white">{driver.name}</p>
                          <p className="text-xs text-slate-500">{driver.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{driver.license_number}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{new Date(driver.license_expiry).toLocaleDateString()}</span>
                        {isLicenseExpired(driver.license_expiry) && (
                          <Badge variant="danger">Expired</Badge>
                        )}
                        {isLicenseExpiringSoon(driver.license_expiry) && (
                          <AlertTriangle size={14} className="text-amber-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`font-semibold ${getSafetyColor(driver.safety_score)}`}>
                        {parseFloat(driver.safety_score).toFixed(1)}
                      </span>
                    </TableCell>
                    <TableCell>{driver.total_trips}</TableCell>
                    <TableCell>
                      {canManage ? (
                        <Select value={driver.status} onChange={(e) => handleStatusChange(driver.id, e.target.value)} className="w-32 h-8 text-xs">
                          <option value="ON_DUTY">On Duty</option>
                          <option value="OFF_DUTY">Off Duty</option>
                          <option value="SUSPENDED">Suspended</option>
                        </Select>
                      ) : (
                        <StatusBadge status={driver.status} />
                      )}
                    </TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(driver)} className="h-8 w-8"><Edit size={14} /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(driver.id)} className="h-8 w-8 text-red-400"><Trash2 size={14} /></Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <div className="px-4 pb-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchDrivers(p)} />
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingDriver ? 'Edit Driver' : 'Add Driver'}>
        {formError && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{formError}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Full Name</label>
            <Input name="name" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
              <Input name="email" type="email" value={formData.email} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
              <Input name="phone" value={formData.phone} onChange={handleChange} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">License Number</label>
              <Input name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">License Expiry</label>
              <Input name="licenseExpiry" type="date" value={formData.licenseExpiry} onChange={handleChange} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Safety Score (0-100)</label>
            <Input name="safetyScore" type="number" min="0" max="100" step="0.1" value={formData.safetyScore} onChange={handleChange} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">{editingDriver ? 'Update' : 'Create'} Driver</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default DriversPage;
