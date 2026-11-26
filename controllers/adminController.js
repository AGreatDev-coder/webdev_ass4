const User = require('../models/User');
const Note = require('../models/Note');

// @desc    Get all users (Admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json({
      count: users.length,
      users
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching users', error: error.message });
  }
};

// @desc    Get all notes across all users (Admin only)
// @route   GET /api/admin/notes
// @access  Private/Admin
exports.getAllNotes = async (req, res) => {
  try {
    const notes = await Note.find().populate('owner', 'username email').sort({ createdAt: -1 });
    return res.status(200).json({
      count: notes.length,
      notes
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching notes', error: error.message });
  }
};

// @desc    Get system statistics (Admin only)
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getSystemStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalNotes = await Note.countDocuments();
    return res.status(200).json({
      totalUsers,
      totalNotes,
      serverTime: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime())
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching stats', error: error.message });
  }
};
