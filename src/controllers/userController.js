import { AppDataSource } from "../config/data-source.js";
import { catchAsync } from "../utils/catchAsync.js";
import { User } from "../models/user.js";
import { ObjectId } from "mongodb";
import { AppError } from "../utils/AppError.js";

const userRepo = AppDataSource.getMongoRepository(User);

// Search users
export const searchUser = catchAsync(async(req, res) => {
    const {search} = req.query;

    const users = await userRepo.find();

    const filteredUsers = users.filter((user) => 
        user.name.toLowerCase().includes(search?.toLowerCase() || "") ||
        user.email.toLowerCase().includes(search?.toLowerCase() || "")
    );

    res.status(200).json({
        success: true,
        results: filteredUsers.length,
        users: filteredUsers.map((user) => ({
            id: user._id,
            name: user.name,
            email: user.email,
            profileImage: user.profileImage,
            isOnline: user.isOnline
        }))
    });
});

// Update profile
export const updateProfile = catchAsync(async(req, res) => {
    const {name, profileImage} = req.body;

    const user = await userRepo.findOneBy({
        _id: new ObjectId(req.user.id)
    })

    if(!user) throw new AppError("User not found", 404);

    if(name) user.name = name;
    
    if (profileImage !== undefined) {
    user.profileImage = profileImage;
}

    await userRepo.save(user);

    res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            profileImage: user.profileImage
        }
    });
    
});