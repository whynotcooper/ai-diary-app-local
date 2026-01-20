/**
 * 微信 OAuth 登录处理
 */

import axios from 'axios';

interface WeChatUserInfo {
  openId: string;
  name: string;
  avatar?: string;
  loginMethod: string;
}

/**
 * 用 code 获取微信用户信息
 */
export async function getWeChatUserInfo(code: string): Promise<WeChatUserInfo> {
  const appId = process.env.WECHAT_APP_ID;
  const appSecret = process.env.WECHAT_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error('WeChat credentials not configured');
  }

  try {
    // 第一步：用 code 换取 access_token
    const tokenResponse = await axios.get(
      'https://api.weixin.qq.com/sns/oauth2/access_token',
      {
        params: {
          appid: appId,
          secret: appSecret,
          code: code,
          grant_type: 'authorization_code'
        }
      }
    );

    if (tokenResponse.data.errcode) {
      throw new Error(`WeChat token error: ${tokenResponse.data.errmsg}`);
    }

    const { access_token, openid } = tokenResponse.data;

    // 第二步：用 access_token 获取用户信息
    const userResponse = await axios.get(
      'https://api.weixin.qq.com/sns/userinfo',
      {
        params: {
          access_token: access_token,
          openid: openid,
          lang: 'zh_CN'
        }
      }
    );

    if (userResponse.data.errcode) {
      throw new Error(`WeChat user info error: ${userResponse.data.errmsg}`);
    }

    const { nickname, headimgurl } = userResponse.data;

    return {
      openId: openid,
      name: nickname || `User_${openid.slice(0, 8)}`,
      avatar: headimgurl,
      loginMethod: 'wechat'
    };
  } catch (error) {
    console.error('[WeChat OAuth] Error:', error);
    throw error;
  }
}

/**
 * 生成微信登录 URL
 */
export function generateWeChatLoginUrl(redirectUri: string): string {
  const appId = process.env.WECHAT_APP_ID;

  if (!appId) {
    throw new Error('WeChat AppID not configured');
  }

  const scope = 'snsapi_login';
  const state = Math.random().toString(36).substring(7);

  return `https://open.weixin.qq.com/connect/qrconnect?appid=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
}
