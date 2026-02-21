import mongoose from "mongoose"
import { Video } from "../models/video.model.js"
import { Subscription } from "../models/subscription.model.js"
import { Like } from "../models/like.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"

const getChannelStats = asyncHandler(async (req, res) => {
    // Get the channel stats like total video views, total subscribers, total videos, total likes etc.
    const totalSubscribers = await Subscription.countDocuments({
        channel: req.user._id
    })

    const totalVideos = await Video.countDocuments({
        owner: req.user._id
    })

    const totalLikes = await Like.aggregate([
        {
            $match: {
                comment: null,
                community: null,
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            owner: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                video_owner: {
                    $first: "$owner"
                }
            },
        },
        {
            $match: {
                video_owner: { $ne: null },
                "video_owner.owner": new mongoose.Types.ObjectId(req.user._id)
            }
        }

    ])

    const videoViews = await Video.aggregate([
        {
            $match: { owner: req.user._id }
        },
        {
            $group: {
                _id: null,
                totalViews: { $sum: "$views" }
            }
        }
    ])

    const totalVideoViews = videoViews[0]?.totalViews || 0;



    return res.status(200).json(
        new ApiResponse(200, {
            totalSubscribers,
            totalLikes: totalLikes.length,
            totalVideos,
            totalVideoViews,
        },
            "Channel Stats fetched successfully.")
    )
})

const getChannelVideos = asyncHandler(async (req, res) => {
    // Get all the videos uploaded by the channel
    const channelVideos = await Video.find({
        owner: req.user._id
    })

    return res.status(200).json(
        new ApiResponse(200, channelVideos, "Channel Videos fetched successfully.")
    )
})

export {
    getChannelStats,
    getChannelVideos
}