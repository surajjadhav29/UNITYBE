const MOBILE_REGEX = /^[6-9]\d{9}$/;

function normalizeMobile(mobile) {
  return String(mobile ?? '')
    .replace(/\D/g, '')
    .slice(-10);
}

function isValidIndianMobile(mobile) {
  return MOBILE_REGEX.test(normalizeMobile(mobile));
}

module.exports = { normalizeMobile, isValidIndianMobile, MOBILE_REGEX };