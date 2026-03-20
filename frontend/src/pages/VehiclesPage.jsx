import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Truck, Edit, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { Modal } from '@/components/ui/modal';
import { LoadingSpinner } from '@/components/ui/loading';
import { vehiclesAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

function VehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', vehicleType: '', search: '' });
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState({
    model: '', licensePlate: '', capacity: '', odometer: '0',
    vehicleType: 'truck', region: '', year: '', fuelType: 'diesel', acquisitionCost: '',
  });
  const [formError, setFormError] = useState('');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'fleet_manager']);

  const fetchVehicles = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const { data } = await vehiclesAPI.getAll(params);
      setVehicles(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch vehicles:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchVehicles(); }, [fetchVehicles]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      if (editingVehicle) {
        await vehiclesAPI.update(editingVehicle.id, formData);
      } else {
        await vehiclesAPI.create(formData);
      }
      setShowModal(false);
      setEditingVehicle(null);
      fetchVehicles(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleEdit = (vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      model: vehicle.model, licensePlate: vehicle.license_plate,
      capacity: vehicle.capacity, odometer: vehicle.odometer,
      vehicleType: vehicle.vehicle_type, region: vehicle.region || '',
      year: vehicle.year || '', fuelType: vehicle.fuel_type,
      acquisitionCost: vehicle.acquisition_cost || '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;
    try {
      await vehiclesAPI.delete(id);
      fetchVehicles(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await vehiclesAPI.updateStatus(id, status);
      fetchVehicles(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Status update failed');
    }
  };

  const openCreateModal = () => {
    setEditingVehicle(null);
    setFormData({
      model: '', licensePlate: '', capacity: '', odometer: '0',
      vehicleType: 'truck', region: '', year: new Date().getFullYear().toString(),
      fuelType: 'diesel', acquisitionCost: '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Vehicle Registry</h1>
          <p className="text-slate-400 mt-1">Manage your fleet assets</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fetchVehicles(pagination.page)}>
            <RefreshCw size={16} className="mr-2" /> Refresh
          </Button>
          {canManage && (
            <Button onClick={openCreateModal}>
              <Plus size={16} className="mr-2" /> Add Vehicle
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-48">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <Input
                  placeholder="Search by model or plate..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="w-40">
              <option value="">All Status</option>
              <option value="AVAILABLE">Available</option>
              <option value="ON_TRIP">On Trip</option>
              <option value="IN_SHOP">In Shop</option>
              <option value="RETIRED">Retired</option>
            </Select>
            <Select value={filters.vehicleType} onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value })} className="w-40">
              <option value="">All Types</option>
              <option value="truck">Truck</option>
              <option value="van">Van</option>
              <option value="trailer">Trailer</option>
              <option value="tanker">Tanker</option>
              <option value="pickup">Pickup</option>
              <option value="bus">Bus</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Plate</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Capacity (kg)</TableHead>
                  <TableHead>Odometer</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 8 : 7} className="text-center py-8 text-slate-500">
                      No vehicles found
                    </TableCell>
                  </TableRow>
                ) : (
                  vehicles.map((vehicle) => (
                    <TableRow key={vehicle.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <Truck size={16} className="text-blue-400" />
                          </div>
                          <div>
                            <p className="font-medium text-white">{vehicle.model}</p>
                            <p className="text-xs text-slate-500">{vehicle.year}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{vehicle.license_plate}</TableCell>
                      <TableCell className="capitalize">{vehicle.vehicle_type}</TableCell>
                      <TableCell>{parseFloat(vehicle.capacity).toLocaleString()}</TableCell>
                      <TableCell>{parseFloat(vehicle.odometer).toLocaleString()} km</TableCell>
                      <TableCell>{vehicle.region || '-'}</TableCell>
                      <TableCell>
                        {canManage && vehicle.status !== 'RETIRED' ? (
                          <Select
                            value={vehicle.status}
                            onChange={(e) => handleStatusChange(vehicle.id, e.target.value)}
                            className="w-32 h-8 text-xs"
                          >
                            <option value="AVAILABLE">Available</option>
                            <option value="ON_TRIP">On Trip</option>
                            <option value="IN_SHOP">In Shop</option>
                            <option value="RETIRED">Retired</option>
                          </Select>
                        ) : (
                          <StatusBadge status={vehicle.status} />
                        )}
                      </TableCell>
                      {canManage && (
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(vehicle)} className="h-8 w-8">
                              <Edit size={14} />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(vehicle.id)} className="h-8 w-8 text-red-400 hover:text-red-300">
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
          <div className="px-4 pb-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchVehicles(p)} />
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'} size="lg">
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{formError}</div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Model</label>
              <Input name="model" value={formData.model} onChange={handleChange} placeholder="e.g. Volvo FH16" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">License Plate</label>
              <Input name="licensePlate" value={formData.licensePlate} onChange={handleChange} placeholder="e.g. FL-1001" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Capacity (kg)</label>
              <Input name="capacity" type="number" value={formData.capacity} onChange={handleChange} placeholder="e.g. 25000" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Odometer (km)</label>
              <Input name="odometer" type="number" value={formData.odometer} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Vehicle Type</label>
              <Select name="vehicleType" value={formData.vehicleType} onChange={handleChange}>
                <option value="truck">Truck</option>
                <option value="van">Van</option>
                <option value="trailer">Trailer</option>
                <option value="tanker">Tanker</option>
                <option value="pickup">Pickup</option>
                <option value="bus">Bus</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Fuel Type</label>
              <Select name="fuelType" value={formData.fuelType} onChange={handleChange}>
                <option value="diesel">Diesel</option>
                <option value="gasoline">Gasoline</option>
                <option value="electric">Electric</option>
                <option value="hybrid">Hybrid</option>
                <option value="cng">CNG</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Region</label>
              <Input name="region" value={formData.region} onChange={handleChange} placeholder="e.g. North" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Year</label>
              <Input name="year" type="number" value={formData.year} onChange={handleChange} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-1">Acquisition Cost ($)</label>
              <Input name="acquisitionCost" type="number" value={formData.acquisitionCost} onChange={handleChange} placeholder="e.g. 120000" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">{editingVehicle ? 'Update' : 'Create'} Vehicle</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default VehiclesPage;
