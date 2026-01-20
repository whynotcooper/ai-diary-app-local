export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Generate WeChat login URL
export const getWeChatLoginUrl = () => {
  const appId = import.meta.env.VITE_WECHAT_APP_ID || "wx5414db3948795aa4";
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const scope = "snsapi_login";
  const state = Math.random().toString(36).substring(7);

  const url = `https://open.weixin.qq.com/connect/qrconnect?appid=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
  return url;
};

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = () => {
  // 优先使用微信登录
  return getWeChatLoginUrl();
};
