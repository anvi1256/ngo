const { validationResult } = require('express-validator');
const User = require('../../models/User');
const NGO = require('../../models/NGO');
const { generateToken } = require('../../middleware/auth');
const sendEmail = require('../../utils/sendEmail');
const { successResponse, errorResponse } = require('../../utils/pagination');

const sendTokenResponse = (user, statusCode, res, message) => {
  const token = generateToken(user._id);

  const options = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  res.cookie('token', token, options);

  return successResponse(
    res,
    {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        ngoProfile: user.ngoProfile,
        lastLogin: user.lastLogin,
      },
    },
    message,
    statusCode
  );
};

// @desc    Register user/ngo
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, email, password, role, organizationName, registrationNumber, category } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 'Email already registered', 400);
    }

    const userData = { name, email, password, role: role || 'user' };

    const user = new User(userData);

    // Attach NGO profile if role is ngo
    if (role === 'ngo') {
      if (!organizationName) {
        return errorResponse(res, 'Organization name is required for NGO registration', 400);
      }
      
      const ngo = await NGO.create({
        owner: user._id,
        name: organizationName,
        category: category || 'Other',
        description: `${organizationName} is an emerging NGO dedicated to making a positive impact.`,
        verificationStatus: 'pending',
        address: { city: 'Specify City', state: 'Specify State' },
        registrationNumber: registrationNumber || undefined
      });
      
      user.ngoProfile = { organizationName, registrationNumber, category, ngoId: ngo._id };
    }

    await user.save();

    // Send Welcome Email
    await sendEmail({
      to: user.email,
      subject: 'Welcome to the NGO Verification Platform!',
      html: `
        <h2>Welcome, ${user.name}!</h2>
        <p>Thank you for joining our platform.</p>
        <p>${user.role === 'ngo' ? 'Please ensure your profile is fully complete and documents are uploaded for admin verification.' : 'Start discovering and verifying NGOs today to make safe donations!'}</p>
        <br/>
        <p>Best Regards,</p>
        <p>NGO Verification Team</p>
      `,
    });

    return sendTokenResponse(user, 201, res, 'Registration successful');
  } catch (err) {
    console.error('Register error:', err);
    return errorResponse(res, err.message || 'Registration failed', 500);
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    if (!user.isActive) {
      return errorResponse(res, 'Your account has been deactivated', 403);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 'Invalid credentials', 401);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return sendTokenResponse(user, 200, res, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    return errorResponse(res, 'Login failed', 500);
  }
};

// @desc    Get current user profile
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    return successResponse(res, user, 'Profile fetched');
  } catch (err) {
    return errorResponse(res, 'Failed to fetch profile', 500);
  }
};

// @desc    Update profile
// @route   PUT /api/v1/auth/me
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, ngoProfile } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (ngoProfile && req.user.role === 'ngo') updateData.ngoProfile = { ...req.user.ngoProfile, ...ngoProfile };

    const user = await User.findByIdAndUpdate(req.user.id, updateData, { new: true, runValidators: true });
    return successResponse(res, user, 'Profile updated');
  } catch (err) {
    return errorResponse(res, err.message || 'Update failed', 500);
  }
};

// @desc    Logout user / clear cookie
// @route   POST /api/v1/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  return successResponse(res, null, 'Logged out successfully');
};
