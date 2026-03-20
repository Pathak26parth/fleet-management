const { Router } = require('express');
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/dashboard', analyticsController.getDashboard);
router.get('/fuel-efficiency', analyticsController.getFuelEfficiency);
router.get('/vehicle-roi', analyticsController.getVehicleROI);
router.get('/cost-trends', analyticsController.getCostTrends);
router.get('/driver-performance', analyticsController.getDriverPerformance);
router.get('/fleet-summary', analyticsController.getFleetSummary);
router.get('/export/:type/csv', analyticsController.exportCSV);
router.get('/export/:type/pdf', analyticsController.exportPDF);

module.exports = router;
