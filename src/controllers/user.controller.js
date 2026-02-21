import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";
import {User} from "../models/user.model.js";
import {deletefromCloudinary, uploadonCloudinary} from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const registerUser = asyncHandler(async (req,res)=>{
    //get user details from frontend
    //validation - not empty
    //check if user already exists: username, email
    //check for images, check for avatar
    //upload them to cloudinary, avatar
    //create user object - create entry in db
    //remove password and refresh token field from response
    //check for user creation
    //return res

    const {fullName,email,username,password} = req.body
    if(
        [fullName,email,username,password].some((field)=>field?.trim()==="")
    ){
        throw new ApiError(400,"All Fields are required.")
    }

    const existedUser = await User.findOne({
        $or: [{username},{email}]
    })

    if(existedUser){
        throw new ApiError(409,"User with email or username already exists")
    }

    let avatarLocalPath;
    if(req.files && Array.isArray(req.files.avatar) && req.files.avatar.length>0){
        avatarLocalPath = req.files.avatar[0].path;
    }
    console.log("avatarLocalPath: ",avatarLocalPath)

    let coverImageLocalPath;
    
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length>0){
        coverImageLocalPath = req.files.coverImage[0].path;
        // console.log("Final coverImageLocalPath after change: ",coverImageLocalPath)
    }

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar image file is required.")
    }

    const avatar = await uploadonCloudinary(avatarLocalPath)
    const coverImage = await uploadonCloudinary(coverImageLocalPath)
    // console.log("avatar: ",avatar)
    // console.log("coverImage: ",coverImage)

    if(!avatar){
        throw new ApiError(400,"Avatar image is not uploaded!")
    }

    const user = await User.create({
        fullName,
        avatar:{
            url:avatar.url,
            public_id: avatar.public_id
        },
        coverImage:{
            url:coverImage?.url || "",
            public_id: coverImage?.public_id || ""
        },
        email,
        password,
        username:username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select("-password -refreshToken")

    if(!createdUser){
        throw new ApiError(500,"Something went wrong while registering the user.") 
    }

    return res.status(201).json(
        new ApiResponse(201,createdUser,"User registered Successfully.")
    )
})

const loginUser = asyncHandler(async (req,res)=>{
    //email or username and password -> req.body
    //find user 
    //check password
    //generte access and refresh token
    //send cookies and res

    const {username,email,password} = req.body;

    if(!username && !email){
        throw new ApiError(400,"username or email is required.");
    }
    const user = await User.findOne({
        $or : [{email},{username}]
    })

    if(!user){
        throw new ApiError(404,"User does not exist.")
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid){
        throw new ApiError(401,"Invalid user credentials! Invalid Password")
    }

    const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    if(!loggedInUser){
        throw new ApiError(500,"Something went wrong while login the user.") 
    }
    
    const options = {//2
        httpOnly: true,
        secure: true
    }

    return res.status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new ApiResponse(200,
        {
            user:loggedInUser,
            accessToken,
            refreshToken
        },
        "User logged In successfully.")
    )
})

const generateAccessAndRefreshToken = async (userId) =>{
    try {
        const user = await User.findById(userId); //generateAccessToken
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave : false}) //1

        return {accessToken,refreshToken}

    } 
    catch (error) {
        throw new ApiError(500,"Something went wrong while generating access and refresh token")
    }
}

const logoutUser = asyncHandler(async (req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken : undefined
            }
        },
        {
            new : true
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(new ApiResponse(200,{},"User logout successfully"))
})

const refreshAccessToken = asyncHandler(async (req,res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if(!incomingRefreshToken){
        throw new ApiError(401,"Unauthorized request!");
    }

    try{
        const decodedToken = jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)

        const user = await User.findById(decodedToken?._id)
            
        if(!user){
            throw new ApiError(401,"Invalid refresh token!")
        }

        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401,"Refresh token is expired or used.")
        }

        const options = {
            httpOnly:true,
            secure:true
        }

        const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user._id);

        return res.status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",refreshToken,options)
        .json(new ApiResponse(200,
            {accessToken,refreshToken},
            "Access and refresh token refreshed."
        ))

    } 
    catch (error) {
        throw new ApiError(401,error?.message || "Invalid refresh token")
    }
})

const changeCurrentPassword = asyncHandler(async (req,res)=>{
    const {oldPassword,newPassword} = req.body
    
    const user = await User.findById(req.user._id)
    
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    
    if(!isPasswordCorrect){
        throw new ApiError(401,"Incorrect Password!")
    }

    user.password = newPassword
    user.save({validateBeforeSave:false})
    return res.status(200).json(
        new ApiResponse(200,{},"User password updated succesfully.")
    )
})

const getCurrentUser = asyncHandler(async (req,res)=>{
    return res.status(200).json(
        new ApiResponse(200,req.user,"User fetched succesfully")
    )
})

const updateAccountDetails = asyncHandler(async (req,res)=>{
    const {fullName,email} = req.body

    if(!fullName || !email){
        throw new ApiError("All fields are required.")
    }
    
    const user = await User.findByIdAndUpdate(req.user?._id,
        {
            $set:{
                fullName,
                email
            }
        },
        {new:true}
    ).select("-password")

    return res.status(200).json(new ApiResponse(200,user,"Account details updated successfully."))

})

const  updateUserAvatar = asyncHandler(async (req,res)=>{
    const avatarLocalPath = req.file?.path;
    
    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar image is missing.")
    }

    const avatar = await uploadonCloudinary(avatarLocalPath)

    if(!avatar.url){
        throw new ApiError(400,"Error while uploading avatar image to cloudinary")
    }
    
    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar:{
                    url : avatar.url,
                    public_id : avatar.public_id
                }
            }
        },
        {new: false}
    ).select("-password")
    
    //delete old avatar
    const deletedAvatar = await deletefromCloudinary(user.avatar.public_id)
    
    if(!deletedAvatar){
        throw new ApiError(400,"Error while deleting old avatar");
    }

    //send new avatar url and public_id to frontend
    user.avatar = {
        url:avatar.url,
        public_id:avatar.public_id
    }

    return res.status(200)
    .json(new ApiResponse(200,user,"Avatar image updated successfully"))
})

const  updateUserCoverImage = asyncHandler(async (req,res)=>{
    const coverImageLocalPath = req.file?.path;
    
    if(!coverImageLocalPath){
        throw new ApiError(400,"Cover image is missing.")
    }
    
    const coverImage = await uploadonCloudinary(coverImageLocalPath)

    if(!coverImage.url){
        throw new ApiError(400,"Error while uploading cover image to cloudinary")
    }
    
    
    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage:{
                    url:coverImage.url,
                    public_id:coverImage.public_id
                }
            }
        },
        {new: false}
    ).select("-password")
    
    //Delete old cover image
    const deletedCoverImage = await deletefromCloudinary(user.coverImage.public_id)
    
    
    if(!deletedCoverImage){
        throw new ApiError(400,"Error while deleting old coverImage.");
    }

    //send new avatar url and public_id to frontend
    user.coverImage = {
        url:coverImage.url,
        public_id:coverImage.public_id
    }

    return res.status(200)
    .json(new ApiResponse(200,user,"Cover image updated successfully"))
})

const getUserChannelProfile = asyncHandler(async (req,res)=>{
    const {username} = req.params;

    if(!username?.trim()){
        throw new ApiError(400,"Username is missing.")
    }

    const channel = await User.aggregate([
        {
            $match: {
                username: username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from: "subscriptions",
                localField:"_id",
                foreignField:"channel",
                as: "subscribers"
            }
        },
        {
            $lookup: {
                from:"subscriptions",
                localField: "_id",
                foreignField:"subscriber",
                as:"subscribedTo"
            }
        },
        {
            $addFields:{
                subscribersCount: {
                    $size : "$subscribers",
                },
                subscribersToCount:{
                    $size : "$subscribedTo"
                },
                isSubscribed:{
                    $cond : {
                        if: {$in : [req.user?._id,"$subscribers.subscriber"]},
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                fullName:1,
                username:1,
                avatar:1,
                coverImage:1,
                subscribersCount:1,
                subscribersToCount:1,
                isSubscribed:1,
                email:1
            }
        }
    ])

    if(!channel?.length){
        throw new ApiError(404,"Channel does not exist.")
    }

    return res.status(200).json(new ApiResponse(200,channel[0],"User channel fetched successfully."))
})

const getWatchHistory = asyncHandler(async (req,res)=>{
    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user?._id)
            }
        },
        {
            $lookup : {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup : {
                            from:"users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline:[
                                {
                                    $project:{ //Check by writing outside too
                                        fullName:1,
                                        username:1,
                                        avatar:1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields:{
                            owner :{
                                $first : "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res.status(200)
    .json(new ApiResponse(200,user[0].watchHistory,"Watch History fetched successfully."))
})
 
export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage ,
    getUserChannelProfile,
    getWatchHistory
}
