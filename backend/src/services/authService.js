const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { jwtSecret, jwtRefreshSecret, jwtExpiresIn, jwtRefreshExpiresIn, saltRounds } = require('../config/auth');
const { BadRequestError, UnauthorizedError, NotFoundError, ConflictError } = require('../utils/errors');

const authService = {
  async register({ email, password, firstName, lastName, role }) {
    const existing = await User.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, saltRounds);
    const user = await User.create({ email, passwordHash, firstName, lastName, role });
    const tokens = this.generateTokens(user);
    await User.updateRefreshToken(user.id, tokens.refreshToken);

    return { user, ...tokens };
  },

  async login({ email, password }) {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.is_active) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = this.generateTokens(user);
    await User.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
      },
      ...tokens,
    };
  },

  async refreshToken(token) {
    if (!token) {
      throw new BadRequestError('Refresh token required');
    }

    try {
      const decoded = jwt.verify(token, jwtRefreshSecret);
      const user = await User.findByRefreshToken(token);
      if (!user) {
        throw new UnauthorizedError('Invalid refresh token');
      }

      const tokens = this.generateTokens({ id: decoded.id, email: decoded.email, role: decoded.role });
      await User.updateRefreshToken(user.id, tokens.refreshToken);

      return tokens;
    } catch (err) {
      if (err instanceof UnauthorizedError) throw err;
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  },

  async logout(userId) {
    await User.updateRefreshToken(userId, null);
  },

  async forgotPassword(email) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 hour
    const result = await User.setResetToken(email, resetToken, expires);

    if (!result) {
      // Don't reveal if email exists
      return { message: 'If the email exists, a reset link has been sent' };
    }

    // In production, send email here
    return { message: 'If the email exists, a reset link has been sent', resetToken };
  },

  async resetPassword(token, newPassword) {
    const user = await User.findByResetToken(token);
    if (!user) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    await User.updatePassword(user.id, passwordHash);

    return { message: 'Password reset successfully' };
  },

  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return user;
  },

  generateTokens(user) {
    const payload = { id: user.id, email: user.email, role: user.role };

    const accessToken = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });
    const refreshToken = jwt.sign(payload, jwtRefreshSecret, { expiresIn: jwtRefreshExpiresIn });

    return { accessToken, refreshToken };
  },
};

module.exports = authService;
