import { v2 as cloudinary } from "cloudinary";
import fs from "fs"

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})

const uploadonCloudinary = async function (localFilePath) {
    try {
        if (!localFilePath) return null;
        
        //uplaod the file on cloudinary
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        })

        // remove the locally save temporary file
        if (fs.existsSync(localFilePath)) {
            await fs.promises.unlink(localFilePath);
        }
        return response;
    }
    catch (err) {
        // delete if exists (safe cleanup)
        if (localFilePath && fs.existsSync(localFilePath)) {
            await fs.promises.unlink(localFilePath);
        }
        return null;
    }

}

const deletefromCloudinary = async function (publicId) {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    }
    catch (error) {
        console.error('Error while deleting resources from Cloudinary:', error);
        throw error;
    }
}


export {uploadonCloudinary, deletefromCloudinary}