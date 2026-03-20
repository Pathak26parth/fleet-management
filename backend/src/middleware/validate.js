const { BadRequestError } = require('../utils/errors');

/**
 * Joi validation middleware
 * @param {object} schema - Joi schema object with optional body, params, query
 */
function validate(schema) {
  return (req, _res, next) => {
    const targets = ['body', 'params', 'query'];

    for (const target of targets) {
      if (schema[target]) {
        const { error, value } = schema[target].validate(req[target], {
          abortEarly: false,
          stripUnknown: true,
        });

        if (error) {
          const message = error.details.map(d => d.message).join(', ');
          return next(new BadRequestError(message));
        }

        req[target] = value;
      }
    }

    next();
  };
}

module.exports = { validate };
