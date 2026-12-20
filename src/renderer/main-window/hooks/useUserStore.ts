import { create } from 'zustand';
import {
  getConfig,
  logoutLazy,
  loginLazy,
} from '../../common/services/apis/controller';
import { getUserInfo } from '../../common/services/lazytools/controller';
import { LLMConfig } from '../../common/services/apis/types';

interface UserStore {
  nickname: string;
  account: string;
  team: string;
  avatar: string;
  version: string;
  isLoading: boolean;
  token: string;
  membership: {
    vipLevel: string;
    expirationDate: string;
  };
  fetchUserInfo: () => Promise<void>;
  setUserInfo: (
    userInfo: Partial<
      Pick<
        UserStore,
        | 'nickname'
        | 'account'
        | 'team'
        | 'avatar'
        | 'version'
        | 'token'
        | 'membership'
      >
    >,
  ) => void;
  logout: () => void;
  login: (token: string) => Promise<void>;
}

const useUserStore = create<UserStore>((set, get) => ({
  nickname: '',
  account: '',
  team: '',
  avatar: '',
  version: '',
  isLoading: false,
  token: '',
  membership: {
    vipLevel: '',
    expirationDate: '',
  },

  setUserInfo: (userInfo) => {
    set((state) => ({
      ...state,
      ...userInfo,
    }));
  },

  login: async (token: string) => {
    set(() => ({
      token,
    }));

    await loginLazy({ token });

    const userData = await getUserInfo(token);
    if (!userData) {
      return;
    }

    console.log('userData', userData);

    get().setUserInfo({
      nickname: userData.username,
      account: userData.openaiAccount ? userData.openaiAccount : '未绑定邮箱',
      team: userData.team.teamName,
      avatar: userData.avatar,
      version: '普通用户',
      membership: userData.membership,
    });
  },

  logout: async () => {
    set(() => ({
      nickname: '',
      account: '',
      team: '',
      avatar: '',
      version: '',
      token: '',
    }));

    await logoutLazy();
  },

  fetchUserInfo: async () => {
    set({ isLoading: true });

    try {
      const tokenResp = await getConfig<LLMConfig>({ type: 'llm' });
      const token = tokenResp?.data?.lazyToken || '';
      if (!token) {
        get().logout();
        return;
      }

      const userData = await getUserInfo(token);
      if (!userData) {
        get().logout();
        return;
      }

      if (!userData) {
        get().logout();
        return;
      }

      get().setUserInfo({
        nickname: userData.username,
        account: userData.openaiAccount ? userData.openaiAccount : '未绑定邮箱',
        team: userData.team.teamName,
        avatar: userData.avatar,
        version: '普通用户',
        token, // 保存 token
        membership: userData.membership,
      });
    } catch (error) {
      get().logout();
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useUserStore;
