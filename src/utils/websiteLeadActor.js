const { User } = require('../models/User');

let cachedActorId = null;

/** Admin user attributed as creator for anonymous website lead submissions. */
async function getWebsiteLeadActor() {
  if (cachedActorId) {
    const user = await User.findById(cachedActorId);
    if (user) return user;
  }
  const admin = await User.findOne({ email: 'admin@unityauto.com', status: 'active' });
  if (!admin) {
    throw new Error('No active admin user for website leads. Run seed:admin.');
  }
  cachedActorId = admin._id;
  return admin;
}

module.exports = { getWebsiteLeadActor };