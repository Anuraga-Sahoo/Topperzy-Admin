import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled"],
      default: "active",
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
    },
    deleteAfter: {
      type: Date,
      expires: 0, // Automatically deletes the document when current time >= deleteAfter
    },
  },
  { timestamps: true }
);

if (mongoose.models.Subscription) {
  delete mongoose.models.Subscription;
}

export default mongoose.model("Subscription", subscriptionSchema);
