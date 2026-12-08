import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";

export const authMiddleware = (req, res, next) => {
    // Get token from Authorization header
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
        return next(new AppError("You are not logged in", 401));
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Store user information in request
        req.user = decoded;

        next();

    } catch (error) {
        return next(new AppError("Invalid or expired token", 401));
    }
};