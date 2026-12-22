const { User, ROLES } = require('../models/User');
const { signAccessToken } = require('../utils/jwt');

function tokenPayloadForUser(user) {
  const id = user._id.toString();
  return {
    sub: id,
    id,
    email: user.email,
    role: user.role,
  };
}

function publicUser(user) {
  return User.toPublicProfile(user);
}

async function login(req, res) {
  const email = String(req.body.email ?? '')
    .trim()
    .toLowerCase();
  const password = String(req.body.password ?? '');

  if (!email || !password) {
    res.status(400).json({ ok: false, message: 'Email and password are required.' });
    return;
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    res.status(401).json({ ok: false, message: 'Invalid email or password.' });
    return;
  }
  if (user.status !== 'active') {
    res.status(403).json({ ok: false, message: 'This account is deactivated.' });
    return;
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    res.status(401).json({ ok: false, message: 'Invalid email or password.' });
    return;
  }

  const token = signAccessToken(tokenPayloadForUser(user));
  res.json({
    ok: true,
    token,
    user: publicUser(user),
  });
}

async function register(req, res) {
  const name = String(req.body.name ?? '').trim();
  const email = String(req.body.email ?? '')
    .trim()
    .toLowerCase();
  const password = String(req.body.password ?? '');
  const role = String(req.body.role ?? '').trim();
  const phone = String(req.body.phone ?? '').trim();

  if (!name || !email || !password || !role) {
    res.status(400).json({ ok: false, message: 'Name, email, password, and role are required.' });
    return;
  }
  if (!ROLES.includes(role)) {
    res.status(400).json({
      ok: false,
      message: `Role must be one of: ${ROLES.join(', ')}.`,
    });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ ok: false, message: 'Password must be at least 8 characters.' });
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(409).json({ ok: false, message: 'A user with this email already exists.' });
    return;
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    phone,
    status: 'active',
  });

  res.status(201).json({
    ok: true,
    user: publicUser(user),
  });
}

async function me(req, res) {
  res.json({ ok: true, user: publicUser(req.auth.user) });
}

module.exports = { login, register, me };