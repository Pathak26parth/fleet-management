import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, DollarSign, Trash2, Edit, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/ui/pagination';
import { Modal } from '@/components/ui/modal';
import { LoadingSpinner } from '@/components/ui/loading';
import { expensesAPI, vehiclesAPI } from '@/services/api';
import useAuthStore from '@/store/authStore';

function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ expenseType: '', startDate: '', endDate: '' });
  const [showModal, setShowModal] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [formData, setFormData] = useState({
    vehicleId: '', expenseType: 'fuel', fuelLiters: '', fuelCost: '',
    maintenanceCost: '', otherCost: '', odometerReading: '', expenseDate: '', notes: '',
  });
  const [formError, setFormError] = useState('');
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'fleet_manager', 'financial_analyst']);

  const fetchExpenses = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const { data } = await expensesAPI.getAll(params);
      setExpenses(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch expenses:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await expensesAPI.create(formData);
      setShowModal(false);
      fetchExpenses(pagination.page);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await expensesAPI.delete(id);
      fetchExpenses(pagination.page);
    } catch (err) {
      alert(err.response?.data?.error || 'Delete failed');
    }
  };

  const openCreateModal = async () => {
    try {
      const { data } = await vehiclesAPI.getAll({ limit: 100 });
      setVehicles(data.data);
    } catch (err) {
      console.error(err);
    }
    setFormData({ vehicleId: '', expenseType: 'fuel', fuelLiters: '', fuelCost: '', maintenanceCost: '', otherCost: '', odometerReading: '', expenseDate: new Date().toISOString().split('T')[0], notes: '' });
    setFormError('');
    setShowModal(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const typeColors = { fuel: 'info', maintenance: 'warning', toll: 'secondary', insurance: 'success', other: 'outline' };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className="text-3xl font-bold text-white">Expense Tracking</h1>
          <p className="text-slate-400 mt-1">Monitor fuel usage and operational costs</p>
        </motion.div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => fetchExpenses(pagination.page)}>
            <RefreshCw size={16} className="mr-2" /> Refresh
          </Button>
          {canManage && (
            <Button onClick={openCreateModal}><Plus size={16} className="mr-2" /> Add Expense</Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <Select value={filters.expenseType} onChange={(e) => setFilters({ ...filters, expenseType: e.target.value })} className="w-40">
              <option value="">All Types</option>
              <option value="fuel">Fuel</option>
              <option value="maintenance">Maintenance</option>
              <option value="toll">Toll</option>
              <option value="insurance">Insurance</option>
              <option value="other">Other</option>
            </Select>
            <Input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} className="w-40" placeholder="Start date" />
            <Input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} className="w-40" placeholder="End date" />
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
                  <TableHead>Fuel (L)</TableHead>
                  <TableHead>Fuel Cost</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Date</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 7 : 6} className="text-center py-8 text-slate-500">No expenses found</TableCell>
                  </TableRow>
                ) : expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-green-500/20 flex items-center justify-center">
                          <DollarSign size={16} className="text-green-400" />
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{expense.vehicle_model}</p>
                          <p className="text-xs text-slate-500">{expense.license_plate}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={typeColors[expense.expense_type] || 'outline'} className="capitalize">
                        {expense.expense_type}
                      </Badge>
                    </TableCell>
                    <TableCell>{expense.fuel_liters ? parseFloat(expense.fuel_liters).toFixed(1) : '-'}</TableCell>
                    <TableCell>{expense.fuel_cost ? `$${parseFloat(expense.fuel_cost).toLocaleString()}` : '-'}</TableCell>
                    <TableCell className="font-semibold text-white">${parseFloat(expense.total_cost).toLocaleString()}</TableCell>
                    <TableCell>{new Date(expense.expense_date).toLocaleDateString()}</TableCell>
                    {canManage && (
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(expense.id)} className="h-8 w-8 text-red-400">
                          <Trash2 size={14} />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <div className="px-4 pb-4">
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchExpenses(p)} />
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Expense" size="lg">
        {formError && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{formError}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Vehicle</label>
              <Select name="vehicleId" value={formData.vehicleId} onChange={handleChange} required>
                <option value="">Select vehicle...</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.model} ({v.license_plate})</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Type</label>
              <Select name="expenseType" value={formData.expenseType} onChange={handleChange}>
                <option value="fuel">Fuel</option>
                <option value="maintenance">Maintenance</option>
                <option value="toll">Toll</option>
                <option value="insurance">Insurance</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>
          {formData.expenseType === 'fuel' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Fuel Liters</label>
                <Input name="fuelLiters" type="number" step="0.1" value={formData.fuelLiters} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Fuel Cost ($)</label>
                <Input name="fuelCost" type="number" step="0.01" value={formData.fuelCost} onChange={handleChange} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Expense Date</label>
              <Input name="expenseDate" type="date" value={formData.expenseDate} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Odometer Reading</label>
              <Input name="odometerReading" type="number" value={formData.odometerReading} onChange={handleChange} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Notes</label>
            <Input name="notes" value={formData.notes} onChange={handleChange} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Add Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default ExpensesPage;
