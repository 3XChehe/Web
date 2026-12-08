/**
 * Chạy demo local không cần MongoDB Atlas:
 * - Khởi động MongoDB Memory Server (dữ liệu nằm trong RAM, mất khi tắt process).
 * - Seed dữ liệu mẫu.
 * - Backend: http://localhost:3001
 * - Frontend: http://localhost:5500 (Express static, tách origin để kiểm tra CORS/preflight)
 *
 * Chỉ dùng cho môi trường phát triển/chụp ảnh minh họa.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.PORT = process.env.PORT || "3001";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || crypto.randomBytes(48).toString("hex");
process.env.ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || "3600";
process.env.CORS_ORIGINS =
  process.env.CORS_ORIGINS ||
  "http://127.0.0.1:5500,http://localhost:5500";
process.env.SEED_PASSWORD = process.env.SEED_PASSWORD || "Rbac@2026";

const app = require("./server");
const { seedDatabase } = require("./seed");

async function main() {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("it4409_rbac");

  await mongoose.connect(process.env.MONGODB_URI);
  await seedDatabase(process.env.SEED_PASSWORD);
  fs.writeFileSync(
    path.join(__dirname, ".dev-mongo-uri"),
    process.env.MONGODB_URI,
    "utf8"
  );
  console.log("Đã seed dữ liệu demo.");
  console.log("Tài khoản super-admin: caocong2508@gmail.com / Rbac@2026");

  await new Promise((resolve) => {
    app.listen(Number(process.env.PORT), resolve);
  });
  console.log(`Backend: http://localhost:${process.env.PORT}`);

  const frontend = express();
  frontend.use(express.static(path.join(__dirname, "..", "frontend")));
  await new Promise((resolve) => {
    frontend.listen(5500, resolve);
  });
  console.log("Frontend: http://localhost:5500");
  console.log("Nhấn Ctrl+C để dừng.");
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
