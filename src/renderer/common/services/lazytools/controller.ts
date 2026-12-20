import axios from 'axios';
import {
  Response,
  AppDetail,
  AppOpenApi,
  CreateAppOpenApi,
} from './lazytools.d';

export async function getAppList(token: string) {
  const data = await axios.get<Response<AppDetail[]>>(
    'https://chat.lazaytools.top/api/core/app/list',
    {
      headers: {
        Token: token,
      },
    },
  );

  if (data.data.code === 200) {
    const appList = data.data.data;
    if (appList.length === 0) {
      return [];
    }

    // 检查 avatar 是否是完整的 url，如果不是则拼接上 https://chat.lazaytools.top
    return appList.map((app) => {
      if (app.avatar.startsWith('http') || app.avatar.startsWith('https')) {
        return app;
      }

      return {
        ...app,
        avatar: `https://chat.lazaytools.top${app.avatar}`,
      };
    });
  }

  throw new Error(data.data.message);
}

export async function getOpenApiList(appId: string, token: string) {
  const data = await axios.get<Response<AppOpenApi[]>>(
    'https://chat.lazaytools.top/api/support/openapi/list',
    {
      headers: {
        Token: token,
      },
      params: {
        appId,
      },
    },
  );

  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}

export async function createOpenApi(data: CreateAppOpenApi, token: string) {
  const resp = await axios.post<Response<string>>(
    'https://chat.lazaytools.top/api/support/openapi/create',
    data,
    {
      headers: {
        Token: token,
      },
    },
  );

  if (resp.data.code === 200) {
    return resp.data.data;
  }

  throw new Error(resp.data.message);
}

export async function getUserInfo(token: string) {
  const data = await axios.get<
    Response<{
      _id: string;
      username: string;
      avatar: string;
      timezone: string;
      promotionRate: number;
      openaiAccount: null;
      team: {
        userId: string;
        teamId: string;
        teamName: string;
        memberName: string;
        avatar: string;
        balance: number;
        tmbId: string;
        role: string;
        status: string;
        defaultTeam: boolean;
        canWrite: boolean;
        maxSize: number;
      };
      membership: {
        vipLevel: string;
        expirationDate: string;
      };
    }>
  >('https://chat.lazaytools.top/api/user/account/tokenLogin', {
    headers: {
      Token: token,
    },
  });

  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}

export async function getLazyConfig() {
  const data = await axios.get<
    Response<{
      vipPlans: {
        enable: boolean;
      };
    }>
  >('https://chat.lazaytools.top/api/common/system/vipInfo');
  if (data.data.code === 200) {
    return data.data.data;
  }

  throw new Error(data.data.message);
}
