import mongoose, { isValidObjectId } from "mongoose"
import { Like } from "../models/like.model.js"
import { Video } from "../models/video.model.js"
import { Community } from "../models/community.model.js"
import { Comment } from "../models/comment.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //toggle like on video

    if (!videoId) {
        throw new ApiError(400, "VideoId is required.");
    }

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid id format.");
    }

    const video = await Video.findById(videoId)
    if (!video) {
        throw new ApiError(404, "Video not found")
    }

    const existingLike = await Like.findOneAndDelete({ video: videoId, likedBy: req.user._id });

    //if like exists we need to delete it
    let result;
    if (existingLike) {
        result = { liked: false }
    }
    else {

        // Check videoId exists
        await Like.create({
            video: videoId,
            likedBy: req.user._id
        })
        result = { liked: true }
    }

    if (!result) {
        throw new ApiError(500, "Something went wrong while toogling Video Like.")
    }

    return res.status(200).json(
        new ApiResponse(200, result, "Video status tooogled successfully.")
    )
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params
    // toggle like on comment
    if (!commentId) {
        throw new ApiError(400, "CommentId is required.");
    }

    if (!isValidObjectId(commentId)) {
        throw new ApiError(404, "Invalid id format.");
    }

    const comment = await Comment.findById(commentId)
    if (!comment) {
        throw new ApiError(404, "Comment not found")
    }

    const existingLike = await Like.findOneAndDelete({ comment: commentId, likedBy: req.user._id });

    //if like exists we need to delete it
    let result;
    if (existingLike) {
        result = { liked: false }
    }
    else {
        // Check commentId exists
        await Like.create({
            comment: commentId,
            likedBy: req.user._id
        })
        result = { liked: true }
    }

    if (!result) {
        throw new ApiError(500, "Something went wrong while toogling Comment Like.")
    }

    return res.status(200).json(
        new ApiResponse(200, result, "Comment status tooogled successfully.")
    )
})

const toggleCommunityLike = asyncHandler(async (req, res) => {
    const { communityId } = req.params

    // toggle like on community
    if (!communityId) {
        throw new ApiError(400, "CommunityId is required.");
    }

    if (!isValidObjectId(communityId)) {
        throw new ApiError(404, "Invalid id format.");
    }

    const post = await Community.findById(communityId)
    if (!post) {
        throw new ApiError(404, "Community post not found")
    }

    const existingLike = await Like.findOneAndDelete({ community: communityId, likedBy: req.user._id });

    //if like exists we need to delete it
    let result;
    if (existingLike) {
        result = { liked: false }
    }
    else {
        // Check communityId exists 
        await Like.create({
            community: communityId,
            likedBy: req.user._id
        })
        result = { liked: true }
    }

    if (!result) {
        throw new ApiError(500, "Something went wrong while toogling Co Like.")
    }

    return res.status(200).json(
        new ApiResponse(200, result, "Community status tooogled successfully.")
    )
})

const getLikedVideos = asyncHandler(async (req, res) => {
    // get all liked videos
    const likedVideos = await Like.aggregate([
        {
            $match: {
                likedBy: new mongoose.Types.ObjectId(req.user._id),
                comment: null,
                community: null
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "likedVideo",
                pipeline: [
                    {
                        $project: {
                            videoFile: 1,
                            thumbnail: 1,
                            title: 1,
                            description: 1,
                            duration: 1,
                            views: 1,
                            owner: 1,
                            createdAt: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                videoData: {
                    $first: "$likedVideo",
                }
            }
        },
        {
            $project: {
                videoData: 1
            }
        },
    ])

    return res.status(200).json(new ApiResponse(200, { likedVideos: likedVideos }, "User liked videos fetched successfully."))
})

export {
    toggleCommentLike,
    toggleCommunityLike,
    toggleVideoLike,
    getLikedVideos
}