import mongoose from "mongoose";

const StudentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    image: { type: String, default: "" },
    subscription: { type: String, default: "free" },
    phone: { type: String, default: "" },
    paymentStatus: { type: String, default: "free" },
  },
  { timestamps: true }
);

if (mongoose.models.Student) {
  delete mongoose.models.Student;
}
const StudentModel = mongoose.model("Student", StudentSchema, "users");

// Register User model alias to allow populate("userId") to work in Subscription models
if (mongoose.models.User) {
  delete mongoose.models.User;
}
mongoose.model("User", StudentSchema, "users");

export default StudentModel;
