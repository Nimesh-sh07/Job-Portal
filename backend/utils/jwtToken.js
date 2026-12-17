export const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  const cookieExpireDays = Number(process.env.COOKIE_EXPIRE) || 7;
  return {
    expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  };
};

export const sendToken = (user, statusCode, res, message) => {
  const token = user.getJWTToken();
  const options = getCookieOptions();

  res.status(statusCode).cookie("token", token, options).json({
    success: true,
    user,
    message,
    token,
  });
};
