import { create } from 'zustand';
import { analyticsAPI } from '../services/api';

const useDashboardStore = create((set) => ({
  kpis: null,
  fleetSummary: null,
  isLoading: false,
  error: null,

  fetchKPIs: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await analyticsAPI.getDashboard();
      set({ kpis: data.data, isLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to fetch KPIs', isLoading: false });
    }
  },

  fetchFleetSummary: async () => {
    try {
      const { data } = await analyticsAPI.getFleetSummary();
      set({ fleetSummary: data.data });
    } catch (err) {
      console.error('Failed to fetch fleet summary:', err);
    }
  },
}));

export default useDashboardStore;
