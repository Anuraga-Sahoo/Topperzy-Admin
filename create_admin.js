const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function main() {
  const args = process.argv.slice(2);
  const email = args[0];
  const password = args[1];

  if (!email || !password) {
    console.log("Usage: node create_admin.js <email> <password>");
    console.log("Example: node create_admin.js administrator@gmail.com MySecretPassword123!");
    process.exit(1);
  }

  const uri = "mongodb+srv://setwindowsofficial:Anurag@cluster0.r2smljl.mongodb.net/database";
  console.log(`Connecting to database to add admin: ${email}...`);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection.db;

    // Check if admin already exists
    const existing = await db.collection("admins").findOne({ email: email.toLowerCase() });
    const hashedPassword = await bcrypt.hash(password, 10);

    if (existing) {
      // Update password
      await db.collection("admins").updateOne(
        { _id: existing._id },
        { $set: { password: hashedPassword, updatedAt: new Date() } }
      );
      console.log(`\n[SUCCESS] Administrator account for "${email}" already existed. Password updated successfully!`);
    } else {
      // Insert new admin
      const result = await db.collection("admins").insertOne({
        email: email.toLowerCase(),
        password: hashedPassword,
        name: email.split("@")[0],
        avatar: "",
        createdAt: new Date(),
        updatedAt: new Date()
      });
      console.log(`\n[SUCCESS] New administrator account created successfully!`);
      console.log(`ID: ${result.insertedId}`);
      console.log(`Email: ${email}`);
    }
  } catch (err) {
    console.error("\n[ERROR] Failed to save admin:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected.");
  }
}

main();
