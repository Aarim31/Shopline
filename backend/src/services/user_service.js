const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validateSignup, validateLogin } = require('../validators/user_validator');
const { ValidationError, ConflictError, InvalidCredentialsError } = require('../errors');

function createUserService({ User, saltRounds, jwtSecret } = {}) {
  const rounds = Number(saltRounds || process.env.BCRYPT_SALT) || 12;
  const secret = jwtSecret || process.env.JWT_SECRET || 'dev-storefront-secret';

  function signToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '24h' }
    );
  }

  function publicUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };
  }

  async function register(body = {}) {
    const errors = validateSignup(body);
    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const name = body.name.trim();
    const email = body.email.trim().toLowerCase();
    const role = body.role === 'seller' ? 'seller' : 'buyer';

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      throw new ConflictError('Email already in use');
    }

    const passwordHash = await bcrypt.hash(body.password, rounds);
    const user = await User.create({
      name,
      email,
      password_hash: passwordHash,
      role,
      email_verified: false
    });

    return { user: publicUser(user), token: signToken(user) };
  }

  async function login(body = {}) {
    const errors = validateLogin(body);
    if (Object.keys(errors).length > 0) {
      throw new ValidationError(errors);
    }

    const email = body.email.trim().toLowerCase();
    const user = await User.findOne({ where: { email } });

    // Unknown email and wrong password intentionally return the same error
    // so the response never reveals whether an account exists (FR-006).
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const valid = await bcrypt.compare(body.password, user.password_hash);
    if (!valid) {
      throw new InvalidCredentialsError();
    }

    return { user: publicUser(user), token: signToken(user) };
  }

  function logout() {
    return { message: 'Session ended' };
  }

  async function passwordResetRequest(body = {}) {
    // Always return the same response whether or not the email exists (FR-006).
    return { message: 'If an account exists for that email, a reset link has been sent.' };
  }

  return { register, login, logout, passwordResetRequest };
}

module.exports = { createUserService };
