const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req,res,next) => {
    try{
        const token = req.headers.authorization?.split(' ')[1];
        if(!token) return res.status(401).json({error : "invalid token"});
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const user = await User.findById(decoded.id)
        if(!user) return res.status(404).json({error : "No user found"})
        req.user = user;
        next();
    }
    catch(err){
        return res.status(500).json({error: err.message});
    }
}

module.exports = protect
