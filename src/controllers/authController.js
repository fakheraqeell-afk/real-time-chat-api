import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/data-source.js";
import { User } from "../models/user.js";
import { catchAsync } from "../utils/catchAsync.js";
import { AppError } from "../utils/AppError.js";
import { ObjectId } from "mongodb";

const userRepo = AppDataSource.getMongoRepository(User);

//Register
export const register = catchAsync(async (req, res) => {
    const {name , email, password} = req.body;

    // Check if user already exists
    const existingUser = await userRepo.findOneBy({ email });
    if(existingUser) throw new AppError("Email is already registered", 409);
    
    // Hash pass
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = userRepo.create({
    name,
    email,
    password: hashedPassword
});

    await userRepo.save(user);
    res.status(201).json({
        success: true,
        message: "Account created successfully"
    });
});



//Login
export const login = catchAsync(async (req, res) => {
    const {email, password} = req.body;

    // Find user
    const user = await userRepo.findOneBy({ email });
    if(!user) throw new AppError("Invalid email or password", 401);

    // Check Password
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if(!isPasswordCorrect) throw new AppError("Invalid email or password", 401);

    // Generate JWT
    const token = jwt.sign(
        {id: user._id},
        process.env.JWT_SECRET,
        {expiresIn: process.env.JWT_EXPIRE}
    );

    res.status(200).json({
        success: true,
        message: "Login successful",
        token
    })
    
});

//Get user
export const getMe = catchAsync(async(req, res) => {
    const user = await userRepo.findOneBy({
        _id: new ObjectId(req.user.id)
    });

    if(!user) throw new AppError("User not found", 404);

    res.status(200).json({
        success: true,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            profileImage: user.profileImage,
            isOnline: user.isOnline,
            lastSeen: user.lastSeen
        }
    });
    
});