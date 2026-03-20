const { Router } = require('express');
const Joi = require('joi');
const maintenanceController = require('../controllers/maintenanceController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { roles } = require('../config/auth');

const router = Router();

const createSchema = {
  body: Joi.object({
    vehicleId: Joi.string().uuid().required(),
    maintenanceType: Joi.string().valid('preventive', 'reactive'),
    description: Joi.string().min(1).required(),
    cost: Joi.number().min(0),
    odometerAtService: Joi.number().min(0),
    scheduledDate: Joi.date().iso(),
    technician: Joi.string().max(150),
    partsReplaced: Joi.string(),
  }),
};

const updateSchema = {
  body: Joi.object({
    description: Joi.string().min(1),
    cost: Joi.number().min(0),
    technician: Joi.string().max(150),
    partsReplaced: Joi.string(),
    scheduledDate: Joi.date().iso(),
    completedDate: Joi.date().iso(),
    status: Joi.string().valid('pending', 'in_progress', 'completed'),
  }),
};

router.use(authenticate);

router.get('/', maintenanceController.getAll);
router.get('/:id', maintenanceController.getById);
router.post('/', authorize(roles.ADMIN, roles.FLEET_MANAGER), validate(createSchema), maintenanceController.create);
router.put('/:id', authorize(roles.ADMIN, roles.FLEET_MANAGER), validate(updateSchema), maintenanceController.update);
router.post('/:id/complete', authorize(roles.ADMIN, roles.FLEET_MANAGER), maintenanceController.complete);
router.delete('/:id', authorize(roles.ADMIN), maintenanceController.delete);

module.exports = router;
