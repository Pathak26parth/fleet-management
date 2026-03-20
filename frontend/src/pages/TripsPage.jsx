import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Route, Play, CheckCircle, XCircle, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { Modal } from '@/components/ui/modal';
import { LoadingSpinner } from '@/components/ui/loading';
import { tripsAPI, vehiclesAPI, driversAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

function TripsPage() {
  const [trips, setTrips] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '' });
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingTrip, setCompletingTrip] = useState(null);
  const [completeDistance, setCompleteDistance] = useState('');
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [formData, setFormData] = useState({
    vehicleId: '', driverId: '', origin: '', destination: '',
    cargoWeight: '', cargoDescription: '', distance: '', notes: '',
  });
  const [formError, setFormError] = useState('');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'fleet_manager', 'dispatcher']);

  const fetchTrips = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const { data } = await tripsAPI.getAll(params);
      setTrips(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch trips:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTrips(); }, [fetchTrips]);

  const fetchOptions = async () => {
    try {
      const [vRes, dRes] = await Promise.all([
        vehiclesAPI.getAll({ status: 'AVAILABLE', limit: 100 }),
        driversAPI.getAll({ status: 'ON_DUTY', limit: 100 }),
      ]);
      setVehicles(vRes.data.data);
      setDrivers(dRes.data.data);
    } catch (err) {
      console.error('Failed to fetch options:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await tripsAPI.create(formData);
      setShowModal(false);
      fetchTrips(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleDispatch = async (id) => {
    try {
      await tripsAPI.dispatch(id);
      fetchTrips(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Dispatch failed');
    }
  };

  const handleComplete = async () => {
    try {
      await tripsAPI.complete(completingTrip.id, { distance: parseFloat(completeDistance) || 0 });
      setShowCompleteModal(false);
      setCompletingTrip(null);
      fetchTrips(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Complete failed');
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this trip?')) return;
    try {
      await tripsAPI.cancel(id);
      fetchTrips(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Cancel failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this trip?')) return;
    try {
      await tripsAPI.delete(id);
      fetchTrips(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const openCreateModal = async () => {
    await fetchOptions();
    setFormData({ vehicleId: '', driverId: '', origin: '', destination: '', cargoWeight: '', cargoDescription: '', distance: '', notes: '' });
    setFormError('');
    setShowModal(true);
  };

  const openCompleteModal = (trip) => {
    setCompletingTrip(trip);
    setCompleteDistance(trip.distance || '');
    setShowCompleteModal(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Trip Management</h1>
          <p className="text-slate-400 mt-1">Create and manage fleet trips</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fetchTrips(pagination.page)}>
            <RefreshCw size={16} className="mr-2" /> Refresh
          </Button>
          {canManage && (
            <Button onClick={openCreateModal}><Plus size={16} className="mr-2" /> Create Trip</Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="w-48">
            <option value="">All Status</option>
            <option value="DRAFT">Draft</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? <LoadingSpinner /> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Route</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Cargo (kg)</TableHead>
                  <TableHead>Distance</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 7 : 6} className="text-center py-8 text-slate-500">No trips found</TableCell>
                  </TableRow>
                ) : trips.map((trip) => (
                  <TableRow key={trip.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                          <Route size={16} className="text-cyan-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{trip.origin}</p>
                          <p className="text-xs text-slate-500">→ {trip.destination}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{trip.vehicle_model}</p>
                      <p className="text-xs text-slate-500">{trip.license_plate}</p>
                    </TableCell>
                    <TableCell>{trip.driver_name}</TableCell>
                    <TableCell>{parseFloat(trip.cargo_weight).toLocaleString()}</TableCell>
                    <TableCell>{trip.distance ? `${parseFloat(trip.distance).toLocaleString()} km` : '-'}</TableCell>
                    <TableCell><StatusBadge status={trip.status} /></TableCell>
                    {canManage && (
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {trip.status === 'DRAFT' && (
                            <Button variant="ghost" size="sm" onClick={() => handleDispatch(trip.id)} className="text-blue-400 hover:text-blue-300 text-xs">
                              <Play size={14} className="mr-1" /> Dispatch
                            </Button>
                          )}
                          {(trip.status === 'DISPATCHED' || trip.status === 'IN_PROGRESS') && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => openCompleteModal(trip)} className="text-emerald-400 hover:text-emerald-300 text-xs">
                                <CheckCircle size={14} className="mr-1" /> Complete
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleCancel(trip.id)} className="text-amber-400 hover:text-amber-300 text-xs">
                                <XCircle size={14} className="mr-1" /> Cancel
                              </Button>
                            </>
                          )}
                          {(trip.status === 'DRAFT' || trip.status === 'CANCELLED') && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(trip.id)} className="h-8 w-8 text-red-400">
                              <Trash2 size={14} />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <div className="px-4 pb-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchTrips(p)} />
          </div>
        </CardContent>
      </Card>

      {/* Create Trip Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Trip" size="lg">
        {formError && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{formError}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Vehicle</label>
              <Select name="vehicleId" value={formData.vehicleId} onChange={handleChange} required>
                <option value="">Select vehicle...</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.model} ({v.license_plate}) - {parseFloat(v.capacity).toLocaleString()} kg</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Driver</label>
              <Select name="driverId" value={formData.driverId} onChange={handleChange} required>
                <option value="">Select driver...</option>
                {drivers.map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.license_number})</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Origin</label>
              <Input name="origin" value={formData.origin} onChange={handleChange} placeholder="Departure city" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Destination</label>
              <Input name="destination" value={formData.destination} onChange={handleChange} placeholder="Arrival city" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Cargo Weight (kg)</label>
              <Input name="cargoWeight" type="number" value={formData.cargoWeight} onChange={handleChange} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Estimated Distance (km)</label>
              <Input name="distance" type="number" value={formData.distance} onChange={handleChange} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Cargo Description</label>
            <Input name="cargoDescription" value={formData.cargoDescription} onChange={handleChange} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Notes</label>
            <Input name="notes" value={formData.notes} onChange={handleChange} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Create Trip</Button>
          </div>
        </form>
      </Modal>

      {/* Complete Trip Modal */}
      <Modal isOpen={showCompleteModal} onClose={() => setShowCompleteModal(false)} title="Complete Trip" size="sm">
        <div className="space-y-4">
          <p className="text-slate-300 text-sm">Enter the actual distance traveled to complete this trip.</p>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Distance (km)</label>
            <Input type="number" value={completeDistance} onChange={(e) => setCompleteDistance(e.target.value)} placeholder="Actual distance" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowCompleteModal(false)}>Cancel</Button>
            <Button variant="success" onClick={handleComplete}>Complete Trip</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default TripsPage;
