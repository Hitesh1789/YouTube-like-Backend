import mongoose, { isValidObjectId } from "mongoose"
import { Subscription } from "../models/subscription.model.js"
import { User } from "../models/user.model.js"
import { ApiError } from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { asyncHandler } from "../utils/asyncHandler.js"

const toggleSubscription = asyncHandler(async (req, res) => {
    const { channelId } = req.params
    // toggle subscription

    if (!channelId) {
        throw new ApiError(400, "ChannelId is required.")
    }

    if (!isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid ID format.")
    }

    const channel = await User.findById(channelId);
    if (!channel) {
        throw new ApiError(404, "Channel not found.")
    }

    if (channelId === req.user._id.toString()) {
        throw new ApiError(400, "You cannot subscribe to your own channel.");
    }


    const isSubscriber = await Subscription.findOneAndDelete({
        channel: channelId,
        subscriber: req.user._id
    })

    let result;
    if (isSubscriber) {
        result = { subscribed: false };
    }
    else {
        await Subscription.create({
            subscriber: req.user._id,
            channel: channelId
        })
        result = { subscribed: true };
    }

    if (!result) {
        throw new ApiError(500, "Something went wrong while toogling subscription.")
    }

    return res.status(200).json(
        new ApiResponse(200, result, "Subscription tooogled successfully.")
    )

})

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const { channelId } = req.params
    if (!channelId) {
        throw new ApiError(400, "ChannelId is required.")
    }

    if (!isValidObjectId(channelId)) {
        throw new ApiError(400, "Invalid ID format.")
    }

    const channel = await User.findById(channelId);
    if (!channel) {
        throw new ApiError(404, "Channel not found.")
    }

    const subscribers = await Subscription.aggregate([
        {
            $match: { channel: new mongoose.Types.ObjectId(channelId) }
        },
        {
            $lookup: {
                from: "users",
                localField: "subscriber",
                foreignField: "_id",
                as: "subscriberData",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                subscriber: {
                    $first: "$subscriberData",
                }
            }
        },
        {
            $project: {
                subscriber: 1
            }
        },
    ])

    return res.status(200).json(new ApiResponse(200, { subscribers }, "Channel Subscribers fetched successfully."))
})

const getSubscribedChannels = asyncHandler(async (req, res) => {
    // return channel list to which user has subscribed
    const { subscriberId } = req.params

    if (!subscriberId) {
        throw new ApiError(400, "SubscriberId is required.")
    }

    if (!isValidObjectId(subscriberId)) {
        throw new ApiError(400, "Invalid subscriberID format.")
    }

    const subscriber = await User.findById(subscriberId);
    if (!subscriber) {
        throw new ApiError(404, "Subscriber not found.")
    }

    const subscribedChannels = await Subscription.aggregate([
        {
            $match: { subscriber: new mongoose.Types.ObjectId(subscriberId) }
        },
        {
            $lookup: {
                from: "users",
                localField: "channel",
                foreignField: "_id",
                as: "channelData",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                subscribedChannels: {
                    $first: "$channelData",
                }
            }
        },
        {
            $project: {
                subscribedChannels: 1
            }
        },
    ])

    return res.status(200).json(new ApiResponse(200, { subscribedChannels }, "Subscribed channels fetched successfully."))

})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}