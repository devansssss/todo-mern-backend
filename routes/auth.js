const express = require('express');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');



const router = express.Router();

router.post("/register", async (req,res) => {
    try{
        const {name,email,password} = req.body;
        const hashedpassword = await bcrypt.hash(password,10);
        const newUser = new User({
            name : name,
            email : email,
            password : hashedpassword
        })
        const savedUser = await newUser.save()
        const token = jwt.sign({id : savedUser._id}, process.env.JWT_SECRET);
        return res.status(201).json(token);
    }
    catch(err){
        return res.status(500).json({error:err.message})
    }
})


router.post("/login", async (req,res) => {
    try{
        const {email,password} = req.body;
        const user = await User.findOne({email});
        if(!user) return res.status(404).json({error: "User not found"});

        const isMatch = await bcrypt.compare(password,user.password);
        if(isMatch){
            const token = jwt.sign({id: user._id}, process.env.JWT_SECRET);
            return res.status(200).json(token);
        }
        else{
            return res.status(401).json({error : "incorrect password"})
        }
    }
    catch(err){
        return res.status(500).json({error:err.message})
    }
})

module.exports = router
