require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Permission = require("./models/Permission");
const Role = require("./models/Role");
const User = require("./models/User");

const PERMISSIONS = [
  ["users:read", "Xem danh sách và chi tiết người dùng"],
  ["users:create", "Tạo người dùng"],
  ["users:update", "Sửa thông tin, khóa/mở khóa người dùng"],
  ["users:delete", "Xóa người dùng"],
  ["roles:read", "Xem vai trò và quyền của vai trò"],
  ["roles:create", "Tạo vai trò"],
  ["roles:update", "Sửa vai trò, thay bộ quyền của vai trò"],
  ["roles:delete", "Xóa vai trò"],
  ["roles:assign", "Gán / gỡ vai trò cho người dùng"],
  ["permissions:read", "Xem danh mục quyền"],
].map(([code, description]) => ({
  code,
  resource: code.split(":")[0],
  action: code.split(":")[1],
  description,
}));

const ROLES = [
  {
    code: "super-admin",
    name: "Quản trị viên tối cao",
    description: "Toàn quyền quản trị hệ thống",
    isSystem: true,
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: "user-manager",
    name: "Quản lý người dùng",
    description: "Quản lý tài khoản và gán vai trò trong phạm vi quyền",
    isSystem: true,
    permissions: [
      "users:read",
      "users:create",
      "users:update",
      "roles:read",
      "roles:assign",
      "permissions:read",
    ],
  },
  {
    code: "auditor",
    name: "Kiểm toán viên",
    description: "Chỉ xem danh sách người dùng, vai trò và quyền",
    isSystem: true,
    permissions: ["users:read", "roles:read", "permissions:read"],
  },
  {
    code: "member",
    name: "Thành viên",
    description: "Người dùng thông thường, chỉ xem hồ sơ cá nhân",
    isSystem: true,
    permissions: [],
  },
  {
    code: "tro-giang",
    name: "Trợ giảng",
    description: "Hỗ trợ xem danh sách người dùng và vai trò",
    isSystem: false,
    permissions: ["users:read", "roles:read"],
  },
];

// Dữ liệu mẫu tối thiểu (mật khẩu lấy từ biến môi trường SEED_PASSWORD để không hardcode trong repo)
// Tài khoản đầu tiên là chủ sở hữu bài làm: Cao Chí Công – 20235281.
const USERS = [
  {
    email: "gv.admin@gmail.com",
    fullName: "Giảng viên Admin",
    phone: "+84901110001",
    roles: ["super-admin"],
  },
  {
    email: "gv.manager@gmail.com",
    fullName: "Giảng viên Manager",
    phone: "+84901110002",
    roles: ["user-manager"],
  },
  {
    email: "gv.auditor@gmail.com",
    fullName: "Giảng viên Auditor",
    phone: "+84901110003",
    roles: ["auditor"],
  },
  {
    email: "gv.member@gmail.com",
    fullName: "Giảng viên Member",
    phone: "+84901110004",
    roles: ["member"],
  },
  {
    email: "admin@gmail.com",
    fullName: "Quản trị người dùng",
    phone: "+84912345601",
    roles: ["user-manager"],
  },
  {
    email: "20235002@gmail.com",
    fullName: "Lê Thu Hà",
    phone: "+84912345602",
    roles: ["auditor"],
  },
  {
    email: "an.nguyen@gmail.com",
    fullName: "Nguyễn Văn An",
    phone: "+84912345603",
    roles: ["tro-giang"],
  },
  {
    email: "20235004@gmail.com",
    fullName: "Hoàng Thị Bình",
    phone: "+84912345604",
    roles: ["member"],
  },
  {
    email: "20235005@gmail.com",
    fullName: "Vũ Đức Cường",
    phone: "+84912345605",
    roles: ["member"],
  },
  {
    email: "20235006@gmail.com",
    fullName: "Đặng Ngọc Dung",
    phone: "+84912345606",
    roles: ["member"],
  },
  {
    // Tạo sau cùng để với sort mặc định -createdAt, tài khoản chủ bài làm
    // luôn đứng đầu danh sách (yêu cầu "Dữ liệu tối thiểu").
    email: "caocong2508@gmail.com",
    fullName: "Cao Chí Công",
    phone: "+84912345281",
    roles: ["super-admin"],
  },
];

async function seedDatabase(seedSecret = process.env.SEED_PASSWORD) {
  if (!seedSecret) {
    throw new Error(
      "Thiếu biến môi trường SEED_PASSWORD. Hãy cấu hình SEED_PASSWORD trong .env trước khi chạy seed."
    );
  }

  await Promise.all([
    Permission.deleteMany({}),
    Role.deleteMany({}),
    User.deleteMany({}),
  ]);
  await Promise.all([Permission.init(), Role.init(), User.init()]);

  await Permission.insertMany(PERMISSIONS);
  const roles = await Role.insertMany(ROLES);
  const roleId = Object.fromEntries(roles.map((r) => [r.code, r._id]));

  const defaultHash = await bcrypt.hash(seedSecret, 10);
  for (const u of USERS) {
    await User.create({
      email: u.email,
      fullName: u.fullName,
      phone: u.phone ?? null,
      passwordHash: defaultHash,
      roles: u.roles.map((code) => roleId[code]),
    });
  }

  console.log(
    `Đã tạo ${PERMISSIONS.length} quyền, ${roles.length} role, ${USERS.length} người dùng.`
  );
}

if (require.main === module) {
  (async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await seedDatabase();
    await mongoose.disconnect();
  })();
}

module.exports = { seedDatabase, PERMISSIONS, ROLES, USERS };
