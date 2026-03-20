const { Router } = require('express');
const Joi = require('joi');
const expenseController = require('../controllers/expenseController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { roles } = require('../config/auth');

const router = Router();

const createSchema = {
  body: Joi.object({
    vehicleId: Joi.string().uuid().required(),
    tripId: Joi.string().uuid().allow(null),
    expenseType: Joi.string().valid('fuel', 'maintenance', 'toll', 'insurance', 'other'),
    fuelLiters: Joi.number().min(0),
    fuelCost: Joi.number().min(0),
    maintenanceCost: Joi.number().min(0),
    otherCost: Joi.number().min(0),
    odometerReading: Joi.number().min(0),
    expenseDate: Joi.date().iso(),
    notes: Joi.string().max(500),
  }),
};

const updateSchema = {
  body: Joi.object({
    expenseType: Joi.string().valid('fuel', 'maintenance', 'toll', 'insurance', 'other'),
    fuelLiters: Joi.number().min(0),
    fuelCost: Joi.number().min(0),
    maintenanceCost: Joi.number().min(0),
    otherCost: Joi.number().min(0),
    odometerReading: Joi.number().min(0),
    expenseDate: Joi.date().iso(),
    notes: Joi.string().max(500),
  }),
};

router.use(authenticate);

router.get('/', expenseController.getAll);
router.get('/cost-per-km', expenseController.getCostPerKm);
router.get('/vehicle/:vehicleId', expenseController.getVehicleCosts);
router.get('/:id', expenseController.getById);
router.post('/', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.FINANCIAL_ANALYST), validate(createSchema), expenseController.create);
router.put('/:id', authorize(roles.ADMIN, roles.FLEET_MANAGER, roles.FINANCIAL_ANALYST), validate(updateSchema), expenseController.update);
router.delete('/:id', authorize(roles.ADMIN), expenseController.delete);

module.exports = router;
