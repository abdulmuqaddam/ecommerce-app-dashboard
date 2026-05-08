import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// --- SIGNUP LOGIC ---
export const signup = async (req, res) => {
  const { name, email, password } = req.body;
  console.log("Signup Attempt for:", email);

  try {
    // 1. Validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // 2. Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // 3. Hash Password (12 salt rounds is secure)
    const hashedPassword = await bcrypt.hash(password, 12);

    // 4. Create User
    const newUser = await User.create({ 
      name, 
      email, 
      password: hashedPassword 
    });

    // 5. Token generation
    const token = jwt.sign(
      { id: newUser._id, role: newUser.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    );

    // Frontend ko data bhejte waqt password nikal dena behtar hai
    const userWithoutPassword = newUser.toObject();
    delete userWithoutPassword.password;

    res.status(201).json({ 
      result: userWithoutPassword, 
      token, 
      message: "User created successfully" 
    });

  } catch (error) {
    console.error("Signup Error Detail:", error);
    res.status(500).json({ message: "Internal Server Error during signup" });
  }
};

// --- LOGIN LOGIC ---
export const login = async (req, res) => {
  const { email, password } = req.body;
  console.log("Login Attempt for:", email);

  try {
    // 1. Validation
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // 2. Find User
    const existingUser = await User.findOne({ email });
    if (!existingUser) {
      return res.status(404).json({ message: "User doesn't exist" });
    }

    // 3. Compare Password
    // password: Plain text from frontend
    // existingUser.password: Hashed string from DB
    const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);

    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid Password. Please try again." });
    }

    // 4. Token generation
    const token = jwt.sign(
      { id: existingUser._id, role: existingUser.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    );

    // Password ko response se remove karna professional practice hai
    const userWithoutPassword = existingUser.toObject();
    delete userWithoutPassword.password;

    res.status(200).json({ 
      result: userWithoutPassword, 
      token, 
      message: "Login successful" 
    });

  } catch (error) {
    console.error("Login Error Detail:", error);
    res.status(500).json({ message: "Internal Server Error during login" });
  }
};