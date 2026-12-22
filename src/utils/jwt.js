const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

const ACCESS_TOKEN_TTL = '7d';

function signAccessToken(payload) {
  return jwt.sign(payload, jwtSecret(), { expiresIn: ACCESS_TOKEN_TTL });
}

function verifyAccessToken(token) {
  return jwt.verify(token, jwtSecret());
}

module.exports = { signAccessToken, verifyAccessToken, ACCESS_TOKEN_TTL };