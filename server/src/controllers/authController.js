import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';

function signToken(id) {
  return jwt.sign({ id }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

// POST /api/v1/auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user._id);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.nombre,
        email: user.email,
        role: user.role,
        departmentCode: user.departmentCode || null,
        departmentName: user.departmentName || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/v1/auth/me
export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    res.json({
      user: {
        id: user._id,
        name: user.nombre,
        email: user.email,
        role: user.role,
        departmentCode: user.departmentCode || null,
        departmentName: user.departmentName || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/v1/auth/register  (admin only — creates coordinators/viewers)
export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'viewer',
    });

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
}
