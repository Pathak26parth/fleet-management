module.exports = {
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-key',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  saltRounds: 12,
  roles: {
    ADMIN: 'admin',
    FLEET_MANAGER: 'fleet_manager',
    DISPATCHER: 'dispatcher',
    SAFETY_OFFICER: 'safety_officer',
    FINANCIAL_ANALYST: 'financial_analyst',
  },
};
