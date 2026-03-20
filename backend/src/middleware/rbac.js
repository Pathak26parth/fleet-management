const { ForbiddenError } = require('../utils/errors');

/**
 * Role-Based Access Control middleware
 * @param  {...string} allowedRoles - Roles that can access the route
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ForbiddenError('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError(`Role '${req.user.role}' is not authorized for this action`));
    }

    next();
  };
}

module.exports = { authorize };
