const AppError = require("../../../utils/AppError");
const authService = require("../service/auth.service");

exports.register = async (req, res, next) => {
    try {
        const user = await authService.registerUser(req.body);
        res.status(201).json(user);
    } catch (error) {
        throw new AppError(error.message, 500);
    }
};

exports.login = async (req, res, next) => {
    try {
        const user = await authService.loginUser(req.body);
        res.status(200).json(user);
    } catch (error) {
        throw new AppError(error.message, 500);
    }
};

exports.adminLogin = async (req, res, next) => {
    try {
        const user = await authService.loginUser(req.body, ["admin"]);
        res.status(200).json(user);
    } catch (error) {
        throw new AppError(error.message, 500);
    }
};

exports.createStaffUser = async (req, res, next) => {
    try {
        const user = await authService.createStaffUser(req.body);
        res.status(201).json(user);
    } catch (error) {
        throw new AppError(error.message, 500);
    }
};
