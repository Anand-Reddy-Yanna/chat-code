import mongoose from "mongoose";

const connectDb = async (retries = 5): Promise<void> => {
  const url = process.env.MONGO_URI;

  if (!url) {
    console.error("MONGO_URI is not defined in environment variables");
    return;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await mongoose.connect(url, {
        dbName: "Chatappmicroserviceapp",
        serverSelectionTimeoutMS: 10000,
      });
      console.log("✅ Connected to MongoDB");
      return;
    } catch (error: any) {
      console.error(`❌ MongoDB connection attempt ${attempt}/${retries} failed:`, error?.message || error);
      if (attempt < retries) {
        console.log(`Retrying in 5 seconds...`);
        await new Promise((res) => setTimeout(res, 5000));
      } else {
        console.error("❌ All MongoDB connection attempts failed. Running without DB – some features will be unavailable.");
      }
    }
  }
};

export default connectDb;
