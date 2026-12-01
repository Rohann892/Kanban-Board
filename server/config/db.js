import mongoose from "mongoose";

const connectToDb = async () => {
    const uri = process.env.MONGO_URI;

    if (!uri) {
        console.error("DB connection failed: MONGO_URI is not set");
        process.exit(1);
    }

    const isSrv = uri.startsWith("mongodb+srv://");

    try {
        await mongoose.connect(uri, {
            ...(isSrv ? { tls: true, tlsAllowInvalidCertificates: true } : {}),
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000,
            socketTimeoutMS: 45000,
            retryWrites: true,
        });
        console.log("MongoDB connected!");
    } catch (error) {
        console.error("DB connection failed:", error);
        process.exit(1);
    }
};

export default connectToDb;
