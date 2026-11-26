const express = require('express');
const router = express.Router();
const { getAllUsers, getAllNotes, getSystemStats } = require('../controllers/adminController');
const verifyToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/rbac');

// Admin routes require both a valid token and the 'admin' role
router.use(verifyToken);
router.use(authorizeRoles('admin'));

router.get('/users', getAllUsers);
router.get('/notes', getAllNotes);
router.get('/stats', getSystemStats);

module.exports = router;
