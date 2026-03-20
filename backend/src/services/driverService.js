const Driver = require('../models/Driver');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const driverService = {
  async getAll(query) {
    const { limit, offset } = query;
    return Driver.findAll({
      limit,
      offset,
      status: query.status,
      search: query.search,
    });
  },

  async getById(id) {
    const driver = await Driver.findById(id);
    if (!driver) {
      throw new NotFoundError('Driver not found');
    }
    return driver;
  },

  async create(data) {
    this.validateLicenseExpiry(data.licenseExpiry);
    return Driver.create(data);
  },

  async update(id, data) {
    const driver = await Driver.findById(id);
    if (!driver) {
      throw new NotFoundError('Driver not found');
    }

    if (data.licenseExpiry) {
      this.validateLicenseExpiry(data.licenseExpiry);
    }

    return Driver.update(id, data);
  },

  async updateStatus(id, status) {
    const validStatuses = ['ON_DUTY', 'OFF_DUTY', 'SUSPENDED'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestError(`Invalid status: ${status}`);
    }

    const driver = await Driver.findById(id);
    if (!driver) {
      throw new NotFoundError('Driver not found');
    }

    // Check license expiry before allowing ON_DUTY
    if (status === 'ON_DUTY') {
      if (new Date(driver.license_expiry) < new Date()) {
        throw new BadRequestError('Cannot set driver ON_DUTY: license has expired');
      }
    }

    return Driver.updateStatus(id, status);
  },

  async delete(id) {
    const driver = await Driver.findById(id);
    if (!driver) {
      throw new NotFoundError('Driver not found');
    }

    if (driver.status === 'ON_DUTY') {
      throw new BadRequestError('Cannot delete a driver who is currently ON_DUTY');
    }

    return Driver.delete(id);
  },

  async getExpiringLicenses(days) {
    return Driver.getExpiringLicenses(days);
  },

  async getStatusCounts() {
    return Driver.getStatusCounts();
  },

  validateLicenseExpiry(expiryDate) {
    const expiry = new Date(expiryDate);
    if (isNaN(expiry.getTime())) {
      throw new BadRequestError('Invalid license expiry date');
    }
    if (expiry < new Date()) {
      throw new BadRequestError('License expiry date cannot be in the past');
    }
  },

  isLicenseExpired(driver) {
    return new Date(driver.license_expiry) < new Date();
  },

  isCompliant(driver) {
    return driver.status === 'ON_DUTY' && !this.isLicenseExpired(driver);
  },
};

module.exports = driverService;
