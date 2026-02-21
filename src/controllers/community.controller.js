import { isValidObjectId } from "mongoose"
import {Community} from "../models/community.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createCommunityPost = asyncHandler(async (req, res) => {
    //create community post
    const {content} = req.body

    if(!content || content?.trim()===""){
        throw new ApiError(400,"Post Content is required.")
    }

    const post = await Community.create({
        owner:req.user._id,
        content
    })

    // we can also give owner data to frontend by using aggregation pipeline

    if(!post){
        throw new ApiError(500,"Error while creating community post.")
    }

    return res.status(201).json(
        new ApiResponse(201,post,"Community Post created successfully.")
    )
})

const getUserCommunityPosts = asyncHandler(async (req, res) => {
    // get user community posts
    const {userId} = req.params;
    
    if(!isValidObjectId(userId)){
        throw new ApiError(400,"Invalid user Id");
    }

    // we can also give owner data to frontend by using aggregation pipeline
    const userPosts = await Community.find({
        owner:userId
    })

    return res.status(200).json(
        new ApiResponse(200,userPosts,"User Community Posts fetched successfully.")
    )
})

const updateCommunityPost = asyncHandler(async (req, res) => {
    // update community post
    const {communityId} = req.params;
    const {newContent} = req.body;
    console.log(communityId)

    if(!communityId || communityId ==="" || newContent?.trim()===""){
        throw new ApiError(400,"CommunityId and new Content is required.");
    }

    if(!isValidObjectId(communityId)){
        throw new ApiError(400,"Invalid community Id");
    }

    const post = await Community.findById(communityId)

    if(!post){
        throw new ApiError(404,"Community post not found.")
    }

    if (post.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to update this community post.")
    }

    post.content = newContent.trim();
    await post.save()

    return res.status(200).json(
        new ApiResponse(200,post,"Community Post updated successfully.")
    )
})

const deleteCommunityPost = asyncHandler(async (req, res) => {
    // delete community post
    const {communityId} = req.params;
    
    if(!communityId){
        throw new ApiError(400,"CommunityId is required.");
    }

    if(!isValidObjectId(communityId)){
        throw new ApiError(400,"Invalid object Id");
    }

    const post = await Community.findById(communityId);

    if(!post){
        throw new ApiError(404,"Community post not found.")
    }

    if (post.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You are not allowed to delete this community post.")
    }

    await post.deleteOne();

    return res.status(200).json(
        new ApiResponse(200,{},"Community Post deleted successfully.")
    )

})

export {
    createCommunityPost,
    getUserCommunityPosts,
    updateCommunityPost,
    deleteCommunityPost
}