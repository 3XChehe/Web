const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { fail, isObjectId } = require("../utils/http");

/**
 * Xác thực JWT Bearer token và tra lại user + quyền hiệu lực từ CSDL ở mỗi request (BR-07).
 */
async function authenticate(req, res, next) {
  const match = (req.get("Authorization") || "").match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return fail(
      res,
      401,
      "UNAUTHENTICATED",
      "Thiếu access token. Gửi header Authorization: Bearer <token>."
    );
  }

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (err) {
    return err.name === "TokenExpiredError"
      ? fail(
          res,
          401,
          "TOKEN_EXPIRED",
          "Access token đã hết hạn. Vui lòng đăng nhập lại."
        )
      : fail(res, 401, "INVALID_TOKEN", "Access token không hợp lệ.");
  }

  // Token hợp lệ về chữ ký nhưng sub không phải ObjectId vẫn phải trả 401,
  // không để CastError rơi xuống error handler thành 500.
  const user = isObjectId(payload.sub)
    ? await User.findById(payload.sub).populate("roles")
    : null;
  if (!user || user.status !== "active") {
    return fail(
      res,
      401,
      "INVALID_TOKEN",
      "Phiên đăng nhập không còn hiệu lực."
    );
  }

  req.user = user;
  req.permissions = new Set(user.roles.flatMap((r) => r.permissions));
  next();
}

/**
 * Kiểm tra quyền hiệu lực của người gọi theo danh sách mã permission yêu cầu.
 */
function requirePermission(...codes) {
  return (req, res, next) => {
    const missing = codes.filter((c) => !req.permissions.has(c));
    if (missing.length) {
      return fail(
        res,
        403,
        "FORBIDDEN",
        `Bạn không có quyền thực hiện thao tác này (cần: ${missing.join(", ")}).`
      );
    }
    next();
  };
}

module.exports = { authenticate, requirePermission };
