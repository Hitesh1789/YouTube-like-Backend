// require('dotenv').config({path:'./.env'})
import connectDB from "./db/index.js";
import {app} from "./app.js";
import dotenv from "dotenv";
dotenv.config({ 
    path:'./.env'
})
 
connectDB()
.then(()=>{
    app.listen(process.env.PORT || 8000,()=>{
        console.log(`Server is running at port: ${process.env.PORT}`);
    })
})
.catch((error)=>{
    console.log("MongoDB connection failed ! ",error);
})


/*
import express from "express"
import mongoose from "mongoose"
import { DB_NAME } from "./constants.js"
const app = express() 

const db = (async ()=>{
    try{
        console.log("Ram")
        await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
        app.on("error",(err)=>{
            console.log("Error after connecting to db",err);
            throw err;
        })
 
        app.listen(process.env.PORT,()=>{
            console.log(`App is listening on port ${process.env.PORT}`)
        })
    }
    catch(error){ 
        console.log("Error while connecting error",error);
        throw error;
    }
})()
*/